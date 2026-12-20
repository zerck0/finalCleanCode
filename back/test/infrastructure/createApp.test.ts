import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { CreateCard } from '../../src/application/usecases/CreateCard.js';
import { EvaluateMeasure } from '../../src/application/usecases/EvaluateMeasure.js';
import { ListCards } from '../../src/application/usecases/ListCards.js';
import { ListMetrics } from '../../src/application/usecases/ListMetrics.js';
import { ReviewCard } from '../../src/application/usecases/ReviewCard.js';
import { StartReviewSession } from '../../src/application/usecases/StartReviewSession.js';
import { Card } from '../../src/domain/card/Card.js';
import { Level, type LevelCode } from '../../src/domain/card/Level.js';
import { Threshold } from '../../src/domain/card/Threshold.js';
import { AVAILABLE_METRICS, findMetricByCode } from '../../src/domain/metric/MetricCatalog.js';
import { CalendarSchedulingPolicy } from '../../src/domain/session/CalendarSchedulingPolicy.js';
import { DEFAULT_USER_ID } from '../../src/domain/user/UserId.js';
import { createApp } from '../../src/infrastructure/http/createApp.js';
import { InMemoryCardRepository } from '../../src/infrastructure/persistence/InMemoryCardRepository.js';
import { InMemoryReviewSessionRepository } from '../../src/infrastructure/persistence/InMemoryReviewSessionRepository.js';
import { FixedClock } from '../helpers/FixedClock.js';

const TODAY = '2026-12-20';

function makeCard(options: {
  id: string;
  module?: string;
  metricCode?: string;
  threshold?: number;
  tags?: string[];
  levelCode?: LevelCode;
  lastReviewDate?: string | null;
  ownerId?: string;
}): Card {
  return Card.restore({
    id: options.id,
    ownerId: options.ownerId ?? DEFAULT_USER_ID,
    module: options.module ?? 'src/order/OrderService.ts',
    metric: findMetricByCode(options.metricCode ?? 'CYCLOMATIC_COMPLEXITY'),
    threshold: Threshold.of(options.threshold ?? 10),
    tags: options.tags ?? [],
    level: Level.fromCode(options.levelCode ?? 'LEVEL_1'),
    lastReviewDate: options.lastReviewDate ?? null,
  });
}

function setUpApp(initialCards: Card[] = [], today = TODAY) {
  const cardRepository = new InMemoryCardRepository(initialCards);
  const sessionRepository = new InMemoryReviewSessionRepository();
  const clock = new FixedClock(today);
  const schedulingPolicy = new CalendarSchedulingPolicy();
  const listMetrics = new ListMetrics();

  const app = createApp({
    listMetrics,
    listCards: new ListCards(cardRepository),
    createCard: new CreateCard(cardRepository),
    startReviewSession: new StartReviewSession(
      cardRepository,
      sessionRepository,
      clock,
      schedulingPolicy,
    ),
    evaluateMeasure: new EvaluateMeasure(cardRepository),
    reviewCard: new ReviewCard(cardRepository, sessionRepository),
  });

  return { app, cardRepository, sessionRepository, clock, listMetrics };
}

describe('API HTTP (createApp)', () => {
  it("autorise les appels venant d'une autre origine (CORS)", async () => {
    const { app } = setUpApp();

    const response = await request(app)
      .get('/metrics')
      .set('Origin', 'http://localhost:5173');

    expect(response.headers['access-control-allow-origin']).toBe('*');
  });

  describe('GET /metrics', () => {
    it('renvoie la liste complète des métriques au format Swagger', async () => {
      const { app } = setUpApp();

      const response = await request(app).get('/metrics');

      expect(response.status).toBe(200);
      expect(response.body).toEqual(AVAILABLE_METRICS);
    });
  });

  describe('GET /cards', () => {
    const cardBack = makeCard({
      id: 'card-back',
      module: 'src/domain/Order.ts',
      metricCode: 'TEST_COVERAGE',
      threshold: 80,
      tags: ['back', 'domain'],
      levelCode: 'LEVEL_2',
      lastReviewDate: '2026-12-18',
    });
    const cardFront = makeCard({
      id: 'card-front',
      module: 'src/ui/OrderPage.tsx',
      tags: ['front', 'ui'],
      levelCode: 'LEVEL_1',
    });
    const cardOtherUser = makeCard({
      id: 'card-other',
      ownerId: 'another-user',
      tags: ['back'],
    });

    it("renvoie toutes les fiches de l'utilisateur par défaut au format Swagger (sans ownerId)", async () => {
      const { app } = setUpApp([cardBack, cardFront, cardOtherUser]);

      const response = await request(app).get('/cards');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([
        {
          id: 'card-back',
          module: 'src/domain/Order.ts',
          metric: 'TEST_COVERAGE',
          threshold: 80,
          tags: ['back', 'domain'],
          level: 'LEVEL_2',
          lastReviewDate: '2026-12-18',
        },
        {
          id: 'card-front',
          module: 'src/ui/OrderPage.tsx',
          metric: 'CYCLOMATIC_COMPLEXITY',
          threshold: 10,
          tags: ['front', 'ui'],
          level: 'LEVEL_1',
          lastReviewDate: null,
        },
      ]);
      expect(response.body[0]).not.toHaveProperty('ownerId');
    });

    it('filtre par un seul tag', async () => {
      const { app } = setUpApp([cardBack, cardFront]);

      const response = await request(app).get('/cards?tags=front');

      expect(response.status).toBe(200);
      expect(response.body.map((card: { id: string }) => card.id)).toEqual(['card-front']);
    });

    it("filtre par plusieurs tags (au moins un tag correspondant)", async () => {
      const { app } = setUpApp([cardBack, cardFront]);

      const response = await request(app).get('/cards?tags=domain&tags=ui');

      expect(response.status).toBe(200);
      expect(response.body.map((card: { id: string }) => card.id)).toEqual(['card-back', 'card-front']);
    });

    it('renvoie un tableau vide si aucun tag ne correspond', async () => {
      const { app } = setUpApp([cardBack]);

      const response = await request(app).get('/cards?tags=mobile');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('ignore un paramètre tags vide ou non textuel et renvoie toutes les fiches', async () => {
      const { app } = setUpApp([cardBack, cardFront]);

      const emptyTag = await request(app).get('/cards?tags=');
      const objectTag = await request(app).get('/cards?tags[a]=b');

      expect(emptyTag.status).toBe(200);
      expect(emptyTag.body).toHaveLength(2);
      expect(objectTag.status).toBe(200);
      expect(objectTag.body).toHaveLength(2);
    });
  });

  describe('POST /cards', () => {
    it('crée une fiche au niveau 1 et renvoie 201 au format Swagger', async () => {
      const { app } = setUpApp();

      const response = await request(app).post('/cards').send({
        module: 'src/order/OrderService.ts',
        metric: 'CYCLOMATIC_COMPLEXITY',
        threshold: 10,
        tags: ['back', 'domain'],
      });

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(String),
        module: 'src/order/OrderService.ts',
        metric: 'CYCLOMATIC_COMPLEXITY',
        threshold: 10,
        tags: ['back', 'domain'],
        level: 'LEVEL_1',
        lastReviewDate: null,
      });
      expect(response.body).not.toHaveProperty('ownerId');
    });

    it('accepte une création sans tags', async () => {
      const { app } = setUpApp();

      const response = await request(app).post('/cards').send({
        module: 'src/order/OrderService.ts',
        metric: 'TEST_COVERAGE',
        threshold: 80,
      });

      expect(response.status).toBe(201);
      expect(response.body.tags).toEqual([]);
    });

    it.each([
      ['module vide', { module: '   ', metric: 'TEST_COVERAGE', threshold: 80 }],
      ['module absent', { metric: 'TEST_COVERAGE', threshold: 80 }],
      ['module non textuel', { module: 123, metric: 'TEST_COVERAGE', threshold: 80 }],
      ['métrique inconnue', { module: 'src/a.ts', metric: 'UNKNOWN', threshold: 80 }],
      ['métrique non textuelle', { module: 'src/a.ts', metric: 42, threshold: 80 }],
      ['seuil nul', { module: 'src/a.ts', metric: 'TEST_COVERAGE', threshold: 0 }],
      ['seuil négatif', { module: 'src/a.ts', metric: 'TEST_COVERAGE', threshold: -5 }],
      ['seuil non numérique', { module: 'src/a.ts', metric: 'TEST_COVERAGE', threshold: '80' }],
      ['tags non tableau', { module: 'src/a.ts', metric: 'TEST_COVERAGE', threshold: 80, tags: 'back' }],
      ['tag non textuel', { module: 'src/a.ts', metric: 'TEST_COVERAGE', threshold: 80, tags: [123] }],
      ['corps tableau', []],
    ])('renvoie 400 avec { message } pour : %s', async (_label, payload) => {
      const { app } = setUpApp();

      const response = await request(app).post('/cards').send(payload);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: expect.any(String) });
    });

    it('renvoie 400 avec { message } pour un JSON mal formé', async () => {
      const { app } = setUpApp();

      const response = await request(app)
        .post('/cards')
        .set('Content-Type', 'application/json')
        .send('{invalid json');

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: expect.any(String) });
    });
  });

  describe('POST /review-sessions', () => {
    it('démarre une session à la date du jour sans corps de requête', async () => {
      const level1 = makeCard({ id: 'card-1', levelCode: 'LEVEL_1' });
      const level2 = makeCard({ id: 'card-2', levelCode: 'LEVEL_2' });
      const { app } = setUpApp([level1, level2], '2026-12-20');

      const response = await request(app).post('/review-sessions');

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        date: '2026-12-20',
        cards: [
          {
            id: 'card-1',
            module: 'src/order/OrderService.ts',
            metric: 'CYCLOMATIC_COMPLEXITY',
            threshold: 10,
            tags: [],
            level: 'LEVEL_1',
            lastReviewDate: null,
          },
        ],
      });
    });

    it('accepte une date explicite et repropose les fiches dues le jour 2', async () => {
      const level1 = makeCard({ id: 'card-1', levelCode: 'LEVEL_1' });
      const level2 = makeCard({ id: 'card-2', levelCode: 'LEVEL_2' });
      const { app } = setUpApp([level1, level2]);

      const day1 = await request(app).post('/review-sessions').send({ date: '2026-12-01' });
      const day2 = await request(app).post('/review-sessions').send({ date: '2026-12-02' });

      expect(day1.status).toBe(201);
      expect(day1.body.cards.map((card: { id: string }) => card.id)).toEqual(['card-1']);
      expect(day2.status).toBe(201);
      expect(day2.body.date).toBe('2026-12-02');
      expect(day2.body.cards.map((card: { id: string }) => card.id)).toEqual(['card-1', 'card-2']);
    });

    it('renvoie 409 si une session existe déjà à cette date', async () => {
      const { app } = setUpApp();
      await request(app).post('/review-sessions').send({ date: '2026-12-20' });

      const duplicate = await request(app).post('/review-sessions').send({ date: '2026-12-20' });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body).toEqual({ message: expect.any(String) });
    });

    it.each([
      ['date invalide', { date: '2026-02-30' }],
      ['date non textuelle', { date: 20261220 }],
      ['corps tableau', []],
    ])('renvoie 400 pour : %s', async (_label, payload) => {
      const { app } = setUpApp();

      const response = await request(app).post('/review-sessions').send(payload);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: expect.any(String) });
    });
  });

  describe('POST /cards/:cardId/evaluation', () => {
    it("évalue une mesure sans modifier l'état de la fiche", async () => {
      const card = makeCard({ id: 'card-1', threshold: 10, levelCode: 'LEVEL_2' });
      const { app } = setUpApp([card]);

      const evaluation = await request(app)
        .post('/cards/card-1/evaluation')
        .send({ measuredValue: 12 });
      const cardsAfter = await request(app).get('/cards');

      expect(evaluation.status).toBe(200);
      expect(evaluation.body).toEqual({
        measuredValue: 12,
        threshold: 10,
        comparison: 'AT_MOST',
        deviationRate: 0.2,
        conformity: 'MINOR_DEVIATION',
      });
      expect(cardsAfter.body[0].level).toBe('LEVEL_2');
      expect(cardsAfter.body[0].lastReviewDate).toBeNull();
    });

    it('accepte une mesure égale à 0', async () => {
      const card = makeCard({ id: 'card-1', threshold: 10 });
      const { app } = setUpApp([card]);

      const response = await request(app)
        .post('/cards/card-1/evaluation')
        .send({ measuredValue: 0 });

      expect(response.status).toBe(200);
      expect(response.body.conformity).toBe('CONFORM');
    });

    it('renvoie 404 si la fiche est introuvable', async () => {
      const { app } = setUpApp();

      const response = await request(app)
        .post('/cards/missing-card/evaluation')
        .send({ measuredValue: 8 });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: expect.any(String) });
    });

    it.each([
      ['mesure absente', {}],
      ['mesure textuelle', { measuredValue: '12' }],
      ['mesure nulle (null)', { measuredValue: null }],
      ['mesure négative', { measuredValue: -1 }],
      ['corps tableau', []],
    ])('renvoie 400 pour : %s', async (_label, payload) => {
      const { app } = setUpApp([makeCard({ id: 'card-1' })]);

      const response = await request(app).post('/cards/card-1/evaluation').send(payload);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: expect.any(String) });
    });
  });

  describe('PATCH /cards/:cardId/review', () => {
    it('enregistre une revue conforme et renvoie ReviewOutcome au format Swagger', async () => {
      const card = makeCard({ id: 'card-1', threshold: 10, levelCode: 'LEVEL_1' });
      const { app } = setUpApp([card], '2026-12-20');
      await request(app).post('/review-sessions');

      const response = await request(app)
        .patch('/cards/card-1/review')
        .send({ measuredValue: 8 });

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        card: {
          id: 'card-1',
          module: 'src/order/OrderService.ts',
          metric: 'CYCLOMATIC_COMPLEXITY',
          threshold: 10,
          tags: [],
          level: 'LEVEL_2',
          lastReviewDate: '2026-12-20',
        },
        evaluation: {
          measuredValue: 8,
          threshold: 10,
          comparison: 'AT_MOST',
          deviationRate: 0,
          conformity: 'CONFORM',
        },
        previousLevel: 'LEVEL_1',
        waived: false,
      });
    });

    it('applique une dérogation quand forceConformity vaut true', async () => {
      const card = makeCard({ id: 'card-1', threshold: 10, levelCode: 'LEVEL_1' });
      const { app } = setUpApp([card], '2026-12-20');
      await request(app).post('/review-sessions');

      const response = await request(app)
        .patch('/cards/card-1/review')
        .send({ measuredValue: 15, forceConformity: true });

      expect(response.status).toBe(200);
      expect(response.body.card.level).toBe('LEVEL_2');
      expect(response.body.previousLevel).toBe('LEVEL_1');
      expect(response.body.waived).toBe(true);
      expect(response.body.evaluation.conformity).toBe('MAJOR_DEVIATION');
    });

    it('accepte measuredValue = 0 et forceConformity = false', async () => {
      const card = makeCard({ id: 'card-1', threshold: 10, levelCode: 'LEVEL_1' });
      const { app } = setUpApp([card], '2026-12-20');
      await request(app).post('/review-sessions');

      const response = await request(app)
        .patch('/cards/card-1/review')
        .send({ measuredValue: 0, forceConformity: false });

      expect(response.status).toBe(200);
      expect(response.body.waived).toBe(false);
      expect(response.body.card.level).toBe('LEVEL_2');
    });

    it('stabilise une fiche de niveau 6 conforme', async () => {
      const card = makeCard({ id: 'card-6', threshold: 10, levelCode: 'LEVEL_6' });
      const { app } = setUpApp([card]);
      // Jour 13 : le niveau 6 (délai 13 jours) est proposé
      await request(app).post('/review-sessions').send({ date: '2026-12-01' });
      await request(app).post('/review-sessions').send({ date: '2026-12-13' });

      const response = await request(app)
        .patch('/cards/card-6/review')
        .send({ measuredValue: 10 });

      expect(response.status).toBe(200);
      expect(response.body.previousLevel).toBe('LEVEL_6');
      expect(response.body.card.level).toBe('STABILIZED');
    });

    it("renvoie 400 si aucune session n'a été démarrée", async () => {
      const { app } = setUpApp([makeCard({ id: 'card-1' })]);

      const response = await request(app)
        .patch('/cards/card-1/review')
        .send({ measuredValue: 8 });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: expect.any(String) });
    });

    it("renvoie 400 si la fiche n'est pas dans la session ou a déjà été revue", async () => {
      const level1 = makeCard({ id: 'card-1', levelCode: 'LEVEL_1' });
      const level2 = makeCard({ id: 'card-2', levelCode: 'LEVEL_2' });
      const { app } = setUpApp([level1, level2]);
      await request(app).post('/review-sessions');

      const notInSession = await request(app)
        .patch('/cards/card-2/review')
        .send({ measuredValue: 8 });
      expect(notInSession.status).toBe(400);

      await request(app).patch('/cards/card-1/review').send({ measuredValue: 8 });
      const alreadyReviewed = await request(app)
        .patch('/cards/card-1/review')
        .send({ measuredValue: 8 });
      expect(alreadyReviewed.status).toBe(400);
    });

    it('renvoie 404 si la fiche est introuvable', async () => {
      const { app } = setUpApp();
      await request(app).post('/review-sessions');

      const response = await request(app)
        .patch('/cards/unknown/review')
        .send({ measuredValue: 8 });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: expect.any(String) });
    });

    it.each([
      ['mesure absente', {}],
      ['mesure non numérique', { measuredValue: '8' }],
      ['mesure négative', { measuredValue: -2 }],
      ['forceConformity non booléen', { measuredValue: 8, forceConformity: 'yes' }],
    ])('renvoie 400 pour : %s', async (_label, payload) => {
      const { app } = setUpApp([makeCard({ id: 'card-1' })]);
      await request(app).post('/review-sessions');

      const response = await request(app).patch('/cards/card-1/review').send(payload);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: expect.any(String) });
    });
  });

  describe('Gestion des erreurs inattendues', () => {
    it('renvoie 500 avec un message générique sans exposer le détail technique', async () => {
      const { app, listMetrics } = setUpApp();
      vi.spyOn(listMetrics, 'execute').mockImplementation(() => {
        throw new Error('panne interne sensible');
      });

      const response = await request(app).get('/metrics');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ message: 'Erreur interne du serveur.' });
    });
  });
});

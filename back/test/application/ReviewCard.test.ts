import { describe, expect, it } from 'vitest';
import { CardNotFoundError, NoReviewSessionStartedError } from '../../src/application/errors.js';
import { ReviewCard } from '../../src/application/usecases/ReviewCard.js';
import type { Card } from '../../src/domain/card/Card.js';
import { InvalidMeasuredValueError } from '../../src/domain/card/MeasuredValue.js';
import { CardAlreadyReviewedError, CardNotInSessionError, ReviewSession } from '../../src/domain/session/ReviewSession.js';
import { InMemoryCardRepository } from '../../src/infrastructure/persistence/InMemoryCardRepository.js';
import { InMemoryReviewSessionRepository } from '../../src/infrastructure/persistence/InMemoryReviewSessionRepository.js';
import { aComplexityCard, OWNER_ID } from '../helpers/cardFactory.js';

const SESSION_DATE = '2026-12-21';

/** Prépare une fiche « complexité ≤ 10 » et, si demandé, une session qui la propose. */
async function setUp(card: Card, options: { withSession: boolean } = { withSession: true }) {
  const sessionRepository = new InMemoryReviewSessionRepository();

  if (options.withSession) {
    await sessionRepository.save(ReviewSession.start(OWNER_ID, SESSION_DATE, [card.id]));
  }

  const reviewCard = new ReviewCard(new InMemoryCardRepository([card]), sessionRepository);
  return { reviewCard, sessionRepository };
}

describe('ReviewCard', () => {
  it('fait monter une fiche conforme et retient la date de la session', async () => {
    const card = aComplexityCard({ id: 'card-1', levelCode: 'LEVEL_2' });
    const { reviewCard } = await setUp(card);

    const outcome = await reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 8 });

    expect(outcome.previousLevel.code).toBe('LEVEL_2');
    expect(outcome.card.level.code).toBe('LEVEL_3');
    expect(outcome.card.lastReviewDate).toBe(SESSION_DATE);
    expect(outcome.waived).toBe(false);
  });

  it("renvoie au niveau 1 une fiche avec un écart majeur", async () => {
    const card = aComplexityCard({ id: 'card-1', levelCode: 'LEVEL_4' });
    const { reviewCard } = await setUp(card);

    const outcome = await reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 13 });

    expect(outcome.card.level.code).toBe('LEVEL_1');
  });

  it('applique la dérogation', async () => {
    const card = aComplexityCard({ id: 'card-1', levelCode: 'LEVEL_4' });
    const { reviewCard } = await setUp(card);

    const outcome = await reviewCard.execute({
      ownerId: OWNER_ID,
      cardId: 'card-1',
      measuredValue: 13,
      forceConformity: true,
    });

    expect(outcome.card.level.code).toBe('LEVEL_5');
    expect(outcome.waived).toBe(true);
  });

  it('marque la fiche comme revue dans la session', async () => {
    const card = aComplexityCard({ id: 'card-1' });
    const { reviewCard, sessionRepository } = await setUp(card);

    await reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 8 });

    const session = await sessionRepository.findLatestByOwner(OWNER_ID);
    expect(session?.unreviewedCardIds()).toEqual([]);
  });

  it('refuse de revoir deux fois la même fiche', async () => {
    const card = aComplexityCard({ id: 'card-1' });
    const { reviewCard } = await setUp(card);
    await reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 8 });

    const secondReview = reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 8 });

    await expect(secondReview).rejects.toThrow(CardAlreadyReviewedError);
  });

  it('refuse une fiche absente de la session', async () => {
    const card = aComplexityCard({ id: 'card-1' });
    const sessionRepository = new InMemoryReviewSessionRepository();
    await sessionRepository.save(ReviewSession.start(OWNER_ID, SESSION_DATE, ['another-card']));
    const reviewCard = new ReviewCard(new InMemoryCardRepository([card]), sessionRepository);

    const review = reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 8 });

    await expect(review).rejects.toThrow(CardNotInSessionError);
  });

  it("refuse la revue si aucune session n'a été démarrée", async () => {
    const { reviewCard } = await setUp(aComplexityCard({ id: 'card-1' }), { withSession: false });

    const review = reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 8 });

    await expect(review).rejects.toThrow(NoReviewSessionStartedError);
  });

  it('signale une fiche introuvable', async () => {
    const { reviewCard } = await setUp(aComplexityCard({ id: 'card-1' }));

    const review = reviewCard.execute({ ownerId: OWNER_ID, cardId: 'missing', measuredValue: 8 });

    await expect(review).rejects.toThrow(CardNotFoundError);
  });

  it("refuse une mesure invalide sans marquer la fiche comme revue", async () => {
    const card = aComplexityCard({ id: 'card-1' });
    const { reviewCard, sessionRepository } = await setUp(card);

    const review = reviewCard.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: -3 });

    await expect(review).rejects.toThrow(InvalidMeasuredValueError);
    const session = await sessionRepository.findLatestByOwner(OWNER_ID);
    expect(session?.unreviewedCardIds()).toEqual(['card-1']);
  });
});

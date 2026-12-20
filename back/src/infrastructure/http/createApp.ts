import cors from 'cors';
import express, { type Express } from 'express';
import type { CreateCard } from '../../application/usecases/CreateCard.js';
import type { EvaluateMeasure } from '../../application/usecases/EvaluateMeasure.js';
import type { ListCards } from '../../application/usecases/ListCards.js';
import type { ListMetrics } from '../../application/usecases/ListMetrics.js';
import type { ReviewCard } from '../../application/usecases/ReviewCard.js';
import type { StartReviewSession } from '../../application/usecases/StartReviewSession.js';
import { DEFAULT_USER_ID } from '../../domain/user/UserId.js';
import { asyncHandler, errorHandler } from './errorHandler.js';
import {
  toCardResponse,
  toReviewOutcomeResponse,
  toReviewSessionResponse,
} from './serializers.js';
import {
  ensureObjectBody,
  parseTagsQuery,
  readOptionalBoolean,
  readOptionalString,
  readOptionalStringArray,
  readRequiredNumber,
  readRequiredString,
} from './validation.js';

export interface AppDependencies {
  listMetrics: ListMetrics;
  listCards: ListCards;
  createCard: CreateCard;
  startReviewSession: StartReviewSession;
  evaluateMeasure: EvaluateMeasure;
  reviewCard: ReviewCard;
}

/**
 * Construit l'application HTTP et branche les 6 routes du Swagger.
 * Aucune logique métier ici : chaque route valide le format de la requête,
 * appelle son cas d'usage et sérialise la réponse.
 */
export function createApp(dependencies: AppDependencies): Express {
  const app = express();

  // CORS obligatoire : le front de l'examinateur appellera notre back depuis une autre origine
  app.use(cors());
  app.use(express.json());

  app.get('/metrics', (_req, res) => {
    const metrics = dependencies.listMetrics.execute();
    res.status(200).json(metrics);
  });

  app.get(
    '/cards',
    asyncHandler(async (req, res) => {
      const tags = parseTagsQuery(req.query.tags);
      const cards = await dependencies.listCards.execute({
        ownerId: DEFAULT_USER_ID,
        tags,
      });

      res.status(200).json(cards.map(toCardResponse));
    }),
  );

  app.post(
    '/cards',
    asyncHandler(async (req, res) => {
      const body = ensureObjectBody(req.body);
      const module = readRequiredString(body, 'module');
      const metricCode = readRequiredString(body, 'metric');
      const threshold = readRequiredNumber(body, 'threshold');
      const tags = readOptionalStringArray(body, 'tags');

      const card = await dependencies.createCard.execute({
        ownerId: DEFAULT_USER_ID,
        module,
        metricCode,
        threshold,
        tags,
      });

      res.status(201).json(toCardResponse(card));
    }),
  );

  app.post(
    '/review-sessions',
    asyncHandler(async (req, res) => {
      const body = ensureObjectBody(req.body ?? {});
      const date = readOptionalString(body, 'date');

      const session = await dependencies.startReviewSession.execute({
        ownerId: DEFAULT_USER_ID,
        date,
      });

      res.status(201).json(toReviewSessionResponse(session));
    }),
  );

  app.post(
    '/cards/:cardId/evaluation',
    asyncHandler(async (req, res) => {
      const cardId = String(req.params.cardId);
      const body = ensureObjectBody(req.body);
      const measuredValue = readRequiredNumber(body, 'measuredValue');

      const evaluation = await dependencies.evaluateMeasure.execute({
        ownerId: DEFAULT_USER_ID,
        cardId,
        measuredValue,
      });

      res.status(200).json(evaluation);
    }),
  );

  app.patch(
    '/cards/:cardId/review',
    asyncHandler(async (req, res) => {
      const cardId = String(req.params.cardId);
      const body = ensureObjectBody(req.body);
      const measuredValue = readRequiredNumber(body, 'measuredValue');
      const forceConformity = readOptionalBoolean(body, 'forceConformity');

      const outcome = await dependencies.reviewCard.execute({
        ownerId: DEFAULT_USER_ID,
        cardId,
        measuredValue,
        forceConformity,
      });

      res.status(200).json(toReviewOutcomeResponse(outcome));
    }),
  );

  // Middleware de traduction des erreurs (doit rester en dernier)
  app.use(errorHandler);

  return app;
}

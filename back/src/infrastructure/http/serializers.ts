import type { StartedReviewSession } from '../../application/usecases/StartReviewSession.js';
import type { Card, ReviewOutcome } from '../../domain/card/Card.js';
import type { Evaluation } from '../../domain/card/Evaluation.js';
import type { LevelCode } from '../../domain/card/Level.js';
import type { MetricCode } from '../../domain/metric/Metric.js';
import type { IsoDate } from '../../domain/shared/IsoDate.js';

/** Format JSON d'une fiche tel que défini dans docs/swagger.yaml. */
export interface CardResponse {
  id: string;
  module: string;
  metric: MetricCode;
  threshold: number;
  tags: string[];
  level: LevelCode;
  lastReviewDate: IsoDate | null;
}

/** Format JSON d'une session de revue tel que défini dans docs/swagger.yaml. */
export interface ReviewSessionResponse {
  date: IsoDate;
  cards: CardResponse[];
}

/** Format JSON du résultat d'une revue tel que défini dans docs/swagger.yaml. */
export interface ReviewOutcomeResponse {
  card: CardResponse;
  evaluation: Evaluation;
  previousLevel: LevelCode;
  waived: boolean;
}

export function toCardResponse(card: Card): CardResponse {
  return {
    id: card.id,
    module: card.module,
    metric: card.metric.code,
    threshold: card.threshold.value,
    tags: [...card.tags],
    level: card.level.code,
    lastReviewDate: card.lastReviewDate,
  };
}

export function toReviewSessionResponse(session: StartedReviewSession): ReviewSessionResponse {
  return {
    date: session.date,
    cards: session.cards.map(toCardResponse),
  };
}

export function toReviewOutcomeResponse(outcome: ReviewOutcome): ReviewOutcomeResponse {
  return {
    card: toCardResponse(outcome.card),
    evaluation: outcome.evaluation,
    previousLevel: outcome.previousLevel.code,
    waived: outcome.waived,
  };
}

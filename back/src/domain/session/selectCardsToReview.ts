import type { Card } from '../card/Card.js';
import type { ReviewSchedulingPolicy } from './ReviewSchedulingPolicy.js';
import type { ReviewSession } from './ReviewSession.js';
import type { IsoDate } from '../shared/IsoDate.js';

export interface CardSelectionInput {
  cards: readonly Card[];
  sessionDate: IsoDate;
  firstSessionDate: IsoDate;
  previousSession: ReviewSession | null;
  policy: ReviewSchedulingPolicy;
}

/**
 * Choisit les fiches à proposer pour une session :
 * - les fiches dont le délai est écoulé (selon la politique de planification)
 * - les fiches non évaluées lors de la session précédente
 * Les fiches stabilisées ne sont jamais proposées.
 */
export function selectCardsToReview(input: CardSelectionInput): Card[] {
  const leftOverCardIds = input.previousSession?.unreviewedCardIds() ?? [];
  const calendar = { sessionDate: input.sessionDate, firstSessionDate: input.firstSessionDate };

  return input.cards.filter((card) => {
    if (card.level.isStabilized()) {
      return false;
    }

    const wasLeftOverLastTime = leftOverCardIds.includes(card.id);
    const isDueToday = input.policy.isDue(card, calendar);

    return wasLeftOverLastTime || isDueToday;
  });
}

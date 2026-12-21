import type { Card } from '../card/Card.js';
import { daysBetween } from '../shared/IsoDate.js';
import type { ReviewCalendar, ReviewSchedulingPolicy } from './ReviewSchedulingPolicy.js';

/**
 * Bonus 1 : une fiche est revue quand « date de dernière revue + délai du niveau » est atteinte.
 * Une fiche jamais revue est à revoir tout de suite.
 *
 * Ex. une fiche qui vient de passer au niveau 6 attend 13 jours avant sa prochaine revue.
 */
export class LastReviewDateSchedulingPolicy implements ReviewSchedulingPolicy {
  isDue(card: Card, calendar: ReviewCalendar): boolean {
    if (card.level.isStabilized()) {
      return false;
    }

    if (card.lastReviewDate === null) {
      return true;
    }

    const daysSinceLastReview = daysBetween(card.lastReviewDate, calendar.sessionDate);
    const reviewDelay = card.level.reviewDelayInDays();

    return daysSinceLastReview >= reviewDelay;
  }
}

import type { Card } from '../card/Card.js';
import { daysBetween } from '../shared/IsoDate.js';
import type { ReviewCalendar, ReviewSchedulingPolicy } from './ReviewSchedulingPolicy.js';

/**
 * Version de base du sujet : un niveau est revu les jours multiples de son délai.
 * Le jour 1 est celui de la première session de l'utilisateur.
 *
 * Ex. le niveau 3 (délai de 3 jours) est revu les jours 3, 6, 9, 12…
 */
export class CalendarSchedulingPolicy implements ReviewSchedulingPolicy {
  isDue(card: Card, calendar: ReviewCalendar): boolean {
    if (card.level.isStabilized()) {
      return false;
    }

    const dayNumber = daysBetween(calendar.firstSessionDate, calendar.sessionDate) + 1;
    const reviewDelay = card.level.reviewDelayInDays();

    return dayNumber % reviewDelay === 0;
  }
}

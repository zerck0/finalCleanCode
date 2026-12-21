import type { Card } from '../card/Card.js';
import type { IsoDate } from '../shared/IsoDate.js';

/** Dates utiles pour savoir si une fiche doit être revue. */
export interface ReviewCalendar {
  /** Date de la session en cours. */
  sessionDate: IsoDate;
  /** Date de la toute première session de l'utilisateur (le « jour 1 »). */
  firstSessionDate: IsoDate;
}

/**
 * Décide si une fiche doit être proposée à une session.
 * Deux implémentations :
 * - CalendarSchedulingPolicy : version de base du sujet (jours multiples du délai)
 * - LastReviewDateSchedulingPolicy : date de dernière revue + délai du niveau (bonus 1, utilisée dans main.ts)
 */
export interface ReviewSchedulingPolicy {
  isDue(card: Card, calendar: ReviewCalendar): boolean;
}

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
 * Deux implémentations possibles :
 * - CalendarSchedulingPolicy : version de base du sujet (jours multiples du délai)
 * - une politique basée sur la date de dernière revue (bonus 1)
 */
export interface ReviewSchedulingPolicy {
  isDue(card: Card, calendar: ReviewCalendar): boolean;
}

import type { IsoDate } from '../../domain/shared/IsoDate.js';

/** Donne la date du jour. Remplacée par une date fixe dans les tests. */
export interface Clock {
  today(): IsoDate;
}

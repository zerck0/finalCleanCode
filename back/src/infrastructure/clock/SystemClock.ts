import type { Clock } from '../../application/ports/Clock.js';
import type { IsoDate } from '../../domain/shared/IsoDate.js';

/** Horloge réelle : renvoie la date du jour (heure locale) au format AAAA-MM-JJ. */
export class SystemClock implements Clock {
  today(): IsoDate {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}

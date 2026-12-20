import type { Clock } from '../../src/application/ports/Clock.js';
import type { IsoDate } from '../../src/domain/shared/IsoDate.js';

/** Horloge de test : renvoie toujours la date choisie. */
export class FixedClock implements Clock {
  constructor(private currentDate: IsoDate) {}

  today(): IsoDate {
    return this.currentDate;
  }

  moveTo(date: IsoDate): void {
    this.currentDate = date;
  }
}

import { DomainError } from './DomainError.js';

/** Date au format AAAA-MM-JJ, comme dans le Swagger (ex. "2026-12-21"). */
export type IsoDate = string;

const ONE_DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const ISO_DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export class InvalidDateError extends DomainError {
  constructor(value: string) {
    super(`La date "${value}" n'est pas au format AAAA-MM-JJ.`);
  }
}

/** Vérifie le format et que la date existe vraiment (refuse le 2026-02-30). */
export function assertValidIsoDate(value: string): IsoDate {
  const hasIsoFormat = ISO_DATE_FORMAT.test(value);
  const existsInCalendar = hasIsoFormat && new Date(value).toISOString().startsWith(value);

  if (!existsInCalendar) {
    throw new InvalidDateError(value);
  }

  return value;
}

/** Nombre de jours entre deux dates (positif si "to" est après "from"). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  const elapsedMilliseconds = Date.parse(to) - Date.parse(from);
  return Math.round(elapsedMilliseconds / ONE_DAY_IN_MILLISECONDS);
}

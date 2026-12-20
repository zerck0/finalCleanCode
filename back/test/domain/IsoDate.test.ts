import { describe, expect, it } from 'vitest';
import { assertValidIsoDate, daysBetween, InvalidDateError } from '../../src/domain/shared/IsoDate.js';

describe('IsoDate', () => {
  it('accepte une date valide au format AAAA-MM-JJ', () => {
    expect(assertValidIsoDate('2026-12-21')).toBe('2026-12-21');
  });

  it.each(['21/12/2026', '2026-02-30', 'demain'])('refuse "%s"', (invalidDate) => {
    expect(() => assertValidIsoDate(invalidDate)).toThrow(InvalidDateError);
  });

  it('compte les jours entre deux dates, même en changeant de mois', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
});

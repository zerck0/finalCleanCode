import { describe, expect, it } from 'vitest';
import { CalendarSchedulingPolicy } from '../../src/domain/session/CalendarSchedulingPolicy.js';
import { aComplexityCard } from '../helpers/cardFactory.js';

const FIRST_SESSION_DATE = '2026-12-01'; // jour 1
const policy = new CalendarSchedulingPolicy();

/** Date correspondant au jour n du calendrier (jour 1 = 1er décembre). */
function day(dayNumber: number): string {
  return `2026-12-${String(dayNumber).padStart(2, '0')}`;
}

function isDue(levelCode: string, dayNumber: number): boolean {
  const card = aComplexityCard({ levelCode });
  return policy.isDue(card, { sessionDate: day(dayNumber), firstSessionDate: FIRST_SESSION_DATE });
}

describe('CalendarSchedulingPolicy', () => {
  it('revoit le niveau 1 tous les jours', () => {
    expect([1, 2, 3].every((dayNumber) => isDue('LEVEL_1', dayNumber))).toBe(true);
  });

  it('revoit le niveau 2 les jours pairs', () => {
    expect(isDue('LEVEL_2', 2)).toBe(true);
    expect(isDue('LEVEL_2', 3)).toBe(false);
  });

  it('revoit le niveau 4 les jours 5, 10, 15 (tableau du sujet)', () => {
    expect(isDue('LEVEL_4', 5)).toBe(true);
    expect(isDue('LEVEL_4', 10)).toBe(true);
    expect(isDue('LEVEL_4', 6)).toBe(false);
  });

  it('revoit le niveau 6 le jour 13', () => {
    expect(isDue('LEVEL_6', 13)).toBe(true);
    expect(isDue('LEVEL_6', 12)).toBe(false);
  });

  it('ne revoit jamais une fiche stabilisée', () => {
    expect(isDue('STABILIZED', 13)).toBe(false);
  });
});

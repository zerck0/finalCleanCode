import { describe, expect, it } from 'vitest';
import { LastReviewDateSchedulingPolicy } from '../../src/domain/session/LastReviewDateSchedulingPolicy.js';
import { aComplexityCard } from '../helpers/cardFactory.js';

const LAST_REVIEW_DATE = '2026-12-01';
const policy = new LastReviewDateSchedulingPolicy();

/** Date située n jours après la dernière revue (le 1er décembre). */
function daysAfterLastReview(numberOfDays: number): string {
  return `2026-12-${String(1 + numberOfDays).padStart(2, '0')}`;
}

function isDue(levelCode: string, numberOfDays: number): boolean {
  const card = aComplexityCard({ levelCode, lastReviewDate: LAST_REVIEW_DATE });
  const sessionDate = daysAfterLastReview(numberOfDays);
  return policy.isDue(card, { sessionDate, firstSessionDate: LAST_REVIEW_DATE });
}

describe('LastReviewDateSchedulingPolicy', () => {
  it('revoit une fiche jamais revue', () => {
    const card = aComplexityCard({ levelCode: 'LEVEL_3', lastReviewDate: null });

    expect(policy.isDue(card, { sessionDate: '2026-12-01', firstSessionDate: '2026-12-01' })).toBe(true);
  });

  it('revoit le niveau 1 le lendemain de la dernière revue', () => {
    expect(isDue('LEVEL_1', 0)).toBe(false);
    expect(isDue('LEVEL_1', 1)).toBe(true);
  });

  it('revoit le niveau 2 deux jours après la dernière revue', () => {
    expect(isDue('LEVEL_2', 1)).toBe(false);
    expect(isDue('LEVEL_2', 2)).toBe(true);
  });

  it('attend 13 jours après la dernière revue pour le niveau 6 (exemple du sujet)', () => {
    expect(isDue('LEVEL_6', 12)).toBe(false);
    expect(isDue('LEVEL_6', 13)).toBe(true);
  });

  it('revoit une fiche dont le délai est dépassé', () => {
    expect(isDue('LEVEL_3', 10)).toBe(true);
  });

  it('ne revoit jamais une fiche stabilisée', () => {
    expect(isDue('STABILIZED', 30)).toBe(false);
  });
});

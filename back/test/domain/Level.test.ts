import { describe, expect, it } from 'vitest';
import { Level, StabilizedLevelHasNoReviewError, UnknownLevelError } from '../../src/domain/card/Level.js';

describe('Level', () => {
  it('commence au niveau 1', () => {
    expect(Level.first().code).toBe('LEVEL_1');
  });

  it.each([
    ['LEVEL_1', 1],
    ['LEVEL_2', 2],
    ['LEVEL_3', 3],
    ['LEVEL_4', 5],
    ['LEVEL_5', 8],
    ['LEVEL_6', 13],
  ])('le %s est revu tous les %i jours', (code, expectedDelay) => {
    expect(Level.fromCode(code).reviewDelayInDays()).toBe(expectedDelay);
  });

  it("une fiche stabilisée n'a plus de délai de revue", () => {
    expect(() => Level.fromCode('STABILIZED').reviewDelayInDays()).toThrow(StabilizedLevelHasNoReviewError);
  });

  it('refuse un niveau inconnu', () => {
    expect(() => Level.fromCode('LEVEL_7')).toThrow(UnknownLevelError);
  });

  describe('après une revue', () => {
    it('monte d\'un niveau si conforme', () => {
      expect(Level.fromCode('LEVEL_2').afterReview('CONFORM').code).toBe('LEVEL_3');
    });

    it('devient stabilisé si conforme au niveau 6', () => {
      expect(Level.fromCode('LEVEL_6').afterReview('CONFORM').code).toBe('STABILIZED');
    });

    it("recule d'un niveau en cas d'écart mineur", () => {
      expect(Level.fromCode('LEVEL_3').afterReview('MINOR_DEVIATION').code).toBe('LEVEL_2');
    });

    it("reste au niveau 1 en cas d'écart mineur au niveau 1", () => {
      expect(Level.first().afterReview('MINOR_DEVIATION').code).toBe('LEVEL_1');
    });

    it("revient au niveau 1 en cas d'écart majeur", () => {
      expect(Level.fromCode('LEVEL_5').afterReview('MAJOR_DEVIATION').code).toBe('LEVEL_1');
    });
  });

  it('compare deux niveaux par leur code', () => {
    expect(Level.fromCode('LEVEL_2').equals(Level.fromCode('LEVEL_2'))).toBe(true);
    expect(Level.fromCode('LEVEL_2').equals(Level.first())).toBe(false);
  });
});

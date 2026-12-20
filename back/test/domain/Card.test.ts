import { describe, expect, it } from 'vitest';
import { Card, EmptyModuleError, StabilizedCardReviewError } from '../../src/domain/card/Card.js';
import { Level } from '../../src/domain/card/Level.js';
import { MeasuredValue } from '../../src/domain/card/MeasuredValue.js';
import { Threshold } from '../../src/domain/card/Threshold.js';
import { findMetricByCode } from '../../src/domain/metric/MetricCatalog.js';

const REVIEW_DATE = '2026-12-21';

/** Fiche « complexité cyclomatique ≤ 10 » au niveau demandé. */
function complexityCardAtLevel(levelCode: string): Card {
  return Card.restore({
    id: 'card-1',
    ownerId: 'user-1',
    module: 'src/order/OrderService.ts',
    metric: findMetricByCode('CYCLOMATIC_COMPLEXITY'),
    threshold: Threshold.of(10),
    tags: [],
    level: Level.fromCode(levelCode),
    lastReviewDate: null,
  });
}

describe('Card', () => {
  describe('création', () => {
    it('place la nouvelle fiche au niveau 1, sans date de revue', () => {
      const card = Card.create({
        id: 'card-1',
        ownerId: 'user-1',
        module: 'src/order/OrderService.ts',
        metric: findMetricByCode('TEST_COVERAGE'),
        threshold: Threshold.of(80),
      });

      expect(card.level.code).toBe('LEVEL_1');
      expect(card.lastReviewDate).toBeNull();
      expect(card.tags).toEqual([]);
    });

    it('refuse un module vide', () => {
      const createCardWithBlankModule = () =>
        Card.create({
          id: 'card-1',
          ownerId: 'user-1',
          module: '   ',
          metric: findMetricByCode('TEST_COVERAGE'),
          threshold: Threshold.of(80),
        });

      expect(createCardWithBlankModule).toThrow(EmptyModuleError);
    });

    it('nettoie les tags : espaces, tags vides et doublons', () => {
      const card = Card.create({
        id: 'card-1',
        ownerId: 'user-1',
        module: 'src/order/OrderService.ts',
        metric: findMetricByCode('TEST_COVERAGE'),
        threshold: Threshold.of(80),
        tags: [' back ', 'domain', '', 'back'],
      });

      expect(card.tags).toEqual(['back', 'domain']);
      expect(card.hasTag('back')).toBe(true);
      expect(card.hasTag('front')).toBe(false);
    });
  });

  it("l'évaluation ne modifie pas la fiche", () => {
    const card = complexityCardAtLevel('LEVEL_2');

    const evaluation = card.evaluate(MeasuredValue.of(13));

    expect(evaluation.conformity).toBe('MAJOR_DEVIATION');
    expect(card.level.code).toBe('LEVEL_2');
  });

  describe('revue', () => {
    it('une fiche conforme passe au niveau supérieur', () => {
      const card = complexityCardAtLevel('LEVEL_2');

      const outcome = card.review(MeasuredValue.of(8), REVIEW_DATE);

      expect(outcome.previousLevel.code).toBe('LEVEL_2');
      expect(card.level.code).toBe('LEVEL_3');
      expect(card.lastReviewDate).toBe(REVIEW_DATE);
    });

    it("une fiche avec un écart mineur recule d'un niveau", () => {
      const card = complexityCardAtLevel('LEVEL_3');

      card.review(MeasuredValue.of(12), REVIEW_DATE);

      expect(card.level.code).toBe('LEVEL_2');
    });

    it('une fiche avec un écart majeur revient au niveau 1', () => {
      const card = complexityCardAtLevel('LEVEL_4');

      card.review(MeasuredValue.of(13), REVIEW_DATE);

      expect(card.level.code).toBe('LEVEL_1');
    });

    it('une fiche conforme au niveau 6 est stabilisée', () => {
      const card = complexityCardAtLevel('LEVEL_6');

      card.review(MeasuredValue.of(5), REVIEW_DATE);

      expect(card.level.isStabilized()).toBe(true);
    });

    it("la dérogation fait monter la fiche, mais garde l'évaluation réelle", () => {
      const card = complexityCardAtLevel('LEVEL_2');

      const outcome = card.review(MeasuredValue.of(13), REVIEW_DATE, true);

      expect(card.level.code).toBe('LEVEL_3');
      expect(outcome.waived).toBe(true);
      expect(outcome.evaluation.conformity).toBe('MAJOR_DEVIATION');
    });

    it('refuse de revoir une fiche stabilisée', () => {
      const card = complexityCardAtLevel('STABILIZED');

      expect(() => card.review(MeasuredValue.of(5), REVIEW_DATE)).toThrow(StabilizedCardReviewError);
    });
  });
});

import { describe, expect, it } from 'vitest';
import { AVAILABLE_METRICS } from '../../src/domain/metric/MetricCatalog.js';
import { assertValidIsoDate } from '../../src/domain/shared/IsoDate.js';
import { DEFAULT_USER_ID } from '../../src/domain/user/UserId.js';
import { createSeedCards } from '../../src/infrastructure/persistence/seedCards.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

describe('createSeedCards', () => {
  it("fournit des fiches valides appartenant à l'utilisateur par défaut", () => {
    const cards = createSeedCards();
    const ids = cards.map((card) => card.id);

    expect(cards.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    cards.forEach((card) => {
      expect(card.ownerId).toBe(DEFAULT_USER_ID);
      expect(card.id).toMatch(UUID_REGEX);
      if (card.lastReviewDate !== null) {
        expect(() => assertValidIsoDate(card.lastReviewDate)).not.toThrow();
      }
    });
  });

  it('couvre toutes les métriques disponibles et inclut des fiches de niveau 1', () => {
    const cards = createSeedCards();
    const metricCodes = new Set(cards.map((card) => card.metric.code));

    AVAILABLE_METRICS.forEach((metric) => {
      expect(metricCodes.has(metric.code)).toBe(true);
    });
    expect(cards.some((card) => card.level.code === 'LEVEL_1')).toBe(true);
    expect(cards.some((card) => card.level.isStabilized())).toBe(true);
  });
});

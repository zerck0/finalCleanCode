import { describe, expect, it } from 'vitest';
import { AVAILABLE_METRICS, findMetricByCode, UnknownMetricError } from '../../src/domain/metric/MetricCatalog.js';

describe('MetricCatalog', () => {
  it('propose les 5 métriques du sujet', () => {
    const codes = AVAILABLE_METRICS.map((metric) => metric.code);

    expect(codes).toEqual([
      'TEST_COVERAGE',
      'CYCLOMATIC_COMPLEXITY',
      'FUNCTION_LENGTH',
      'PARAMETER_COUNT',
      'DUPLICATION_RATE',
    ]);
  });

  it('la couverture de test doit être au moins égale au seuil', () => {
    expect(findMetricByCode('TEST_COVERAGE').comparison).toBe('AT_LEAST');
  });

  it('la complexité cyclomatique doit être au plus égale au seuil', () => {
    expect(findMetricByCode('CYCLOMATIC_COMPLEXITY').comparison).toBe('AT_MOST');
  });

  it('refuse une métrique inconnue', () => {
    expect(() => findMetricByCode('LINES_OF_CODE')).toThrow(UnknownMetricError);
  });
});

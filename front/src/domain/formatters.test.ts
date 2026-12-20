import {
  collectAvailableTags,
  formatComparisonSymbol,
  formatConformity,
  formatDeviationRate,
  formatLevel,
  formatLevelWithInterval,
  formatThreshold,
  parseTagsInput,
} from './formatters';
import type { Metric } from './models';

const coverageMetric: Metric = {
  code: 'TEST_COVERAGE',
  label: 'Couverture de tests',
  unit: '%',
  comparison: 'AT_LEAST',
};

const complexityMetric: Metric = {
  code: 'CYCLOMATIC_COMPLEXITY',
  label: 'Complexité cyclomatique',
  unit: '',
  comparison: 'AT_MOST',
};

describe('formatters', () => {
  it('formate les niveaux avec ou sans délai', () => {
    expect(formatLevel('LEVEL_1')).toBe('Niveau 1');
    expect(formatLevel('STABILIZED')).toBe('Stabilisée');
    expect(formatLevelWithInterval('LEVEL_3')).toBe('Niveau 3 (3 j)');
    expect(formatLevelWithInterval('LEVEL_6')).toBe('Niveau 6 (13 j)');
    expect(formatLevelWithInterval('STABILIZED')).toBe('Stabilisée');
  });

  it('formate les conformités et écarts relatifs', () => {
    expect(formatConformity('CONFORM')).toBe('Conforme');
    expect(formatConformity('MINOR_DEVIATION')).toBe('Écart mineur (≤ 20 %)');
    expect(formatConformity('MAJOR_DEVIATION')).toBe('Écart majeur (> 20 %)');
    expect(formatDeviationRate(0)).toBe('0 %');
    expect(formatDeviationRate(0.2)).toBe('20 %');
    expect(formatDeviationRate(0.1234)).toBe('12.3 %');
  });

  it('formate les seuils selon la métrique et son sens de comparaison', () => {
    expect(formatComparisonSymbol('AT_LEAST')).toBe('≥');
    expect(formatComparisonSymbol('AT_MOST')).toBe('≤');
    expect(formatThreshold(80, coverageMetric)).toBe('≥ 80 %');
    expect(formatThreshold(10, complexityMetric)).toBe('≤ 10');
    expect(formatThreshold(10)).toBe('10');
  });

  it('parse les tags saisis et extrait les tags uniques triés', () => {
    expect(parseTagsInput(' back , domain, back,  , api ')).toEqual(['back', 'domain', 'api']);
    expect(parseTagsInput('')).toEqual([]);
    expect(
      collectAvailableTags([{ tags: ['front', 'ui'] }, { tags: ['back', 'ui', 'api'] }]),
    ).toEqual(['api', 'back', 'front', 'ui']);
  });
});

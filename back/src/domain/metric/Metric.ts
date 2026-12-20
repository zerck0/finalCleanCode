export type MetricCode =
  | 'TEST_COVERAGE'
  | 'CYCLOMATIC_COMPLEXITY'
  | 'FUNCTION_LENGTH'
  | 'PARAMETER_COUNT'
  | 'DUPLICATION_RATE';

/**
 * Sens dans lequel une mesure doit respecter le seuil :
 * - AT_LEAST : conforme si mesure ≥ seuil
 * - AT_MOST  : conforme si mesure ≤ seuil
 */
export type Comparison = 'AT_LEAST' | 'AT_MOST';

export interface Metric {
  readonly code: MetricCode;
  readonly label: string;
  readonly unit: string;
  readonly comparison: Comparison;
}

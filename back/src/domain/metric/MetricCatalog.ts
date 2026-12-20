import { DomainError } from '../shared/DomainError.js';
import type { Metric } from './Metric.js';

export class UnknownMetricError extends DomainError {
  constructor(code: string) {
    super(`La métrique "${code}" n'existe pas.`);
  }
}

/**
 * Liste des métriques disponibles.
 * Pour ajouter une métrique : ajouter son code dans MetricCode puis une entrée ici.
 * Aucune autre partie du code n'a besoin d'être modifiée.
 */
export const AVAILABLE_METRICS: readonly Metric[] = [
  { code: 'TEST_COVERAGE', label: 'Couverture de test', unit: '%', comparison: 'AT_LEAST' },
  { code: 'CYCLOMATIC_COMPLEXITY', label: 'Complexité cyclomatique maximale', unit: '', comparison: 'AT_MOST' },
  { code: 'FUNCTION_LENGTH', label: "Longueur maximale d'une fonction", unit: 'lignes', comparison: 'AT_MOST' },
  { code: 'PARAMETER_COUNT', label: "Nombre maximal de paramètres d'une fonction", unit: '', comparison: 'AT_MOST' },
  { code: 'DUPLICATION_RATE', label: 'Taux de duplication', unit: '%', comparison: 'AT_MOST' },
];

export function findMetricByCode(code: string): Metric {
  const metric = AVAILABLE_METRICS.find((availableMetric) => availableMetric.code === code);

  if (metric === undefined) {
    throw new UnknownMetricError(code);
  }

  return metric;
}

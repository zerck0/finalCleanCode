import type { Comparison } from '../metric/Metric.js';
import type { MeasuredValue } from './MeasuredValue.js';
import type { Threshold } from './Threshold.js';

/** Au-delà de 20 % d'écart par rapport au seuil, l'écart est considéré comme majeur. */
export const MINOR_DEVIATION_TOLERANCE = 0.2;

export type Conformity = 'CONFORM' | 'MINOR_DEVIATION' | 'MAJOR_DEVIATION';

/** Résultat de la comparaison d'une mesure avec le seuil d'une fiche. */
export interface Evaluation {
  readonly measuredValue: number;
  readonly threshold: number;
  readonly comparison: Comparison;
  readonly deviationRate: number;
  readonly conformity: Conformity;
}

export function evaluateMeasure(
  measuredValue: MeasuredValue,
  threshold: Threshold,
  comparison: Comparison,
): Evaluation {
  // Étape 1 : la mesure respecte-t-elle le seuil dans le sens de la métrique ?
  const isConform = respectsThreshold(measuredValue.value, threshold.value, comparison);

  // Étape 2 : si non, on calcule l'écart relatif au seuil
  const deviationRate = isConform ? 0 : computeDeviationRate(measuredValue.value, threshold.value);

  // Étape 3 : on en déduit la conformité
  const conformity = isConform ? 'CONFORM' : classifyDeviation(deviationRate);

  return {
    measuredValue: measuredValue.value,
    threshold: threshold.value,
    comparison,
    deviationRate,
    conformity,
  };
}

function respectsThreshold(measure: number, threshold: number, comparison: Comparison): boolean {
  if (comparison === 'AT_LEAST') {
    return measure >= threshold;
  }
  return measure <= threshold;
}

/** écart = |mesure − seuil| / seuil */
function computeDeviationRate(measure: number, threshold: number): number {
  const rawRate = Math.abs(measure - threshold) / threshold;

  // Arrondi pour éviter les erreurs de calcul des nombres à virgule
  // (ex. 0.20000000000000004 doit compter comme 20 %, donc comme un écart mineur)
  return roundToSixDecimals(rawRate);
}

function roundToSixDecimals(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function classifyDeviation(deviationRate: number): Conformity {
  if (deviationRate <= MINOR_DEVIATION_TOLERANCE) {
    return 'MINOR_DEVIATION';
  }
  return 'MAJOR_DEVIATION';
}

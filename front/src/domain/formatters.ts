import type { Comparison, Conformity, LevelCode, Metric } from './models';

const LEVEL_LABELS: Record<LevelCode, string> = {
  LEVEL_1: 'Niveau 1',
  LEVEL_2: 'Niveau 2',
  LEVEL_3: 'Niveau 3',
  LEVEL_4: 'Niveau 4',
  LEVEL_5: 'Niveau 5',
  LEVEL_6: 'Niveau 6',
  STABILIZED: 'Stabilisée',
};

const LEVEL_INTERVAL_DAYS: Record<Exclude<LevelCode, 'STABILIZED'>, number> = {
  LEVEL_1: 1,
  LEVEL_2: 2,
  LEVEL_3: 3,
  LEVEL_4: 5,
  LEVEL_5: 8,
  LEVEL_6: 13,
};

const CONFORMITY_LABELS: Record<Conformity, string> = {
  CONFORM: 'Conforme',
  MINOR_DEVIATION: 'Écart mineur (≤ 20 %)',
  MAJOR_DEVIATION: 'Écart majeur (> 20 %)',
};

export function formatLevel(level: LevelCode): string {
  return LEVEL_LABELS[level];
}

export function formatLevelWithInterval(level: LevelCode): string {
  if (level === 'STABILIZED') {
    return LEVEL_LABELS.STABILIZED;
  }
  const days = LEVEL_INTERVAL_DAYS[level];
  return `${LEVEL_LABELS[level]} (${days} j)`;
}

export function formatConformity(conformity: Conformity): string {
  return CONFORMITY_LABELS[conformity];
}

export function formatComparisonSymbol(comparison: Comparison): string {
  return comparison === 'AT_LEAST' ? '≥' : '≤';
}

export function formatThreshold(threshold: number, metric?: Metric): string {
  if (!metric) {
    return String(threshold);
  }
  const symbol = formatComparisonSymbol(metric.comparison);
  const unitSuffix = metric.unit ? ` ${metric.unit}` : '';
  return `${symbol} ${threshold}${unitSuffix}`;
}

export function formatDeviationRate(deviationRate: number): string {
  const percent = deviationRate * 100;
  return `${Number(percent.toFixed(1))} %`;
}

export function parseTagsInput(raw: string): string[] {
  const unique = new Set<string>();
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (trimmed !== '') {
      unique.add(trimmed);
    }
  }
  return [...unique];
}

export function collectAvailableTags(cards: { tags: string[] }[]): string[] {
  const tags = new Set<string>();
  for (const card of cards) {
    for (const tag of card.tags) {
      tags.add(tag);
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b));
}

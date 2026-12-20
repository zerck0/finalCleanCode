import type { ReviewApi } from '../application/ReviewApi';
import type { Card, Metric } from '../domain/models';

export const SAMPLE_METRICS: Metric[] = [
  {
    code: 'TEST_COVERAGE',
    label: 'Couverture de tests',
    unit: '%',
    comparison: 'AT_LEAST',
  },
  {
    code: 'CYCLOMATIC_COMPLEXITY',
    label: 'Complexité cyclomatique',
    unit: '',
    comparison: 'AT_MOST',
  },
];

export const SAMPLE_CARDS: Card[] = [
  {
    id: 'card-1',
    module: 'src/domain/card/Card.ts',
    metric: 'TEST_COVERAGE',
    threshold: 80,
    tags: ['back', 'domain'],
    level: 'LEVEL_1',
    lastReviewDate: null,
  },
  {
    id: 'card-2',
    module: 'src/ui/App.tsx',
    metric: 'CYCLOMATIC_COMPLEXITY',
    threshold: 10,
    tags: ['front', 'ui'],
    level: 'LEVEL_2',
    lastReviewDate: '2026-12-18',
  },
];

export function createFakeApi(overrides: Partial<ReviewApi> = {}): ReviewApi {
  return {
    getMetrics: vi.fn().mockResolvedValue(SAMPLE_METRICS),
    getCards: vi.fn().mockResolvedValue(SAMPLE_CARDS),
    createCard: vi.fn().mockImplementation(async (input) => ({
      id: 'card-new',
      ...input,
      tags: input.tags ?? [],
      level: 'LEVEL_1',
      lastReviewDate: null,
    })),
    startReviewSession: vi.fn().mockResolvedValue({
      date: '2026-12-20',
      cards: [SAMPLE_CARDS[0]],
    }),
    evaluateMeasure: vi.fn().mockResolvedValue({
      measuredValue: 70,
      threshold: 80,
      comparison: 'AT_LEAST',
      deviationRate: 0.125,
      conformity: 'MINOR_DEVIATION',
    }),
    reviewCard: vi.fn().mockResolvedValue({
      card: { ...SAMPLE_CARDS[0], level: 'LEVEL_2', lastReviewDate: '2026-12-20' },
      evaluation: {
        measuredValue: 70,
        threshold: 80,
        comparison: 'AT_LEAST',
        deviationRate: 0.125,
        conformity: 'MINOR_DEVIATION',
      },
      previousLevel: 'LEVEL_1',
      waived: true,
    }),
    ...overrides,
  };
}

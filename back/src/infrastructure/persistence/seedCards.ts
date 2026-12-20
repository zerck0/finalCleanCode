import { Card } from '../../domain/card/Card.js';
import { Level, type LevelCode } from '../../domain/card/Level.js';
import { Threshold } from '../../domain/card/Threshold.js';
import type { MetricCode } from '../../domain/metric/Metric.js';
import { findMetricByCode } from '../../domain/metric/MetricCatalog.js';
import type { IsoDate } from '../../domain/shared/IsoDate.js';
import { DEFAULT_USER_ID } from '../../domain/user/UserId.js';

interface SeedCardDefinition {
  id: string;
  module: string;
  metricCode: MetricCode;
  threshold: number;
  tags: string[];
  levelCode: LevelCode;
  lastReviewDate: IsoDate | null;
}

const SEED_CARD_DEFINITIONS: readonly SeedCardDefinition[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    module: 'src/domain/card/Card.ts',
    metricCode: 'TEST_COVERAGE',
    threshold: 80,
    tags: ['back', 'domain'],
    levelCode: 'LEVEL_1',
    lastReviewDate: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    module: 'src/application/usecases/ReviewCard.ts',
    metricCode: 'CYCLOMATIC_COMPLEXITY',
    threshold: 10,
    tags: ['back', 'application'],
    levelCode: 'LEVEL_1',
    lastReviewDate: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    module: 'src/infrastructure/http/createApp.ts',
    metricCode: 'FUNCTION_LENGTH',
    threshold: 40,
    tags: ['back', 'api'],
    levelCode: 'LEVEL_1',
    lastReviewDate: null,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    module: 'src/domain/card/Evaluation.ts',
    metricCode: 'PARAMETER_COUNT',
    threshold: 4,
    tags: ['back', 'domain'],
    levelCode: 'LEVEL_2',
    lastReviewDate: '2026-12-18',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    module: 'src/ui/ReviewSessionPage.tsx',
    metricCode: 'DUPLICATION_RATE',
    threshold: 5,
    tags: ['front', 'ui'],
    levelCode: 'LEVEL_3',
    lastReviewDate: '2026-12-17',
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    module: 'src/infrastructure/persistence/InMemoryCardRepository.ts',
    metricCode: 'TEST_COVERAGE',
    threshold: 90,
    tags: ['back', 'infra'],
    levelCode: 'LEVEL_4',
    lastReviewDate: '2026-12-15',
  },
  {
    id: '11111111-1111-4111-8111-111111111107',
    module: 'src/ui/CardForm.tsx',
    metricCode: 'FUNCTION_LENGTH',
    threshold: 50,
    tags: ['front', 'ui'],
    levelCode: 'LEVEL_5',
    lastReviewDate: '2026-12-12',
  },
  {
    id: '11111111-1111-4111-8111-111111111108',
    module: 'src/domain/shared/IsoDate.ts',
    metricCode: 'CYCLOMATIC_COMPLEXITY',
    threshold: 5,
    tags: ['back', 'domain'],
    levelCode: 'STABILIZED',
    lastReviewDate: '2026-12-01',
  },
];

/** Crée un jeu de fiches de démonstration chargé au démarrage du serveur. */
export function createSeedCards(): Card[] {
  return SEED_CARD_DEFINITIONS.map((definition) =>
    Card.restore({
      id: definition.id,
      ownerId: DEFAULT_USER_ID,
      module: definition.module,
      metric: findMetricByCode(definition.metricCode),
      threshold: Threshold.of(definition.threshold),
      tags: [...definition.tags],
      level: Level.fromCode(definition.levelCode),
      lastReviewDate: definition.lastReviewDate,
    }),
  );
}

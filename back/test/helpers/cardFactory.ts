import { Card } from '../../src/domain/card/Card.js';
import { Level } from '../../src/domain/card/Level.js';
import { Threshold } from '../../src/domain/card/Threshold.js';
import { findMetricByCode } from '../../src/domain/metric/MetricCatalog.js';

export const OWNER_ID = 'user-1';

interface CardOptions {
  id?: string;
  ownerId?: string;
  levelCode?: string;
  tags?: string[];
  lastReviewDate?: string | null;
}

/** Fiche de test « complexité cyclomatique ≤ 10 ». */
export function aComplexityCard(options: CardOptions = {}): Card {
  return Card.restore({
    id: options.id ?? 'card-1',
    ownerId: options.ownerId ?? OWNER_ID,
    module: 'src/order/OrderService.ts',
    metric: findMetricByCode('CYCLOMATIC_COMPLEXITY'),
    threshold: Threshold.of(10),
    tags: options.tags ?? [],
    level: Level.fromCode(options.levelCode ?? 'LEVEL_1'),
    lastReviewDate: options.lastReviewDate ?? null,
  });
}

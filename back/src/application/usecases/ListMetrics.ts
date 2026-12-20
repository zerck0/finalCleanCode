import type { Metric } from '../../domain/metric/Metric.js';
import { AVAILABLE_METRICS } from '../../domain/metric/MetricCatalog.js';

/** GET /metrics : liste les métriques disponibles. */
export class ListMetrics {
  execute(): readonly Metric[] {
    return AVAILABLE_METRICS;
  }
}

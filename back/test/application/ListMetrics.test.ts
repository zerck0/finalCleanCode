import { describe, expect, it } from 'vitest';
import { ListMetrics } from '../../src/application/usecases/ListMetrics.js';

describe('ListMetrics', () => {
  it('renvoie les 5 métriques disponibles', () => {
    expect(new ListMetrics().execute()).toHaveLength(5);
  });
});

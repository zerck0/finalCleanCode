import { describe, expect, it } from 'vitest';
import { SystemClock } from '../../src/infrastructure/clock/SystemClock.js';

describe('SystemClock', () => {
  it('renvoie la date du jour au format AAAA-MM-JJ', () => {
    expect(new SystemClock().today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

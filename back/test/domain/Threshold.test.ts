import { describe, expect, it } from 'vitest';
import { InvalidThresholdError, Threshold } from '../../src/domain/card/Threshold.js';

describe('Threshold', () => {
  it('accepte une valeur strictement positive', () => {
    expect(Threshold.of(10).value).toBe(10);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY])('refuse la valeur %s', (invalidValue) => {
    expect(() => Threshold.of(invalidValue)).toThrow(InvalidThresholdError);
  });
});

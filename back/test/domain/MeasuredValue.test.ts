import { describe, expect, it } from 'vitest';
import { InvalidMeasuredValueError, MeasuredValue } from '../../src/domain/card/MeasuredValue.js';

describe('MeasuredValue', () => {
  it.each([0, 12.5])('accepte la valeur %s', (validValue) => {
    expect(MeasuredValue.of(validValue).value).toBe(validValue);
  });

  it.each([-1, Number.NaN])('refuse la valeur %s', (invalidValue) => {
    expect(() => MeasuredValue.of(invalidValue)).toThrow(InvalidMeasuredValueError);
  });
});

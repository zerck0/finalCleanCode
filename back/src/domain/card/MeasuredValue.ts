import { DomainError } from '../shared/DomainError.js';

export class InvalidMeasuredValueError extends DomainError {
  constructor(value: number) {
    super(`La mesure doit être positive ou nulle (reçu : ${value}).`);
  }
}

/** Valeur relevée sur un module pendant une revue. Positive ou nulle. */
export class MeasuredValue {
  private constructor(readonly value: number) {}

  static of(value: number): MeasuredValue {
    const isPositiveOrZeroNumber = Number.isFinite(value) && value >= 0;

    if (!isPositiveOrZeroNumber) {
      throw new InvalidMeasuredValueError(value);
    }

    return new MeasuredValue(value);
  }
}

import { DomainError } from '../shared/DomainError.js';

export class InvalidThresholdError extends DomainError {
  constructor(value: number) {
    super(`Le seuil doit être strictement positif (reçu : ${value}).`);
  }
}

/** Valeur à respecter pour une métrique. Toujours strictement positive. */
export class Threshold {
  private constructor(readonly value: number) {}

  static of(value: number): Threshold {
    const isStrictlyPositiveNumber = Number.isFinite(value) && value > 0;

    if (!isStrictlyPositiveNumber) {
      throw new InvalidThresholdError(value);
    }

    return new Threshold(value);
  }
}

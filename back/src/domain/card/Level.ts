import { DomainError } from '../shared/DomainError.js';
import type { Conformity } from './Evaluation.js';

export type LevelCode =
  | 'LEVEL_1'
  | 'LEVEL_2'
  | 'LEVEL_3'
  | 'LEVEL_4'
  | 'LEVEL_5'
  | 'LEVEL_6'
  | 'STABILIZED';

/** Niveaux dans l'ordre, du premier au dernier. */
const ORDERED_LEVEL_CODES: readonly LevelCode[] = [
  'LEVEL_1',
  'LEVEL_2',
  'LEVEL_3',
  'LEVEL_4',
  'LEVEL_5',
  'LEVEL_6',
  'STABILIZED',
];

/** Délai entre deux revues (suite de Fibonacci). Une fiche stabilisée n'est plus revue. */
const REVIEW_DELAY_IN_DAYS: Readonly<Record<Exclude<LevelCode, 'STABILIZED'>, number>> = {
  LEVEL_1: 1,
  LEVEL_2: 2,
  LEVEL_3: 3,
  LEVEL_4: 5,
  LEVEL_5: 8,
  LEVEL_6: 13,
};

export class UnknownLevelError extends DomainError {
  constructor(code: string) {
    super(`Le niveau "${code}" n'existe pas.`);
  }
}

export class StabilizedLevelHasNoReviewError extends DomainError {
  constructor() {
    super("Une fiche stabilisée n'est plus revue.");
  }
}

/** Niveau d'une fiche : de 1 à 6, puis STABILIZED quand la fiche sort du système. */
export class Level {
  private constructor(readonly code: LevelCode) {}

  static first(): Level {
    return new Level('LEVEL_1');
  }

  static fromCode(code: string): Level {
    const levelCode = ORDERED_LEVEL_CODES.find((knownCode) => knownCode === code);

    if (levelCode === undefined) {
      throw new UnknownLevelError(code);
    }

    return new Level(levelCode);
  }

  isStabilized(): boolean {
    return this.code === 'STABILIZED';
  }

  reviewDelayInDays(): number {
    if (this.code === 'STABILIZED') {
      throw new StabilizedLevelHasNoReviewError();
    }
    return REVIEW_DELAY_IN_DAYS[this.code];
  }

  /** Nouveau niveau après une revue, selon la conformité obtenue. */
  afterReview(conformity: Conformity): Level {
    switch (conformity) {
      case 'CONFORM':
        return this.next();
      case 'MINOR_DEVIATION':
        return this.previous();
      case 'MAJOR_DEVIATION':
        return Level.first();
    }
  }

  equals(other: Level): boolean {
    return this.code === other.code;
  }

  private next(): Level {
    const lastIndex = ORDERED_LEVEL_CODES.length - 1;
    const nextIndex = Math.min(this.position() + 1, lastIndex);
    return new Level(ORDERED_LEVEL_CODES[nextIndex]);
  }

  /** Recule d'un niveau, sans descendre sous le niveau 1. */
  private previous(): Level {
    const previousIndex = Math.max(this.position() - 1, 0);
    return new Level(ORDERED_LEVEL_CODES[previousIndex]);
  }

  private position(): number {
    return ORDERED_LEVEL_CODES.indexOf(this.code);
  }
}

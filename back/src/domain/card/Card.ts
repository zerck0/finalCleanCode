import type { Metric } from '../metric/Metric.js';
import { DomainError } from '../shared/DomainError.js';
import type { IsoDate } from '../shared/IsoDate.js';
import type { UserId } from '../user/UserId.js';
import { evaluateMeasure, type Evaluation } from './Evaluation.js';
import { Level } from './Level.js';
import type { MeasuredValue } from './MeasuredValue.js';
import type { Threshold } from './Threshold.js';

export class EmptyModuleError extends DomainError {
  constructor() {
    super('Le module à surveiller ne peut pas être vide.');
  }
}

export class StabilizedCardReviewError extends DomainError {
  constructor(cardId: string) {
    super(`La fiche ${cardId} est stabilisée : elle ne peut plus être revue.`);
  }
}

/** Données nécessaires pour créer une nouvelle fiche. */
export interface NewCardData {
  id: string;
  ownerId: UserId;
  module: string;
  metric: Metric;
  threshold: Threshold;
  tags?: string[];
}

/** État complet d'une fiche, utilisé pour la recharger depuis un repository. */
export interface CardState extends Required<NewCardData> {
  level: Level;
  lastReviewDate: IsoDate | null;
}

/** Ce que la revue d'une fiche a produit. */
export interface ReviewOutcome {
  card: Card;
  evaluation: Evaluation;
  previousLevel: Level;
  waived: boolean;
}

/**
 * Fiche de revue : un module à surveiller, une métrique et un seuil.
 * Elle porte les règles de changement de niveau après une revue.
 */
export class Card {
  private constructor(private state: CardState) {}

  /** Crée une nouvelle fiche, placée au niveau 1. */
  static create(data: NewCardData): Card {
    const module = data.module.trim();

    if (module === '') {
      throw new EmptyModuleError();
    }

    return new Card({
      id: data.id,
      ownerId: data.ownerId,
      module,
      metric: data.metric,
      threshold: data.threshold,
      tags: cleanTags(data.tags ?? []),
      level: Level.first(),
      lastReviewDate: null,
    });
  }

  /** Recharge une fiche existante (utilisé par les repositories). */
  static restore(state: CardState): Card {
    return new Card({ ...state });
  }

  get id(): string {
    return this.state.id;
  }

  get ownerId(): UserId {
    return this.state.ownerId;
  }

  get module(): string {
    return this.state.module;
  }

  get metric(): Metric {
    return this.state.metric;
  }

  get threshold(): Threshold {
    return this.state.threshold;
  }

  get tags(): readonly string[] {
    return this.state.tags;
  }

  get level(): Level {
    return this.state.level;
  }

  get lastReviewDate(): IsoDate | null {
    return this.state.lastReviewDate;
  }

  hasTag(tag: string): boolean {
    return this.state.tags.includes(tag);
  }

  /** Compare une mesure au seuil, sans modifier la fiche. */
  evaluate(measuredValue: MeasuredValue): Evaluation {
    return evaluateMeasure(measuredValue, this.state.threshold, this.state.metric.comparison);
  }

  /**
   * Enregistre une revue et met à jour le niveau.
   * Avec une dérogation (waived), la fiche est traitée comme conforme quelle que soit la mesure.
   */
  review(measuredValue: MeasuredValue, reviewDate: IsoDate, waived = false): ReviewOutcome {
    if (this.state.level.isStabilized()) {
      throw new StabilizedCardReviewError(this.state.id);
    }

    // Étape 1 : on évalue la mesure (l'évaluation réelle est conservée, même en cas de dérogation)
    const evaluation = this.evaluate(measuredValue);

    // Étape 2 : la dérogation force la conformité
    const retainedConformity = waived ? 'CONFORM' : evaluation.conformity;

    // Étape 3 : on change de niveau et on retient la date de revue
    const previousLevel = this.state.level;
    this.state.level = previousLevel.afterReview(retainedConformity);
    this.state.lastReviewDate = reviewDate;

    return { card: this, evaluation, previousLevel, waived };
  }
}

/** Retire les espaces, les tags vides et les doublons. */
function cleanTags(tags: string[]): string[] {
  const trimmedTags = tags.map((tag) => tag.trim()).filter((tag) => tag !== '');
  return [...new Set(trimmedTags)];
}

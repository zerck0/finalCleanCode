import { DomainError } from '../shared/DomainError.js';
import type { IsoDate } from '../shared/IsoDate.js';
import type { UserId } from '../user/UserId.js';

export class CardNotInSessionError extends DomainError {
  constructor(cardId: string) {
    super(`La fiche ${cardId} n'est pas proposée dans la session de revue en cours.`);
  }
}

export class CardAlreadyReviewedError extends DomainError {
  constructor(cardId: string) {
    super(`La fiche ${cardId} a déjà été revue pendant cette session.`);
  }
}

export interface ReviewSessionState {
  ownerId: UserId;
  date: IsoDate;
  proposedCardIds: string[];
  reviewedCardIds: string[];
}

/**
 * Session de revue d'un utilisateur pour une journée :
 * les fiches proposées et celles déjà revues.
 */
export class ReviewSession {
  private constructor(private readonly state: ReviewSessionState) {}

  static start(ownerId: UserId, date: IsoDate, proposedCardIds: string[]): ReviewSession {
    return new ReviewSession({ ownerId, date, proposedCardIds: [...proposedCardIds], reviewedCardIds: [] });
  }

  /** Recharge une session existante (utilisé par les repositories). */
  static restore(state: ReviewSessionState): ReviewSession {
    return new ReviewSession({
      ...state,
      proposedCardIds: [...state.proposedCardIds],
      reviewedCardIds: [...state.reviewedCardIds],
    });
  }

  get ownerId(): UserId {
    return this.state.ownerId;
  }

  get date(): IsoDate {
    return this.state.date;
  }

  get proposedCardIds(): readonly string[] {
    return this.state.proposedCardIds;
  }

  get reviewedCardIds(): readonly string[] {
    return this.state.reviewedCardIds;
  }

  /** Fiches proposées mais pas encore revues : elles seront reproposées à la session suivante. */
  unreviewedCardIds(): string[] {
    return this.state.proposedCardIds.filter((cardId) => !this.state.reviewedCardIds.includes(cardId));
  }

  /** Vérifie qu'une fiche peut être revue dans cette session, puis la marque comme revue. */
  recordReview(cardId: string): void {
    if (!this.state.proposedCardIds.includes(cardId)) {
      throw new CardNotInSessionError(cardId);
    }
    if (this.state.reviewedCardIds.includes(cardId)) {
      throw new CardAlreadyReviewedError(cardId);
    }

    this.state.reviewedCardIds.push(cardId);
  }
}

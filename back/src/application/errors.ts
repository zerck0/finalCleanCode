import { DomainError } from '../domain/shared/DomainError.js';

/** Ressource introuvable → la couche HTTP renverra 404. */
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/** Action impossible car déjà faite → la couche HTTP renverra 409. */
export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class CardNotFoundError extends NotFoundError {
  constructor(cardId: string) {
    super(`La fiche ${cardId} est introuvable.`);
  }
}

export class ReviewSessionAlreadyStartedError extends ConflictError {
  constructor(date: string) {
    super(`Une session de revue a déjà été réalisée le ${date}.`);
  }
}

/** Règle métier : il faut démarrer une session avant de revoir une fiche → 400. */
export class NoReviewSessionStartedError extends DomainError {
  constructor() {
    super("Aucune session de revue n'a été démarrée.");
  }
}

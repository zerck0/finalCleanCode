import type { Card } from '../../domain/card/Card.js';
import type { UserId } from '../../domain/user/UserId.js';

/** Accès au stockage des fiches (en mémoire pour l'instant, une base plus tard). */
export interface CardRepository {
  /** Génère l'identifiant (UUID) d'une nouvelle fiche. */
  nextId(): string;
  findById(cardId: string): Promise<Card | null>;
  findAllByOwner(ownerId: UserId): Promise<Card[]>;
  save(card: Card): Promise<void>;
}

import { randomUUID } from 'node:crypto';
import type { CardRepository } from '../../application/ports/CardRepository.js';
import type { Card } from '../../domain/card/Card.js';
import type { UserId } from '../../domain/user/UserId.js';

/** Stockage des fiches en mémoire : simule une base de données. */
export class InMemoryCardRepository implements CardRepository {
  private readonly cardsById = new Map<string, Card>();

  constructor(initialCards: Card[] = []) {
    initialCards.forEach((card) => this.cardsById.set(card.id, card));
  }

  nextId(): string {
    return randomUUID();
  }

  async findById(cardId: string): Promise<Card | null> {
    return this.cardsById.get(cardId) ?? null;
  }

  async findAllByOwner(ownerId: UserId): Promise<Card[]> {
    return [...this.cardsById.values()].filter((card) => card.ownerId === ownerId);
  }

  async save(card: Card): Promise<void> {
    this.cardsById.set(card.id, card);
  }
}

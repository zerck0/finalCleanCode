import type { Card } from '../../domain/card/Card.js';
import type { UserId } from '../../domain/user/UserId.js';
import type { CardRepository } from '../ports/CardRepository.js';

export interface ListCardsQuery {
  ownerId: UserId;
  /** Si renseigné, ne garde que les fiches ayant au moins un de ces tags. */
  tags?: string[];
}

/** GET /cards : liste les fiches de l'utilisateur, éventuellement filtrées par tags. */
export class ListCards {
  constructor(private readonly cardRepository: CardRepository) {}

  async execute(query: ListCardsQuery): Promise<Card[]> {
    const cards = await this.cardRepository.findAllByOwner(query.ownerId);
    const requestedTags = query.tags ?? [];

    if (requestedTags.length === 0) {
      return cards;
    }

    return cards.filter((card) => requestedTags.some((tag) => card.hasTag(tag)));
  }
}

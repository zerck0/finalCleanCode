import type { Card } from '../../domain/card/Card.js';
import type { UserId } from '../../domain/user/UserId.js';
import { CardNotFoundError } from '../errors.js';
import type { CardRepository } from '../ports/CardRepository.js';

/**
 * Récupère une fiche appartenant à l'utilisateur.
 * Une fiche d'un autre utilisateur est traitée comme introuvable.
 */
export async function findOwnedCard(cardRepository: CardRepository, cardId: string, ownerId: UserId): Promise<Card> {
  const card = await cardRepository.findById(cardId);

  if (card === null || card.ownerId !== ownerId) {
    throw new CardNotFoundError(cardId);
  }

  return card;
}

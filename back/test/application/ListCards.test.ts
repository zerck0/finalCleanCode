import { describe, expect, it } from 'vitest';
import { ListCards } from '../../src/application/usecases/ListCards.js';
import { InMemoryCardRepository } from '../../src/infrastructure/persistence/InMemoryCardRepository.js';
import { aComplexityCard, OWNER_ID } from '../helpers/cardFactory.js';

function listCardsWith(...cards: ReturnType<typeof aComplexityCard>[]) {
  return new ListCards(new InMemoryCardRepository(cards));
}

describe('ListCards', () => {
  const backCard = aComplexityCard({ id: 'back', tags: ['back', 'domain'] });
  const frontCard = aComplexityCard({ id: 'front', tags: ['front'] });
  const otherUserCard = aComplexityCard({ id: 'other', ownerId: 'user-2', tags: ['back'] });

  it("renvoie toutes les fiches de l'utilisateur sans filtre", async () => {
    const cards = await listCardsWith(backCard, frontCard, otherUserCard).execute({ ownerId: OWNER_ID });

    expect(cards.map((card) => card.id)).toEqual(['back', 'front']);
  });

  it("renvoie les fiches ayant au moins l'un des tags demandés", async () => {
    const listCards = listCardsWith(backCard, frontCard, otherUserCard);

    const cards = await listCards.execute({ ownerId: OWNER_ID, tags: ['domain', 'front'] });

    expect(cards.map((card) => card.id)).toEqual(['back', 'front']);
  });

  it('ne renvoie rien si aucun tag ne correspond', async () => {
    const cards = await listCardsWith(backCard).execute({ ownerId: OWNER_ID, tags: ['mobile'] });

    expect(cards).toEqual([]);
  });
});

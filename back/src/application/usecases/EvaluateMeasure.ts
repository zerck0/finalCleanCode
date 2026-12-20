import type { Evaluation } from '../../domain/card/Evaluation.js';
import { MeasuredValue } from '../../domain/card/MeasuredValue.js';
import type { UserId } from '../../domain/user/UserId.js';
import type { CardRepository } from '../ports/CardRepository.js';
import { findOwnedCard } from './findOwnedCard.js';

export interface EvaluateMeasureQuery {
  ownerId: UserId;
  cardId: string;
  measuredValue: number;
}

/** POST /cards/{cardId}/evaluation : compare une mesure au seuil, sans modifier la fiche. */
export class EvaluateMeasure {
  constructor(private readonly cardRepository: CardRepository) {}

  async execute(query: EvaluateMeasureQuery): Promise<Evaluation> {
    const card = await findOwnedCard(this.cardRepository, query.cardId, query.ownerId);
    return card.evaluate(MeasuredValue.of(query.measuredValue));
  }
}

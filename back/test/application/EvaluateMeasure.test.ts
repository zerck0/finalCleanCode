import { describe, expect, it } from 'vitest';
import { CardNotFoundError } from '../../src/application/errors.js';
import { EvaluateMeasure } from '../../src/application/usecases/EvaluateMeasure.js';
import { InvalidMeasuredValueError } from '../../src/domain/card/MeasuredValue.js';
import { InMemoryCardRepository } from '../../src/infrastructure/persistence/InMemoryCardRepository.js';
import { aComplexityCard, OWNER_ID } from '../helpers/cardFactory.js';

describe('EvaluateMeasure', () => {
  it('compare la mesure au seuil sans changer le niveau', async () => {
    const card = aComplexityCard({ id: 'card-1', levelCode: 'LEVEL_3' });
    const evaluateMeasure = new EvaluateMeasure(new InMemoryCardRepository([card]));

    const evaluation = await evaluateMeasure.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 12 });

    expect(evaluation).toEqual({
      measuredValue: 12,
      threshold: 10,
      comparison: 'AT_MOST',
      deviationRate: 0.2,
      conformity: 'MINOR_DEVIATION',
    });
    expect(card.level.code).toBe('LEVEL_3');
  });

  it('signale une fiche introuvable', async () => {
    const evaluateMeasure = new EvaluateMeasure(new InMemoryCardRepository());

    const evaluation = evaluateMeasure.execute({ ownerId: OWNER_ID, cardId: 'missing', measuredValue: 12 });

    await expect(evaluation).rejects.toThrow(CardNotFoundError);
  });

  it("traite la fiche d'un autre utilisateur comme introuvable", async () => {
    const otherUserCard = aComplexityCard({ id: 'card-1', ownerId: 'user-2' });
    const evaluateMeasure = new EvaluateMeasure(new InMemoryCardRepository([otherUserCard]));

    const evaluation = evaluateMeasure.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: 12 });

    await expect(evaluation).rejects.toThrow(CardNotFoundError);
  });

  it('refuse une mesure négative', async () => {
    const evaluateMeasure = new EvaluateMeasure(new InMemoryCardRepository([aComplexityCard({ id: 'card-1' })]));

    const evaluation = evaluateMeasure.execute({ ownerId: OWNER_ID, cardId: 'card-1', measuredValue: -1 });

    await expect(evaluation).rejects.toThrow(InvalidMeasuredValueError);
  });
});

import { describe, expect, it } from 'vitest';
import { CreateCard } from '../../src/application/usecases/CreateCard.js';
import { InvalidThresholdError } from '../../src/domain/card/Threshold.js';
import { UnknownMetricError } from '../../src/domain/metric/MetricCatalog.js';
import { InMemoryCardRepository } from '../../src/infrastructure/persistence/InMemoryCardRepository.js';
import { OWNER_ID } from '../helpers/cardFactory.js';

describe('CreateCard', () => {
  it('crée une fiche au niveau 1 et la sauvegarde', async () => {
    const cardRepository = new InMemoryCardRepository();
    const createCard = new CreateCard(cardRepository);

    const card = await createCard.execute({
      ownerId: OWNER_ID,
      module: 'src/order/OrderService.ts',
      metricCode: 'TEST_COVERAGE',
      threshold: 80,
      tags: ['back'],
    });

    expect(card.level.code).toBe('LEVEL_1');
    expect(card.metric.code).toBe('TEST_COVERAGE');
    expect(card.threshold.value).toBe(80);
    expect(card.module).toBe('src/order/OrderService.ts');
    expect(await cardRepository.findById(card.id)).toBe(card);
  });

  it('refuse une métrique inconnue', async () => {
    const createCard = new CreateCard(new InMemoryCardRepository());

    const creation = createCard.execute({ ownerId: OWNER_ID, module: 'src/a.ts', metricCode: 'UNKNOWN', threshold: 10 });

    await expect(creation).rejects.toThrow(UnknownMetricError);
  });

  it('refuse un seuil nul', async () => {
    const createCard = new CreateCard(new InMemoryCardRepository());

    const creation = createCard.execute({ ownerId: OWNER_ID, module: 'src/a.ts', metricCode: 'TEST_COVERAGE', threshold: 0 });

    await expect(creation).rejects.toThrow(InvalidThresholdError);
  });
});

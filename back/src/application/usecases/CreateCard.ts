import { Card } from '../../domain/card/Card.js';
import { Threshold } from '../../domain/card/Threshold.js';
import { findMetricByCode } from '../../domain/metric/MetricCatalog.js';
import type { UserId } from '../../domain/user/UserId.js';
import type { CardRepository } from '../ports/CardRepository.js';

export interface CreateCardCommand {
  ownerId: UserId;
  module: string;
  metricCode: string;
  threshold: number;
  tags?: string[];
}

/** POST /cards : crée une fiche, placée au niveau 1. */
export class CreateCard {
  constructor(private readonly cardRepository: CardRepository) {}

  async execute(command: CreateCardCommand): Promise<Card> {
    // Les objets du domaine valident eux-mêmes les données (métrique connue, seuil > 0, module non vide)
    const card = Card.create({
      id: this.cardRepository.nextId(),
      ownerId: command.ownerId,
      module: command.module,
      metric: findMetricByCode(command.metricCode),
      threshold: Threshold.of(command.threshold),
      tags: command.tags,
    });

    await this.cardRepository.save(card);
    return card;
  }
}

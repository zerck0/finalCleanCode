import type { ReviewOutcome } from '../../domain/card/Card.js';
import { MeasuredValue } from '../../domain/card/MeasuredValue.js';
import type { ReviewSession } from '../../domain/session/ReviewSession.js';
import type { UserId } from '../../domain/user/UserId.js';
import { NoReviewSessionStartedError } from '../errors.js';
import type { CardRepository } from '../ports/CardRepository.js';
import type { ReviewSessionRepository } from '../ports/ReviewSessionRepository.js';
import { findOwnedCard } from './findOwnedCard.js';

export interface ReviewCardCommand {
  ownerId: UserId;
  cardId: string;
  measuredValue: number;
  /** Dérogation : la fiche est considérée conforme quelle que soit la mesure. */
  forceConformity?: boolean;
}

/** PATCH /cards/{cardId}/review : enregistre la revue d'une fiche et met à jour son niveau. */
export class ReviewCard {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly sessionRepository: ReviewSessionRepository,
  ) {}

  async execute(command: ReviewCardCommand): Promise<ReviewOutcome> {
    // Étape 1 : on vérifie les données avant de modifier quoi que ce soit
    const card = await findOwnedCard(this.cardRepository, command.cardId, command.ownerId);
    const measuredValue = MeasuredValue.of(command.measuredValue);
    const session = await this.findCurrentSession(command.ownerId);

    // Étape 2 : la fiche doit être proposée dans la session (et pas encore revue)
    session.recordReview(card.id);

    // Étape 3 : on applique la revue sur la fiche
    const outcome = card.review(measuredValue, session.date, command.forceConformity ?? false);

    await this.cardRepository.save(card);
    await this.sessionRepository.save(session);
    return outcome;
  }

  /** La session en cours est la plus récente de l'utilisateur. */
  private async findCurrentSession(ownerId: UserId): Promise<ReviewSession> {
    const session = await this.sessionRepository.findLatestByOwner(ownerId);

    if (session === null) {
      throw new NoReviewSessionStartedError();
    }

    return session;
  }
}

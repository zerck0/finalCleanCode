import type { Card } from '../../domain/card/Card.js';
import type { ReviewSchedulingPolicy } from '../../domain/session/ReviewSchedulingPolicy.js';
import { ReviewSession } from '../../domain/session/ReviewSession.js';
import { selectCardsToReview } from '../../domain/session/selectCardsToReview.js';
import { assertValidIsoDate, type IsoDate } from '../../domain/shared/IsoDate.js';
import type { UserId } from '../../domain/user/UserId.js';
import { ReviewSessionAlreadyStartedError } from '../errors.js';
import type { CardRepository } from '../ports/CardRepository.js';
import type { Clock } from '../ports/Clock.js';
import type { ReviewSessionRepository } from '../ports/ReviewSessionRepository.js';

export interface StartReviewSessionCommand {
  ownerId: UserId;
  /** Date de la session. Par défaut, la date du jour. */
  date?: string;
}

export interface StartedReviewSession {
  date: IsoDate;
  cards: Card[];
}

/** POST /review-sessions : démarre la session du jour et renvoie les fiches à revoir. */
export class StartReviewSession {
  constructor(
    private readonly cardRepository: CardRepository,
    private readonly sessionRepository: ReviewSessionRepository,
    private readonly clock: Clock,
    private readonly schedulingPolicy: ReviewSchedulingPolicy,
  ) {}

  async execute(command: StartReviewSessionCommand): Promise<StartedReviewSession> {
    const sessionDate = assertValidIsoDate(command.date ?? this.clock.today());

    // Étape 1 : une seule session par jour
    await this.ensureNoSessionOn(command.ownerId, sessionDate);

    // Étape 2 : on choisit les fiches à revoir
    const cardsToReview = await this.selectCards(command.ownerId, sessionDate);

    // Étape 3 : on enregistre la session
    const cardIds = cardsToReview.map((card) => card.id);
    const session = ReviewSession.start(command.ownerId, sessionDate, cardIds);
    await this.sessionRepository.save(session);

    return { date: sessionDate, cards: cardsToReview };
  }

  private async ensureNoSessionOn(ownerId: UserId, date: IsoDate): Promise<void> {
    const existingSession = await this.sessionRepository.findByOwnerAndDate(ownerId, date);

    if (existingSession !== null) {
      throw new ReviewSessionAlreadyStartedError(date);
    }
  }

  private async selectCards(ownerId: UserId, sessionDate: IsoDate): Promise<Card[]> {
    const cards = await this.cardRepository.findAllByOwner(ownerId);
    const previousSession = await this.sessionRepository.findLatestByOwner(ownerId);
    const firstSession = await this.sessionRepository.findFirstByOwner(ownerId);

    // Sans session précédente, la session d'aujourd'hui devient le « jour 1 »
    const firstSessionDate = firstSession?.date ?? sessionDate;

    return selectCardsToReview({
      cards,
      sessionDate,
      firstSessionDate,
      previousSession,
      policy: this.schedulingPolicy,
    });
  }
}

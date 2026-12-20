import type { ReviewSessionRepository } from '../../application/ports/ReviewSessionRepository.js';
import type { ReviewSession } from '../../domain/session/ReviewSession.js';
import type { IsoDate } from '../../domain/shared/IsoDate.js';
import type { UserId } from '../../domain/user/UserId.js';

/** Stockage des sessions de revue en mémoire : simule une base de données. */
export class InMemoryReviewSessionRepository implements ReviewSessionRepository {
  private sessions: ReviewSession[] = [];

  async findByOwnerAndDate(ownerId: UserId, date: IsoDate): Promise<ReviewSession | null> {
    return this.sessionsOf(ownerId).find((session) => session.date === date) ?? null;
  }

  async findFirstByOwner(ownerId: UserId): Promise<ReviewSession | null> {
    return this.sessionsOf(ownerId).at(0) ?? null;
  }

  async findLatestByOwner(ownerId: UserId): Promise<ReviewSession | null> {
    return this.sessionsOf(ownerId).at(-1) ?? null;
  }

  /** Ajoute la session, ou la remplace si elle existe déjà pour ce jour. */
  async save(session: ReviewSession): Promise<void> {
    const otherSessions = this.sessions.filter(
      (existing) => !(existing.ownerId === session.ownerId && existing.date === session.date),
    );
    this.sessions = [...otherSessions, session];
  }

  /** Sessions de l'utilisateur, triées de la plus ancienne à la plus récente. */
  private sessionsOf(ownerId: UserId): ReviewSession[] {
    return this.sessions
      .filter((session) => session.ownerId === ownerId)
      .sort((first, second) => first.date.localeCompare(second.date));
  }
}

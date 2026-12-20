import type { ReviewSession } from '../../domain/session/ReviewSession.js';
import type { IsoDate } from '../../domain/shared/IsoDate.js';
import type { UserId } from '../../domain/user/UserId.js';

/** Accès au stockage des sessions de revue. */
export interface ReviewSessionRepository {
  findByOwnerAndDate(ownerId: UserId, date: IsoDate): Promise<ReviewSession | null>;
  /** Première session de l'utilisateur : elle définit le « jour 1 » du calendrier. */
  findFirstByOwner(ownerId: UserId): Promise<ReviewSession | null>;
  /** Session la plus récente de l'utilisateur. */
  findLatestByOwner(ownerId: UserId): Promise<ReviewSession | null>;
  save(session: ReviewSession): Promise<void>;
}

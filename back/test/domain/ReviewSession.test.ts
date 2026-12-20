import { describe, expect, it } from 'vitest';
import {
  CardAlreadyReviewedError,
  CardNotInSessionError,
  ReviewSession,
} from '../../src/domain/session/ReviewSession.js';

function aSessionProposing(cardIds: string[]): ReviewSession {
  return ReviewSession.start('user-1', '2026-12-21', cardIds);
}

describe('ReviewSession', () => {
  it('démarre avec les fiches proposées, aucune encore revue', () => {
    const session = aSessionProposing(['card-1', 'card-2']);

    expect(session.proposedCardIds).toEqual(['card-1', 'card-2']);
    expect(session.reviewedCardIds).toEqual([]);
    expect(session.unreviewedCardIds()).toEqual(['card-1', 'card-2']);
  });

  it('retient les fiches revues', () => {
    const session = aSessionProposing(['card-1', 'card-2']);

    session.recordReview('card-1');

    expect(session.unreviewedCardIds()).toEqual(['card-2']);
  });

  it('refuse une fiche non proposée dans la session', () => {
    const session = aSessionProposing(['card-1']);

    expect(() => session.recordReview('card-9')).toThrow(CardNotInSessionError);
  });

  it('refuse de revoir deux fois la même fiche', () => {
    const session = aSessionProposing(['card-1']);
    session.recordReview('card-1');

    expect(() => session.recordReview('card-1')).toThrow(CardAlreadyReviewedError);
  });

  it('une session rechargée garde son état', () => {
    const session = ReviewSession.restore({
      ownerId: 'user-1',
      date: '2026-12-21',
      proposedCardIds: ['card-1'],
      reviewedCardIds: ['card-1'],
    });

    expect(session.ownerId).toBe('user-1');
    expect(session.date).toBe('2026-12-21');
    expect(session.unreviewedCardIds()).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { ReviewSessionAlreadyStartedError } from '../../src/application/errors.js';
import { StartReviewSession } from '../../src/application/usecases/StartReviewSession.js';
import type { Card } from '../../src/domain/card/Card.js';
import { CalendarSchedulingPolicy } from '../../src/domain/session/CalendarSchedulingPolicy.js';
import { InvalidDateError } from '../../src/domain/shared/IsoDate.js';
import { InMemoryCardRepository } from '../../src/infrastructure/persistence/InMemoryCardRepository.js';
import { InMemoryReviewSessionRepository } from '../../src/infrastructure/persistence/InMemoryReviewSessionRepository.js';
import { aComplexityCard, OWNER_ID } from '../helpers/cardFactory.js';
import { FixedClock } from '../helpers/FixedClock.js';

function setUp(cards: Card[], today = '2026-12-01') {
  const sessionRepository = new InMemoryReviewSessionRepository();
  const clock = new FixedClock(today);
  const startReviewSession = new StartReviewSession(
    new InMemoryCardRepository(cards),
    sessionRepository,
    clock,
    new CalendarSchedulingPolicy(),
  );
  return { startReviewSession, sessionRepository, clock };
}

describe('StartReviewSession', () => {
  it('utilise la date du jour et propose les fiches à revoir', async () => {
    const { startReviewSession } = setUp([
      aComplexityCard({ id: 'level-1', levelCode: 'LEVEL_1' }),
      aComplexityCard({ id: 'level-2', levelCode: 'LEVEL_2' }),
    ]);

    const session = await startReviewSession.execute({ ownerId: OWNER_ID });

    expect(session.date).toBe('2026-12-01');
    expect(session.cards.map((card) => card.id)).toEqual(['level-1']);
  });

  it('utilise la date demandée si elle est fournie', async () => {
    const { startReviewSession } = setUp([]);

    const session = await startReviewSession.execute({ ownerId: OWNER_ID, date: '2026-12-25' });

    expect(session.date).toBe('2026-12-25');
  });

  it('refuse une date invalide', async () => {
    const { startReviewSession } = setUp([]);

    await expect(startReviewSession.execute({ ownerId: OWNER_ID, date: 'demain' })).rejects.toThrow(InvalidDateError);
  });

  it("n'autorise qu'une session par jour", async () => {
    const { startReviewSession } = setUp([]);
    await startReviewSession.execute({ ownerId: OWNER_ID });

    await expect(startReviewSession.execute({ ownerId: OWNER_ID })).rejects.toThrow(ReviewSessionAlreadyStartedError);
  });

  it('compte les jours à partir de la première session', async () => {
    const { startReviewSession, clock } = setUp([aComplexityCard({ id: 'level-2', levelCode: 'LEVEL_2' })]);

    await startReviewSession.execute({ ownerId: OWNER_ID }); // jour 1 : le niveau 2 n'est pas revu
    clock.moveTo('2026-12-02');
    const secondDay = await startReviewSession.execute({ ownerId: OWNER_ID }); // jour 2 : il est revu

    expect(secondDay.cards.map((card) => card.id)).toEqual(['level-2']);
  });

  it('enregistre la session avec les fiches proposées', async () => {
    const { startReviewSession, sessionRepository } = setUp([aComplexityCard({ id: 'level-1' })]);

    await startReviewSession.execute({ ownerId: OWNER_ID });

    const savedSession = await sessionRepository.findByOwnerAndDate(OWNER_ID, '2026-12-01');
    expect(savedSession?.proposedCardIds).toEqual(['level-1']);
  });
});

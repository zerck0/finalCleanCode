import { describe, expect, it } from 'vitest';
import { CalendarSchedulingPolicy } from '../../src/domain/session/CalendarSchedulingPolicy.js';
import { ReviewSession } from '../../src/domain/session/ReviewSession.js';
import { selectCardsToReview } from '../../src/domain/session/selectCardsToReview.js';
import { aComplexityCard } from '../helpers/cardFactory.js';

const policy = new CalendarSchedulingPolicy();

describe('selectCardsToReview', () => {
  it('propose les fiches dont le délai est écoulé, pas les autres', () => {
    const levelOneCard = aComplexityCard({ id: 'level-1', levelCode: 'LEVEL_1' });
    const levelTwoCard = aComplexityCard({ id: 'level-2', levelCode: 'LEVEL_2' });

    // Jour 1 : seul le niveau 1 est à revoir
    const selectedCards = selectCardsToReview({
      cards: [levelOneCard, levelTwoCard],
      sessionDate: '2026-12-01',
      firstSessionDate: '2026-12-01',
      previousSession: null,
      policy,
    });

    expect(selectedCards.map((card) => card.id)).toEqual(['level-1']);
  });

  it('repropose les fiches non évaluées lors de la session précédente', () => {
    const forgottenCard = aComplexityCard({ id: 'forgotten', levelCode: 'LEVEL_2' });
    const previousSession = ReviewSession.start('user-1', '2026-12-02', ['forgotten']);

    // Jour 3 : le niveau 2 n'est normalement pas revu, mais la fiche a été oubliée hier
    const selectedCards = selectCardsToReview({
      cards: [forgottenCard],
      sessionDate: '2026-12-03',
      firstSessionDate: '2026-12-01',
      previousSession,
      policy,
    });

    expect(selectedCards.map((card) => card.id)).toEqual(['forgotten']);
  });

  it('ne propose jamais une fiche stabilisée', () => {
    const stabilizedCard = aComplexityCard({ id: 'done', levelCode: 'STABILIZED' });
    const previousSession = ReviewSession.start('user-1', '2026-12-02', ['done']);

    const selectedCards = selectCardsToReview({
      cards: [stabilizedCard],
      sessionDate: '2026-12-03',
      firstSessionDate: '2026-12-01',
      previousSession,
      policy,
    });

    expect(selectedCards).toEqual([]);
  });
});

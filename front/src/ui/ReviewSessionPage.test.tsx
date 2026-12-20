import { fireEvent, render, screen } from '@testing-library/react';
import { ApiError } from '../application/ReviewApi';
import { ReviewSessionPage } from './ReviewSessionPage';
import { SAMPLE_CARDS, SAMPLE_METRICS, createFakeApi } from './testHelpers';

describe('ReviewSessionPage', () => {
  it('démarre une session et affiche un message clair en cas de conflit 409', async () => {
    const api = createFakeApi({
      startReviewSession: vi
        .fn()
        .mockRejectedValue(new ApiError(409, 'Une session a déjà été démarrée aujourd’hui.')),
    });

    render(
      <ReviewSessionPage
        api={api}
        metrics={SAMPLE_METRICS}
        session={null}
        outcomes={{}}
        onSessionStarted={vi.fn()}
        onCardReviewed={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Date (optionnelle)'), {
      target: { value: '2026-12-20' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lancer la session' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Une session a déjà été démarrée aujourd’hui.',
    );
    expect(api.startReviewSession).toHaveBeenCalledWith('2026-12-20');
  });

  it('évalue une mesure, propose la dérogation et valide la revue', async () => {
    const api = createFakeApi();
    const onCardReviewed = vi.fn();

    render(
      <ReviewSessionPage
        api={api}
        metrics={SAMPLE_METRICS}
        session={{ date: '2026-12-20', cards: [SAMPLE_CARDS[0]] }}
        outcomes={{}}
        onSessionStarted={vi.fn()}
        onCardReviewed={onCardReviewed}
      />,
    );

    fireEvent.change(screen.getByLabelText('Mesure (%)'), { target: { value: '70' } });
    fireEvent.click(screen.getByRole('button', { name: 'Évaluer' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Écart mineur');
    expect(screen.getByText('12.5 %')).toBeInTheDocument();

    const waiverCheckbox = screen.getByLabelText('Forcer la conformité (dérogation)');
    fireEvent.click(waiverCheckbox);
    fireEvent.click(screen.getByRole('button', { name: 'Valider la revue' }));

    await screen.findByText('src/domain/card/Card.ts');
    expect(api.reviewCard).toHaveBeenCalledWith('card-1', {
      measuredValue: 70,
      forceConformity: true,
    });
    expect(onCardReviewed).toHaveBeenCalledTimes(1);
  });

  it('affiche le résumé après revue avec le nouveau niveau et la dérogation', () => {
    const api = createFakeApi();
    const card = SAMPLE_CARDS[0];

    render(
      <ReviewSessionPage
        api={api}
        metrics={SAMPLE_METRICS}
        session={{ date: '2026-12-20', cards: [card] }}
        outcomes={{
          [card.id]: {
            card: { ...card, level: 'LEVEL_2', lastReviewDate: '2026-12-20' },
            evaluation: {
              measuredValue: 70,
              threshold: 80,
              comparison: 'AT_LEAST',
              deviationRate: 0.125,
              conformity: 'MINOR_DEVIATION',
            },
            previousLevel: 'LEVEL_1',
            waived: true,
          },
        }}
        onSessionStarted={vi.fn()}
        onCardReviewed={vi.fn()}
      />,
    );

    expect(screen.getByText('Revue enregistrée')).toBeInTheDocument();
    expect(screen.getByText('Dérogation appliquée')).toBeInTheDocument();
    expect(screen.getByText('1 / 1 fiches revues')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Niveau 1 → Niveau 2');
  });
});

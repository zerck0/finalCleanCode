import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiError } from '../application/ReviewApi';
import { CardsPage } from './CardsPage';
import { SAMPLE_CARDS, SAMPLE_METRICS, createFakeApi } from './testHelpers';

describe('CardsPage', () => {
  it('liste les fiches et filtre par tag', async () => {
    const getCards = vi
      .fn()
      .mockResolvedValueOnce(SAMPLE_CARDS)
      .mockResolvedValueOnce([SAMPLE_CARDS[0]])
      .mockResolvedValueOnce(SAMPLE_CARDS);
    const api = createFakeApi({ getCards });

    render(<CardsPage api={api} metrics={SAMPLE_METRICS} cardsVersion={0} />);

    expect(await screen.findByText('src/domain/card/Card.ts')).toBeInTheDocument();
    expect(screen.getByText('src/ui/App.tsx')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'back' }));

    await waitFor(() => {
      expect(getCards).toHaveBeenLastCalledWith(['back']);
    });
    expect(await screen.findByText('src/domain/card/Card.ts')).toBeInTheDocument();
    expect(screen.queryByText('src/ui/App.tsx')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le filtre' }));
    await waitFor(() => {
      expect(getCards).toHaveBeenLastCalledWith(undefined);
    });
  });

  it('crée une nouvelle fiche et valide les champs obligatoires', async () => {
    const api = createFakeApi();
    render(<CardsPage api={api} metrics={SAMPLE_METRICS} cardsVersion={0} />);

    await screen.findByText('src/domain/card/Card.ts');

    fireEvent.click(screen.getByRole('button', { name: 'Créer la fiche' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Le nom du module est requis.');

    fireEvent.change(screen.getByLabelText('Module'), {
      target: { value: 'src/order/OrderService.ts' },
    });
    fireEvent.change(screen.getByLabelText('Seuil'), {
      target: { value: '85' },
    });
    fireEvent.change(screen.getByLabelText('Tags (séparés par des virgules)'), {
      target: { value: 'back, order' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Créer la fiche' }));

    expect(await screen.findByRole('status')).toHaveTextContent('src/order/OrderService.ts');
    expect(api.createCard).toHaveBeenCalledWith({
      module: 'src/order/OrderService.ts',
      metric: 'TEST_COVERAGE',
      threshold: 85,
      tags: ['back', 'order'],
    });
    expect(screen.getByText('src/order/OrderService.ts')).toBeInTheDocument();
  });

  it('affiche les erreurs API lors de la création', async () => {
    const api = createFakeApi({
      createCard: vi.fn().mockRejectedValue(new ApiError(400, 'Seuil invalide.')),
    });

    render(<CardsPage api={api} metrics={SAMPLE_METRICS} cardsVersion={0} />);
    await screen.findByText('src/domain/card/Card.ts');

    fireEvent.change(screen.getByLabelText('Module'), { target: { value: 'src/x.ts' } });
    fireEvent.change(screen.getByLabelText('Seuil'), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: 'Créer la fiche' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Seuil invalide.');
  });
});

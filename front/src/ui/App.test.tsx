import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';
import { createFakeApi } from './testHelpers';

describe('App', () => {
  it('affiche le titre de l\'application et permet de naviguer entre les onglets', async () => {
    const api = createFakeApi();
    render(<App api={api} />);

    expect(screen.getByRole('heading', { name: 'Revue de code espacée' })).toBeInTheDocument();
    expect(await screen.findByText('src/domain/card/Card.ts')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Session du jour' }));
    expect(
      screen.getByRole('heading', { name: 'Démarrer une session de revue' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Lancer la session' }));
    expect(await screen.findByRole('heading', { name: 'Session du 2026-12-20' })).toBeInTheDocument();
  });
});

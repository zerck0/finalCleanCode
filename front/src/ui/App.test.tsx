import { render, screen } from '@testing-library/react';
import { App } from './App';

describe('App', () => {
  it('affiche le titre de l\'application', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Revue de code espacée' })).toBeInTheDocument();
  });
});

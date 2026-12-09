import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Favorite } from '../../data/favoritesRepo';
import { OATS_60G, quickItem } from '../../test/fixtures';
import { FavoritePicker } from './FavoritePicker';

const mocks = vi.hoisted(() => ({
  favorites: {} as { data?: unknown[]; isError?: boolean; refetch?: () => void },
}));
vi.mock('../../data/queries', () => ({ useFavorites: () => mocks.favorites }));

const USUAL: Favorite = {
  id: 'fav1',
  name: 'Petit-déj habituel',
  defaultSlot: 'breakfast',
  items: [OATS_60G, quickItem('Café au lait', 180)],
};

beforeEach(() => {
  mocks.favorites = { data: [USUAL], isError: false, refetch: vi.fn() };
});

describe('FavoritePicker', () => {
  it('liste les favoris avec leur contenu et ajoute celui choisi', async () => {
    const onPick = vi.fn();
    render(<FavoritePicker onPick={onPick} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Ajouter Petit-déj habituel, 2 lignes, 400 kcal' }),
    );
    expect(onPick).toHaveBeenCalledWith(USUAL);
  });
  it('explique comment créer un favori quand il n’y en a pas', () => {
    mocks.favorites = { data: [], isError: false };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByText(/Aucun favori pour l’instant/)).toBeInTheDocument();
  });
  it('annonce le chargement, puis propose de réessayer en cas d’échec', async () => {
    mocks.favorites = { data: undefined, isError: false };
    const { unmount } = render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des favoris');
    unmount();
    const refetch = vi.fn();
    mocks.favorites = { data: undefined, isError: true, refetch };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes favoris.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalled();
  });
});

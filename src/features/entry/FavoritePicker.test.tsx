import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Favorite } from '../../data/favoritesRepo';
import { DataError } from '../../data/errors';
import { OATS_60G, quickItem } from '../../test/fixtures';
import { FavoritePicker } from './FavoritePicker';

const mocks = vi.hoisted(() => ({
  favorites: {} as {
    data?: { favorites: unknown[]; unreadable: unknown[] };
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
  },
}));
vi.mock('../../data/queries', () => ({ useFavorites: () => mocks.favorites }));

const USUAL: Favorite = {
  id: 'fav1',
  name: 'Petit-déj habituel',
  defaultSlot: 'breakfast',
  items: [OATS_60G, quickItem('Café au lait', 180)],
};

beforeEach(() => {
  mocks.favorites = {
    data: { favorites: [USUAL], unreadable: [] },
    isError: false,
    refetch: vi.fn(),
  };
});

describe('FavoritePicker', () => {
  it('liste les favoris avec leur contenu et ajoute celui choisi', async () => {
    const onPick = vi.fn();
    render(<FavoritePicker onPick={onPick} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Ajouter Petit-déj habituel, 2 lignes, 400\u00a0kcal' }),
    );
    expect(onPick).toHaveBeenCalledWith(USUAL);
  });
  it('explique comment créer un favori quand il n’y en a pas', () => {
    mocks.favorites = { data: { favorites: [], unreadable: [] }, isError: false };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByText(/Aucun favori pour l’instant/)).toBeInTheDocument();
  });
  it('renvoie vers Mes favoris quand seuls des favoris illisibles existent', () => {
    mocks.favorites = {
      data: { favorites: [], unreadable: [{ id: 'bad', name: 'Abîmé' }] },
      isError: false,
    };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(
      screen.getByText('Certains favoris sont abîmés : supprime-les dans Réglages, Mes favoris.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Coche/)).not.toBeInTheDocument();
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
  it('n’affiche que les favoris lisibles', () => {
    mocks.favorites = {
      data: { favorites: [USUAL], unreadable: [{ id: 'bad', name: 'Cassé' }] },
      isError: false,
    };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.queryByText('Cassé')).not.toBeInTheDocument();
    expect(screen.getByText('Petit-déj habituel')).toBeInTheDocument();
  });
  it('affiche le message de l’erreur de chargement', () => {
    mocks.favorites = {
      data: undefined,
      isError: true,
      error: new DataError('Connexion perdue, réessaie.'),
      refetch: vi.fn(),
    };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Connexion perdue, réessaie.');
  });
});

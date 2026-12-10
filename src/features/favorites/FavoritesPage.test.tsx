import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Favorite, FavoriteList } from '../../data/favoritesRepo';
import { OATS_60G, quickItem } from '../../test/fixtures';
import { ToastProvider } from '../../ui/Toast';
import { FavoritesPage } from './FavoritesPage';

const BREAKFAST: Favorite = {
  id: 'fav-1',
  name: 'Petit-déj habituel',
  defaultSlot: 'breakfast',
  items: [OATS_60G, quickItem('Café', 320)],
};
const ANYTIME: Favorite = {
  id: 'fav-2',
  name: 'Pomme',
  defaultSlot: null,
  items: [quickItem('Pomme', 80)],
};

const mocks = vi.hoisted(() => ({
  query: {} as {
    data?: FavoriteList;
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
  },
  rename: vi.fn(),
  remove: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useFavorites: () => mocks.query,
  useRenameFavorite: () => ({ mutateAsync: mocks.rename }),
  useDeleteFavorite: () => ({ mutateAsync: mocks.remove }),
}));

function renderPage() {
  render(
    <ToastProvider>
      <MemoryRouter>
        <FavoritesPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

beforeEach(() => {
  mocks.query = {
    data: { favorites: [BREAKFAST, ANYTIME], unreadable: [] },
    isError: false,
    refetch: vi.fn(),
  };
  mocks.rename.mockReset().mockResolvedValue(undefined);
  mocks.remove.mockReset().mockResolvedValue(undefined);
});

describe('FavoritesPage', () => {
  it('liste les favoris avec leur détail', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Mes favoris' })).toBeInTheDocument();
    expect(screen.getByText(/Enregistrer comme favori/)).toBeInTheDocument();
    expect(screen.getByText('Petit-déj habituel')).toBeInTheDocument();
    expect(screen.getByText(/^Petit-déjeuner · 2 lignes · 540 kcal$/)).toBeInTheDocument();
    expect(screen.getByText(/^Tout moment · 1 ligne · 80 kcal$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Renommer Pomme' })).toBeInTheDocument();
    expect(screen.queryByText('Favoris illisibles')).not.toBeInTheDocument();
  });

  it('renomme un favori', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Renommer Pomme' }));
    const dialog = screen.getByRole('dialog', { name: 'Renommer le favori' });
    const field = within(dialog).getByLabelText('Nom');
    expect(field).toHaveValue('Pomme');
    await userEvent.clear(field);
    await userEvent.type(field, '  Fruit du matin ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.rename).toHaveBeenCalledWith({ id: 'fav-2', name: 'Fruit du matin' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('Favori renommé.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Renommer Pomme' })).toHaveFocus();
  });

  it('ferme sans appel réseau si le nom est inchangé', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Renommer Pomme' }));
    const dialog = screen.getByRole('dialog', { name: 'Renommer le favori' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.rename).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('décrit les boutons par le détail de la ligne', () => {
    renderPage();
    for (const verb of ['Renommer', 'Supprimer']) {
      expect(screen.getByRole('button', { name: `${verb} Pomme` })).toHaveAccessibleDescription(
        'Tout moment · 1 ligne · 80\u00a0kcal',
      );
    }
  });

  it('refuse un nom vide sans rien envoyer', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Renommer Pomme' }));
    const dialog = screen.getByRole('dialog', { name: 'Renommer le favori' });
    await userEvent.clear(within(dialog).getByLabelText('Nom'));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(await within(dialog).findByText('Donne un nom à ce favori.')).toBeInTheDocument();
    expect(mocks.rename).not.toHaveBeenCalled();
  });

  it('garde le panneau ouvert et affiche l’erreur si le renommage échoue', async () => {
    mocks.rename.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Renommer Pomme' }));
    const dialog = screen.getByRole('dialog', { name: 'Renommer le favori' });
    await userEvent.type(within(dialog).getByLabelText('Nom'), ' 2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(screen.getByRole('dialog', { name: 'Renommer le favori' })).toBeInTheDocument();
  });

  it('supprime un favori après confirmation, et le focus va sur le compteur', async () => {
    mocks.remove.mockImplementation(async () => {
      mocks.query = { ...mocks.query, data: { favorites: [BREAKFAST], unreadable: [] } };
    });
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer Pomme' }));
    const dialog = screen.getByRole('dialog', { name: 'Supprimer ce favori ?' });
    expect(dialog).toHaveTextContent(
      '« Pomme » sera supprimé. Tes repas déjà saisis ne changent pas.',
    );
    expect(mocks.remove).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    expect(mocks.remove).toHaveBeenCalledWith('fav-2');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Pomme')).not.toBeInTheDocument();
    expect(await screen.findByText('« Pomme » supprimé.')).toBeInTheDocument();
    expect(screen.getByText('1 favori')).toHaveFocus();
  });

  it('ne supprime rien si on annule', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer Pomme' }));
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('affiche l’erreur et garde la confirmation si la suppression échoue', async () => {
    mocks.remove.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer Pomme' }));
    const dialog = screen.getByRole('dialog', { name: 'Supprimer ce favori ?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Une erreur est survenue');
  });

  it('liste les favoris illisibles, supprimables mais pas renommables', async () => {
    mocks.query = {
      data: { favorites: [], unreadable: [{ id: 'bad-1', name: 'Vieux favori' }] },
    };
    renderPage();
    const section = screen.getByRole('region', { name: 'Favoris illisibles' });
    expect(section).toHaveTextContent('Ces favoris sont abîmés');
    expect(screen.queryByRole('button', { name: 'Renommer Vieux favori' })).not.toBeInTheDocument();
    expect(screen.queryByText('Aucun favori pour l’instant.')).not.toBeInTheDocument();
    await userEvent.click(within(section).getByRole('button', { name: 'Supprimer Vieux favori' }));
    await userEvent.click(
      within(screen.getByRole('dialog', { name: 'Supprimer ce favori ?' })).getByRole('button', {
        name: 'Supprimer',
      }),
    );
    expect(mocks.remove).toHaveBeenCalledWith('bad-1');
  });

  it('annonce qu’aucun favori n’est utilisable', () => {
    mocks.query = { data: { favorites: [], unreadable: [{ id: 'bad-1', name: 'Vieux' }] } };
    renderPage();
    expect(screen.getByText('Aucun favori utilisable.')).toBeInTheDocument();
  });

  it('annonce l’état vide', () => {
    mocks.query = { data: { favorites: [], unreadable: [] } };
    renderPage();
    expect(screen.getByText('Aucun favori pour l’instant.')).toBeInTheDocument();
  });

  it('affiche le chargement', () => {
    mocks.query = { isError: false };
    renderPage();
    expect(screen.getByText('Chargement de tes favoris…')).toBeInTheDocument();
  });

  it('propose de réessayer si le chargement échoue', async () => {
    const refetch = vi.fn();
    mocks.query = { isError: true, error: new Error('boom'), refetch };
    renderPage();
    expect(screen.getByText('Impossible de charger tes favoris.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalled();
  });
});

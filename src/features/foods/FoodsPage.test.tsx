import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Food } from '../../domain/foods';
import { FOODS } from '../../test/fixtures';
import { FoodsPage } from './FoodsPage';

const mocks = vi.hoisted(() => ({
  mounts: 0,
  foods: {} as { data?: Food[]; isError?: boolean; error?: unknown; refetch?: () => void },
}));
vi.mock('../../data/queries', () => ({ useFoods: () => mocks.foods }));
vi.mock('./FoodSheet', () => ({
  FoodSheet: (props: {
    open: boolean;
    food: Food | null;
    defaultCategory?: string;
    onClose: () => void;
  }) => {
    useState(() => {
      mocks.mounts += 1;
    });
    return props.open ? (
      <div>
        <p>
          Fiche {props.food?.name ?? 'nouvelle'} ({props.defaultCategory ?? 'aucune'})
        </p>
        <button type="button" onClick={props.onClose}>
          Fermer la fiche
        </button>
        <button
          type="button"
          onClick={() => {
            mocks.foods = { ...mocks.foods, data: FOODS.filter((food) => food.id !== 'f-egg') };
            props.onClose();
          }}
        >
          Retirer et fermer
        </button>
      </div>
    ) : null;
  },
}));

function renderPage() {
  render(
    <MemoryRouter>
      <FoodsPage />
    </MemoryRouter>,
  );
}

function names(): string[] {
  return within(screen.getByRole('list'))
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-label') ?? '');
}

beforeEach(() => {
  mocks.mounts = 0;
  mocks.foods = { data: FOODS, isError: false, refetch: vi.fn() };
});

describe('FoodsPage', () => {
  it('liste les aliments actifs par ordre alphabétique et les compte', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Mes aliments' })).toBeInTheDocument();
    expect(names()).toEqual(['Flocons d’avoine', 'Lait demi-écrémé', 'Œuf entier']);
    expect(screen.getByRole('status')).toHaveTextContent('3 aliments');
  });
  it('détaille les valeurs pour 100 g', () => {
    renderPage();
    expect(
      screen.getByRole('button', { name: 'Flocons d’avoine' }).textContent?.replace(/\s/g, ' '),
    ).toContain('367 kcal · P 13,5 g · L 7 g · G 59 g pour 100 g');
  });
  it('filtre par recherche', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un aliment' }), 'lait');
    expect(names()).toEqual(['Lait demi-écrémé']);
    expect(screen.getByRole('status')).toHaveTextContent('1 aliment');
    expect(screen.getByRole('status')).not.toHaveTextContent('1 aliments');
  });
  it('filtre par catégorie', async () => {
    renderPage();
    await userEvent.selectOptions(screen.getByLabelText('Catégorie'), 'laitiers');
    expect(names()).toEqual(['Lait demi-écrémé']);
  });
  it('affiche les archivés sur demande', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Afficher les aliments archivés' }));
    expect(names()).toContain('Pain de mie, archivé');
    expect(screen.getByText('Archivé')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('4 aliments');
  });
  it('ouvre la fiche d’un aliment', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Œuf entier' }));
    expect(screen.getByText('Fiche Œuf entier (divers)')).toBeInTheDocument();
  });
  it('crée un aliment dans la catégorie filtrée', async () => {
    renderPage();
    await userEvent.selectOptions(screen.getByLabelText('Catégorie'), 'laitiers');
    await userEvent.click(screen.getByRole('button', { name: 'Nouvel aliment' }));
    expect(screen.getByText('Fiche nouvelle (laitiers)')).toBeInTheDocument();
  });
  it('crée un aliment « divers » quand toutes les catégories sont affichées', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Nouvel aliment' }));
    expect(screen.getByText('Fiche nouvelle (divers)')).toBeInTheDocument();
  });
  it('repart d’une fiche neuve à chaque ouverture', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Œuf entier' }));
    await userEvent.click(screen.getByRole('button', { name: 'Fermer la fiche' }));
    await userEvent.click(screen.getByRole('button', { name: 'Œuf entier' }));
    expect(mocks.mounts).toBe(2);
  });
  it('donne le focus au compteur quand l’aliment ouvert quitte la liste', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Œuf entier' }));
    await userEvent.click(screen.getByRole('button', { name: 'Retirer et fermer' }));
    expect(screen.queryByRole('button', { name: 'Œuf entier' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveFocus();
  });
  it('décrit chaque aliment par ses valeurs', () => {
    renderPage();
    expect(screen.getByRole('button', { name: 'Œuf entier' })).toHaveAccessibleDescription(
      /140\u00a0kcal/,
    );
  });
  it('indique que tous les aliments sont archivés', () => {
    mocks.foods = { data: [{ ...FOODS[0], archived: true }], isError: false, refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Tous tes aliments sont archivés.');
  });
  it('indique qu’aucun aliment ne correspond', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un aliment' }), 'zzz');
    expect(screen.getByRole('status')).toHaveTextContent('Aucun aliment ne correspond.');
  });
  it('invite à ajouter un premier aliment', () => {
    mocks.foods = { data: [], isError: false, refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Ajoute ton premier aliment.');
  });
  it('affiche le chargement', () => {
    mocks.foods = { isError: false, refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement de tes aliments…');
  });
  it('propose de réessayer en cas d’erreur', async () => {
    mocks.foods = { isError: true, error: new Error('x'), refetch: vi.fn() };
    renderPage();
    expect(screen.getByText('Impossible de charger tes aliments.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(mocks.foods.refetch).toHaveBeenCalled();
  });
});

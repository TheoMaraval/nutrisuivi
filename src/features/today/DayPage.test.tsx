import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Meal } from '../../domain/meals';
import { GOAL, meal, OATS_60G, quickItem, YESTERDAY } from '../../test/fixtures';
import { DayPage } from './DayPage';

const mocks = vi.hoisted(() => ({
  meals: {} as { data?: Meal[]; isError?: boolean; error?: unknown; refetch?: () => void },
  profile: {} as { data?: unknown },
  goals: [] as unknown[],
  range: vi.fn(),
  entry: { openAdd: vi.fn(), openEdit: vi.fn(), deleteMeal: vi.fn() },
}));
vi.mock('../../data/queries', () => ({
  useMealsBetween: (from: string, to: string) => {
    mocks.range(from, to);
    return mocks.meals;
  },
  useGoals: () => ({ data: mocks.goals }),
  useProfile: () => mocks.profile,
}));
vi.mock('../entry/EntryProvider', () => ({ useEntry: () => mocks.entry }));

const BREAKFAST = meal('m1', 'breakfast', [OATS_60G]);
const PIZZA = meal('m2', 'dinner', [quickItem('Pizza', 900)], { eatenOn: YESTERDAY });

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<DayPage />} />
        <Route path="/jour/:date" element={<DayPage />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.meals = { data: [BREAKFAST, PIZZA], isError: false, refetch: vi.fn() };
  mocks.goals = [GOAL];
  mocks.profile = {
    data: { displayName: 'Théo', tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: [] },
  };
  mocks.range.mockClear();
  Object.values(mocks.entry).forEach((fn) => fn.mockClear());
});
afterEach(() => vi.useRealTimers());

describe('DayPage', () => {
  it('affiche aujourd’hui : salutation, anneaux, repas et semaine', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(screen.getByText('Bonjour Théo')).toBeInTheDocument();
    expect(screen.getByText('Mercredi 9 décembre')).toBeInTheDocument();
    expect(screen.getByText('Semaine du 7 décembre')).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-07', '2026-12-13');
    expect(
      screen.getByRole('img', { name: /^Énergie : 220 sur 1\s650\u00a0kcal/ }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^1\s430$/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Modifier : Flocons d’avoine, 220\u00a0kcal' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pizza/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Mardi 8 décembre, Écart' })).toBeInTheDocument();
  });
  it('affiche hier, avec un retour à aujourd’hui', () => {
    renderAt('/jour/2026-12-08');
    expect(screen.getByRole('heading', { level: 1, name: 'Hier' })).toBeInTheDocument();
    expect(screen.getByText('Mardi 8 décembre')).toBeInTheDocument();
    expect(screen.queryByText('Bonjour Théo')).toBeNull();
    expect(screen.getByRole('link', { name: 'Aujourd’hui' })).toHaveAttribute('href', '/');
    expect(
      screen.getByRole('button', { name: 'Modifier : Pizza, 900\u00a0kcal' }),
    ).toBeInTheDocument();
  });
  it('charge la semaine d’un jour plus ancien', () => {
    mocks.meals = { data: [], isError: false };
    renderAt('/jour/2026-12-01');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Mardi 1er décembre' }),
    ).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-11-30', '2026-12-06');
  });
  it.each(['/jour/2026-12-09', '/jour/2026-12-10', '/jour/2026-13-01', '/jour/hier'])(
    'ramène %s à l’accueil',
    (path) => {
      renderAt(path);
      expect(where()).toBe('/');
      expect(screen.getByRole('heading', { level: 1, name: 'Aujourd’hui' })).toBeInTheDocument();
    },
  );
  it('navigue de semaine en semaine sans dépasser aujourd’hui', async () => {
    renderAt('/jour/2026-12-08');
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    expect(where()).toBe('/jour/2026-12-01');
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Semaine suivante' }));
    expect(where()).toBe('/jour/2026-12-01');
  });
  it('place le focus sur le titre après un changement de semaine par les boutons', async () => {
    renderAt('/jour/2026-12-01');
    await userEvent.click(screen.getByRole('button', { name: 'Semaine suivante' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
  it('ne prend pas le focus au chargement ni depuis le bandeau', async () => {
    renderAt('/jour/2026-12-08');
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
    await userEvent.click(screen.getByRole('link', { name: 'Lundi 7 décembre, Rien saisi' }));
    expect(screen.getByRole('heading', { level: 1 })).not.toHaveFocus();
  });
  it('n’annonce aucun « Rien saisi » tant que la semaine charge', () => {
    mocks.meals = { data: undefined, isError: false };
    renderAt('/');
    expect(screen.queryByText(/Rien saisi/)).toBeNull();
  });
  it('la semaine suivante s’arrête à aujourd’hui', async () => {
    renderAt('/jour/2026-12-03');
    await userEvent.click(screen.getByRole('button', { name: 'Semaine suivante' }));
    expect(where()).toBe('/');
  });
  it('affiche un squelette pendant le chargement, puis une erreur avec « Réessayer »', async () => {
    mocks.meals = { data: undefined, isError: false };
    const { unmount } = render(
      <MemoryRouter>
        <DayPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des repas');
    unmount();
    const refetch = vi.fn();
    mocks.meals = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt('/');
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes repas.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalled();
  });
  it('ouvre le panneau pour modifier un repas ou en ajouter un au jour affiché', async () => {
    renderAt('/');
    await userEvent.click(
      screen.getByRole('button', { name: 'Modifier : Flocons d’avoine, 220\u00a0kcal' }),
    );
    expect(mocks.entry.openEdit).toHaveBeenCalledWith(BREAKFAST);
    mocks.meals = { data: [], isError: false };
    renderAt('/jour/2026-12-05');
    await userEvent.click(screen.getByRole('button', { name: 'Saisir un repas' }));
    expect(mocks.entry.openAdd).toHaveBeenCalledWith('2026-12-05');
  });
  it('affiche les tuiles des nutriments supplémentaires activés', () => {
    mocks.profile = {
      data: {
        displayName: null,
        tolerances: { kcalPct: 10, macroPct: 15 },
        extraNutrients: ['fiber'],
      },
    };
    renderAt('/');
    expect(screen.getByText('Fibres')).toBeInTheDocument();
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
  });
  it('un jour saisi sans aucun objectif est « Sans objectif », un jour vide reste « Rien saisi »', () => {
    // goalForDate étend le premier objectif aux jours antérieurs : seul « aucun objectif » donne ce cas.
    mocks.goals = [];
    mocks.meals = {
      data: [meal('m0', 'lunch', [quickItem('Salade', 400)], { eatenOn: '2026-12-07' })],
      isError: false,
    };
    renderAt('/');
    expect(
      screen.getByRole('link', { name: 'Lundi 7 décembre, Sans objectif' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mardi 8 décembre, Rien saisi' })).toBeInTheDocument();
  });
});

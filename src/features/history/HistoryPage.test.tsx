import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DayTotals } from '../../domain/stats';
import { GOAL, GOAL_VALUES } from '../../test/fixtures';
import { HistoryPage } from './HistoryPage';

const mocks = vi.hoisted(() => ({
  summaries: {} as {
    data?: DayTotals[];
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
  },
  range: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useDaySummaries: (from: string, to: string) => {
    mocks.range(from, to);
    return mocks.summaries;
  },
  useGoals: () => ({ data: [GOAL] }),
  useProfile: () => ({
    data: { tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: [] },
    isPending: false,
  }),
}));

const totals = (day: string, kcal: number): DayTotals => ({
  day,
  totals: { ...GOAL_VALUES, kcal },
  entriesCount: 2,
});
// Au 9 décembre : 1er et 2 dans la cible, 3 proche, 4 écart ; le 9 (en cours) ne compte pas.
const DECEMBER = [
  totals('2026-12-01', 1650),
  totals('2026-12-02', 1650),
  totals('2026-12-03', 1480),
  totals('2026-12-04', 2050),
  totals('2026-12-09', 900),
];

function Where() {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{pathname + search}</p>;
}

function Back() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => void navigate(-1)}>
      Retour
    </button>
  );
}

function renderAt(path = '/historique') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/historique" element={<HistoryPage />} />
        <Route path="/jour/:date" element={<p>Écran Jour</p>} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;
const tile = (label: string) => screen.getByText(label).nextElementSibling;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.summaries = { data: DECEMBER, isError: false, refetch: vi.fn() };
  mocks.range.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('HistoryPage', () => {
  it('affiche le mois en cours : calendrier, légende et tuiles', () => {
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Historique' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Décembre 2026' })).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-01', '2026-12-31');
    expect(screen.getByRole('link', { name: 'Jeudi 3 décembre, Proche' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Légende des statuts' })).toBeInTheDocument();
    expect(tile('Taux')).toHaveTextContent('50 %');
    expect(tile('Moy. kcal')).toHaveTextContent(/^1\s708$/);
    expect(tile('Meilleure série')).toHaveTextContent('2 j');
    expect(screen.getByRole('button', { name: 'Mois suivant' })).toBeDisabled();
  });
  it('passe d’un mois à l’autre en gardant le mois dans l’adresse', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'Mois précédent' }));
    expect(where()).toBe('/historique?du=2026-11-01');
    expect(screen.getByRole('heading', { level: 2, name: 'Novembre 2026' })).toBeInTheDocument();
    expect(mocks.range).toHaveBeenLastCalledWith('2026-11-01', '2026-11-30');
    await userEvent.click(screen.getByRole('button', { name: 'Mois suivant' }));
    expect(where()).toBe('/historique');
    expect(screen.getByRole('heading', { level: 2, name: 'Décembre 2026' })).toHaveFocus();
  });
  it('lit le mois dans l’adresse', () => {
    renderAt('/historique?du=2026-10-15');
    expect(screen.getByRole('heading', { level: 2, name: 'Octobre 2026' })).toBeInTheDocument();
  });
  it('ramène un mois futur au mois en cours', () => {
    renderAt('/historique?du=2027-03-01');
    expect(screen.getByRole('heading', { level: 2, name: 'Décembre 2026' })).toBeInTheDocument();
  });
  it('ouvre un jour du calendrier dans l’écran Jour', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('link', { name: /^Mardi 1er décembre/ }));
    expect(where()).toBe('/jour/2026-12-01');
  });
  it('invite à saisir quand le mois n’a aucun jour terminé', () => {
    mocks.summaries = { data: [], isError: false };
    renderAt();
    expect(screen.getByText(/Aucune journée terminée n’est saisie ce mois-ci/)).toBeInTheDocument();
    expect(tile('Taux')).toHaveTextContent('–');
    expect(tile('Moy. kcal')).toHaveTextContent('–');
    expect(tile('Meilleure série')).toHaveTextContent('–');
  });
  it('invite à ouvrir un jour quand un mois passé est vide', () => {
    mocks.summaries = { data: [], isError: false };
    renderAt('/historique?du=2026-10-01');
    expect(screen.getByText(/Aucune journée n’est saisie ce mois-là/)).toBeInTheDocument();
    expect(screen.queryByText(/bouton \+/)).not.toBeInTheDocument();
  });
  it('affiche l’erreur et relance la lecture', async () => {
    const refetch = vi.fn();
    mocks.summaries = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt();
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger ton historique.');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
  it('garde une zone de statut montée et vide une fois chargé', () => {
    mocks.summaries = { data: DECEMBER, isError: false, refetch: vi.fn() };
    renderAt();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('annonce le chargement', () => {
    mocks.summaries = { data: undefined, isError: false };
    renderAt();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement de l’historique…');
  });

  it('changer de mois n’ajoute pas d’étape au retour arrière', async () => {
    mocks.summaries = { data: DECEMBER, isError: false, refetch: vi.fn() };
    render(
      <MemoryRouter initialEntries={['/', '/historique']} initialIndex={1}>
        <Routes>
          <Route path="/" element={<p>Accueil</p>} />
          <Route path="/historique" element={<HistoryPage />} />
        </Routes>
        <Back />
        <Where />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Mois précédent' }));
    expect(where()).toBe('/historique?du=2026-11-01');
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }));
    expect(where()).toBe('/');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DayTotals } from '../../domain/stats';
import { GOAL, GOAL_VALUES } from '../../test/fixtures';
import { ReportPage } from './ReportPage';

type Summaries = { data?: DayTotals[]; isError?: boolean; error?: unknown; refetch?: () => void };

const STREAK_FROM = '2026-09-10'; // 90 jours avant le 9 décembre
const mocks = vi.hoisted(() => ({
  period: {} as Summaries,
  streak: {} as Summaries,
  range: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useDaySummaries: (from: string, to: string) => {
    mocks.range(from, to);
    return from === '2026-09-10' ? mocks.streak : mocks.period;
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

function renderAt(path = '/bilan') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/bilan" element={<ReportPage />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;
const periodTitle = (name: string) => screen.getByRole('heading', { level: 2, name });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  // Semaine en cours : lundi et mardi dans la cible ; mercredi (aujourd'hui) en cours.
  mocks.period = {
    data: [totals('2026-12-07', 1650), totals('2026-12-08', 1650), totals('2026-12-09', 900)],
    isError: false,
    refetch: vi.fn(),
  };
  // Série : 6, 7 et 8 décembre dans la cible, rien le 5.
  mocks.streak = {
    data: [totals('2026-12-06', 1650), totals('2026-12-07', 1650), totals('2026-12-08', 1650)],
    isError: false,
    refetch: vi.fn(),
  };
  mocks.range.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('ReportPage', () => {
  it('affiche la semaine en cours : score, série, calories, moyennes et répartition', () => {
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Bilan' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Semaine' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Semaine' })).toBeInTheDocument();
    expect(periodTitle('7 – 13 déc.')).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-07', '2026-12-13');
    expect(mocks.range).toHaveBeenCalledWith(STREAK_FROM, '2026-12-08');
    const score = screen.getByRole('region', { name: 'Jours dans l’objectif' });
    expect(score).toHaveTextContent('2 sur 2 jours saisis');
    expect(score).toHaveTextContent('Série en cours : 3 j');
    expect(score).toHaveTextContent('Meilleure série : 2 j');
    expect(screen.getByRole('region', { name: 'Calories' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Moyennes vs objectif' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Répartition de l’énergie' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toBeDisabled();
  });
  it('passe au mois puis revient à la semaine, en gardant la vue dans l’adresse', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
    expect(where()).toBe('/bilan?vue=mois');
    expect(periodTitle('Décembre 2026')).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-01', '2026-12-31');
    await userEvent.click(screen.getByRole('tab', { name: 'Semaine' }));
    expect(where()).toBe('/bilan?vue=semaine');
  });
  it('navigue vers la semaine précédente', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    expect(where()).toBe('/bilan?vue=semaine&du=2026-11-30');
    expect(periodTitle('30 nov. – 6 déc.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toBeEnabled();
  });
  it('passer d’un mois passé à la semaine garde le dernier jour de ce mois', async () => {
    renderAt('/bilan?vue=mois&du=2026-10-01');
    expect(periodTitle('Octobre 2026')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Semaine' }));
    expect(where()).toBe('/bilan?vue=semaine&du=2026-10-26');
    expect(periodTitle('26 oct. – 1 nov.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
    expect(where()).toBe('/bilan?vue=mois&du=2026-10-01');
    expect(periodTitle('Octobre 2026')).toBeInTheDocument();
  });
  it('affiche l’erreur et relance la lecture', async () => {
    const refetch = vi.fn();
    mocks.period = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt();
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger ton bilan.');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
  it('affiche le bilan sans la série quand seule la série échoue', async () => {
    const refetch = vi.fn();
    mocks.streak = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const score = screen.getByRole('region', { name: 'Jours dans l’objectif' });
    expect(score).toHaveTextContent('2 sur 2 jours saisis');
    expect(score).toHaveTextContent('Série en cours : indisponible');
    expect(screen.getByRole('region', { name: 'Calories' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer la série' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
  it('relance la période et la série quand les deux échouent', async () => {
    const refetchPeriod = vi.fn();
    const refetchStreak = vi.fn();
    mocks.period = {
      data: undefined,
      isError: true,
      error: new Error('x'),
      refetch: refetchPeriod,
    };
    mocks.streak = {
      data: undefined,
      isError: true,
      error: new Error('y'),
      refetch: refetchStreak,
    };
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetchPeriod).toHaveBeenCalledTimes(1);
    expect(refetchStreak).toHaveBeenCalledTimes(1);
  });
  it('affiche la carte avec « chargement… » quand seule la série se charge', () => {
    mocks.streak = { data: undefined, isError: false };
    renderAt();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText('Chargement du bilan…')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Jours dans l’objectif' })).toHaveTextContent(
      'Série en cours : chargement…',
    );
  });
  it('garde une zone de statut montée et vide une fois chargé', () => {
    renderAt();
    // La pastille de série de la carte a sa propre zone : on l'écarte.
    const card = screen.getByRole('region', { name: 'Jours dans l’objectif' });
    const pageStatus = screen.getAllByRole('status').filter((el) => !card.contains(el));
    expect(pageStatus).toHaveLength(1);
    expect(pageStatus[0]).toBeEmptyDOMElement();
    expect(screen.queryByText('Chargement du bilan…')).not.toBeInTheDocument();
  });
  it('annonce le chargement', () => {
    mocks.period = { data: undefined, isError: false };
    renderAt();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement du bilan…');
  });

  it('changer de période ou de vue n’ajoute pas d’étape au retour arrière', async () => {
    render(
      <MemoryRouter initialEntries={['/', '/bilan']} initialIndex={1}>
        <Routes>
          <Route path="/" element={<p>Accueil</p>} />
          <Route path="/bilan" element={<ReportPage />} />
        </Routes>
        <Back />
        <Where />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
    expect(where()).toMatch(/^\/bilan\?vue=mois/);
    await userEvent.click(screen.getByRole('button', { name: 'Retour' }));
    expect(where()).toBe('/');
  });
});

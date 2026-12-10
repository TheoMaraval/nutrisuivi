import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Goal } from '../../domain/goals';
import { GOAL, GOAL_VALUES } from '../../test/fixtures';
import { GoalsSettingsPage } from './GoalsSettingsPage';

const OLD: Goal = { effectiveFrom: '2026-11-01', values: { ...GOAL_VALUES, kcal: 1800 } };
const NEXT: Goal = { effectiveFrom: '2026-12-20', values: { ...GOAL_VALUES, kcal: 1500 } };

const mocks = vi.hoisted(() => ({
  goals: {} as { data?: Goal[]; isError?: boolean; error?: unknown; refetch?: () => void },
  extras: [] as string[],
  save: vi.fn(),
  remove: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useGoals: () => mocks.goals,
  useProfile: () => ({ data: { extraNutrients: mocks.extras } }),
  useSaveGoal: () => ({ mutateAsync: mocks.save }),
  useDeleteGoal: () => ({ mutateAsync: mocks.remove }),
}));

function renderPage() {
  render(
    <MemoryRouter>
      <GoalsSettingsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.goals = { data: [OLD, GOAL, NEXT], isError: false, refetch: vi.fn() };
  mocks.extras = [];
  mocks.save.mockReset().mockResolvedValue(GOAL);
  mocks.remove.mockReset().mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

describe('GoalsSettingsPage', () => {
  it('montre l’objectif en vigueur aujourd’hui', () => {
    renderPage();
    const current = screen.getByRole('region', { name: 'En vigueur' });
    expect(current).toHaveTextContent('Depuis le mardi 1er décembre');
    expect(current).toHaveTextContent('1 650');
  });
  it('enregistre un nouvel objectif daté d’aujourd’hui par défaut', async () => {
    renderPage();
    const kcal = screen.getByLabelText('Énergie (kcal)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, '1700');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.save).toHaveBeenCalledWith({
      effectiveFrom: '2026-12-09',
      values: expect.objectContaining({ kcal: 1700, protein: 100 }),
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Objectifs enregistrés.');
  });
  it('enregistre à la date choisie', async () => {
    renderPage();
    const date = screen.getByLabelText('À partir du');
    await userEvent.clear(date);
    await userEvent.type(date, '2026-12-15');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ effectiveFrom: '2026-12-15' }),
    );
  });
  it('refuse une date vide', async () => {
    renderPage();
    await userEvent.clear(screen.getByLabelText('À partir du'));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('Choisis une date.')).toBeInTheDocument();
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it('affiche les champs des suppléments suivis', () => {
    mocks.extras = ['fiber'];
    renderPage();
    expect(screen.getByLabelText('Fibres (g)')).toBeInTheDocument();
  });
  it('affiche l’erreur d’enregistrement', async () => {
    mocks.save.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
  });
  it('liste l’historique du plus récent au plus ancien, avec les badges', () => {
    renderPage();
    const items = within(screen.getByRole('region', { name: 'Historique' })).getAllByRole(
      'listitem',
    );
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringMatching(/Dimanche 20 décembre.*À venir/),
      expect.stringMatching(/Mardi 1er décembre.*En vigueur/),
      expect.stringMatching(/Dimanche 1er novembre/),
    ]);
  });
  it('supprime un objectif après confirmation', async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(mocks.remove).toHaveBeenCalledWith('2026-12-20');
  });
  it('ne propose pas de supprimer le dernier objectif', () => {
    mocks.goals = { data: [GOAL] };
    renderPage();
    expect(screen.queryByRole('button', { name: /Supprimer l’objectif/ })).not.toBeInTheDocument();
  });
  it('ne recopie pas l’objectif d’un supplément non suivi', async () => {
    mocks.goals = { data: [{ ...GOAL, values: { ...GOAL_VALUES, fiber: 30 } }] };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ values: expect.objectContaining({ fiber: null }) }),
    );
  });
  it('propose de réessayer si le chargement échoue', async () => {
    mocks.goals = { isError: true, error: new Error('boom'), refetch: vi.fn() };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(mocks.goals.refetch).toHaveBeenCalled();
  });
});

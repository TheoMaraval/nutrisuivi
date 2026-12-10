import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import type { Goal } from '../../domain/goals';
import { GOAL, GOAL_VALUES } from '../../test/fixtures';
import { GoalsSettingsPage } from './GoalsSettingsPage';

const OLD: Goal = { effectiveFrom: '2026-11-01', values: { ...GOAL_VALUES, kcal: 1800 } };
const NEXT: Goal = { effectiveFrom: '2026-12-20', values: { ...GOAL_VALUES, kcal: 1500 } };

const mocks = vi.hoisted(() => ({
  goals: {} as { data?: Goal[]; isError?: boolean; error?: unknown; refetch?: () => void },
  extras: [] as string[],
  profile: {} as {
    data?: { extraNutrients: string[] };
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
  },
  save: vi.fn(),
  remove: vi.fn(),
  logError: vi.fn(),
}));
vi.mock('../../ui/logError', () => ({ logError: mocks.logError }));
vi.mock('../../data/queries', () => ({
  useGoals: () => mocks.goals,
  useProfile: () => mocks.profile,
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
  mocks.profile = { data: { extraNutrients: [] }, refetch: vi.fn() };
  mocks.save.mockReset().mockResolvedValue(GOAL);
  mocks.remove.mockReset().mockResolvedValue(undefined);
  mocks.logError.mockReset();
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
    mocks.profile = { data: { extraNutrients: ['fiber'] } };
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
  it('nomme l’objectif à supprimer dans le titre du panneau', async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    expect(
      screen.getByRole('dialog', { name: 'Supprimer l’objectif du dimanche 20 décembre ?' }),
    ).toBeInTheDocument();
  });
  it('place le focus sur le titre Historique après une suppression réussie', async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(screen.getByRole('heading', { name: 'Historique' })).toHaveFocus();
  });
  it('annonce que les jours passés suivront un objectif daté dans le passé', async () => {
    renderPage();
    expect(screen.getByText(/Les jours passés gardent leur objectif\./)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('À partir du'), { target: { value: '2026-12-02' } });
    expect(
      screen.getByText(/Les jours depuis le mercredi 2 décembre suivront ce nouvel objectif./),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Les jours passés gardent/)).not.toBeInTheDocument();
  });
  it('ne propose pas de supprimer le dernier objectif', () => {
    mocks.goals = { data: [GOAL] };
    renderPage();
    expect(screen.queryByRole('button', { name: /Supprimer l’objectif/ })).not.toBeInTheDocument();
  });
  it('renvoie tel quel l’objectif d’un supplément non suivi', async () => {
    mocks.goals = { data: [{ ...GOAL, values: { ...GOAL_VALUES, fiber: 30 } }] };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ values: expect.objectContaining({ fiber: 30 }) }),
    );
  });
  it('propose de réessayer si le chargement échoue', async () => {
    mocks.goals = { isError: true, error: new Error('boom'), refetch: vi.fn() };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(mocks.goals.refetch).toHaveBeenCalled();
  });
  it('attend le profil avant de montrer le formulaire', () => {
    mocks.profile = { refetch: vi.fn() };
    const { rerender } = render(
      <MemoryRouter>
        <GoalsSettingsPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des objectifs…');
    expect(screen.queryByLabelText('Énergie (kcal)')).not.toBeInTheDocument();
    mocks.goals = { data: [{ ...GOAL, values: { ...GOAL_VALUES, fiber: 30 } }] };
    mocks.profile = { data: { extraNutrients: ['fiber'] } };
    rerender(
      <MemoryRouter>
        <GoalsSettingsPage />
      </MemoryRouter>,
    );
    expect(screen.getByLabelText('Fibres (g)')).toHaveValue('30');
  });
  it('propose de réessayer si le profil ne se charge pas', async () => {
    mocks.profile = { isError: true, error: new Error('boom'), refetch: vi.fn() };
    renderPage();
    expect(screen.getByText('Impossible de charger tes réglages.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(mocks.profile.refetch).toHaveBeenCalled();
  });
  it('ferme le panneau après une suppression réussie', async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(
      screen.queryByText('Supprimer l’objectif du dimanche 20 décembre ?'),
    ).not.toBeInTheDocument();
  });
  it('garde le panneau ouvert et affiche l’erreur si la suppression échoue', async () => {
    mocks.remove.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(
      await screen.findByText('Supprimer l’objectif du dimanche 20 décembre ?'),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Une erreur est survenue');
  });
  it('annule sans supprimer', async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(
      screen.queryByText('Supprimer l’objectif du dimanche 20 décembre ?'),
    ).not.toBeInTheDocument();
  });
  it('masque « Objectifs enregistrés » après une suppression réussie', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Objectifs enregistrés.')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(screen.queryByText('Objectifs enregistrés.')).not.toBeInTheDocument();
  });
  it('n’affiche pas de badge sur un objectif passé', () => {
    renderPage();
    const items = within(screen.getByRole('region', { name: 'Historique' })).getAllByRole(
      'listitem',
    );
    expect(items[2]).not.toHaveTextContent(/En vigueur|À venir/);
  });
  it('préremplit avec l’objectif en vigueur à la date choisie', async () => {
    renderPage();
    const date = screen.getByLabelText('À partir du');
    await userEvent.clear(date);
    await userEvent.type(date, '2026-12-25');
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1500');
  });
  it('signale la date manquante en même temps que les autres erreurs', async () => {
    renderPage();
    await userEvent.clear(screen.getByLabelText('À partir du'));
    await userEvent.clear(screen.getByLabelText('Énergie (kcal)'));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('Choisis une date.')).toBeInTheDocument();
    expect(screen.getByText('Saisis une valeur.')).toBeInTheDocument();
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it('efface « Objectifs enregistrés. » à la modification suivante', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Objectifs enregistrés.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    expect(screen.queryByText('Objectifs enregistrés.')).not.toBeInTheDocument();
  });
  it('un seul objectif, daté dans le futur, est « En vigueur »', () => {
    mocks.goals = { data: [NEXT], isError: false, refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('region', { name: 'En vigueur' })).toHaveTextContent(
      'il s’applique aussi aux jours précédents',
    );
    const history = screen.getByRole('region', { name: 'Historique' });
    expect(history).toHaveTextContent('En vigueur');
    expect(history).not.toHaveTextContent('À venir');
  });
  it('journalise une erreur inattendue d’enregistrement', async () => {
    const boom = new Error('boom');
    mocks.save.mockRejectedValueOnce(boom);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await screen.findByRole('alert');
    expect(mocks.logError).toHaveBeenCalledWith(boom, 'Enregistrement des objectifs');
  });
  it('garde la saisie quand la date change', async () => {
    renderPage();
    const kcal = screen.getByLabelText('Énergie (kcal)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, '1800');
    fireEvent.change(screen.getByLabelText('À partir du'), { target: { value: '2026-12-25' } });
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1800');
  });
  it('place le focus sur « Objectifs enregistrés. » après l’enregistrement', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    const message = await screen.findByText('Objectifs enregistrés.');
    expect(document.activeElement).toBe(message);
  });
  it('n’affiche pas le message et garde le focus si on tape pendant l’envoi', async () => {
    let resolve: (value: unknown) => void = () => {};
    mocks.save.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    const protein = screen.getByLabelText('Protéines (g)');
    await userEvent.type(protein, '1');
    await act(async () => resolve(GOAL));
    expect(screen.queryByText('Objectifs enregistrés.')).not.toBeInTheDocument();
    expect(protein).toHaveFocus();
  });
  it('place le focus sur la date vide', async () => {
    renderPage();
    await userEvent.clear(screen.getByLabelText('À partir du'));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('Choisis une date.')).toBeInTheDocument();
    expect(screen.getByLabelText('À partir du')).toHaveFocus();
  });
  it('place le focus sur la date, première erreur affichée', async () => {
    renderPage();
    await userEvent.clear(screen.getByLabelText('À partir du'));
    await userEvent.clear(screen.getByLabelText('Énergie (kcal)'));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Saisis une valeur.')).toBeInTheDocument();
    expect(screen.getByLabelText('À partir du')).toHaveFocus();
  });
  it('ne journalise pas une erreur de données attendue', async () => {
    mocks.save.mockRejectedValueOnce(new DataError('Pas de connexion.'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion.');
    expect(mocks.logError).not.toHaveBeenCalled();
  });
  it('journalise une erreur inattendue de suppression', async () => {
    const boom = new Error('boom');
    mocks.remove.mockRejectedValueOnce(boom);
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    await screen.findByRole('alert');
    expect(mocks.logError).toHaveBeenCalledWith(boom, 'Suppression d’un objectif');
  });
});

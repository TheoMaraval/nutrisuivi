import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../data/queries';
import { toMealInput } from '../../domain/meals';
import { toIsoDate } from '../../domain/period';
import { FOODS, meal, OATS_60G } from '../../test/fixtures';
import { goOffline, goOnline, resetOnline, setOnline } from '../../test/network';
import { ToastProvider } from '../../ui/Toast';
import {
  DELETE_FAILED,
  EntryProvider,
  FAVORITE_FAILED,
  OFFLINE_ENTRY,
  SAVE_FAILED,
  useEntry,
} from './EntryProvider';

const repos = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn(), createFavorite: vi.fn() }));
vi.mock('../../data/repos', () => ({
  getRepos: () => ({
    foods: { list: () => Promise.resolve(FOODS) },
    profile: { get: () => Promise.resolve({ extraNutrients: [] }) },
    favorites: {
      list: () => Promise.resolve({ favorites: [], unreadable: [] }),
      create: repos.createFavorite,
    },
    meals: { save: repos.save, remove: repos.remove },
  }),
}));

const DAY = toIsoDate(new Date());
const LUNCH = meal('m1', 'lunch', [OATS_60G], { eatenOn: DAY });

function Harness() {
  const { openAdd, deleteMeal } = useEntry();
  return (
    <>
      <button onClick={() => openAdd(DAY, 'breakfast')}>ajouter</button>
      <button onClick={() => deleteMeal(LUNCH)}>supprimer</button>
    </>
  );
}

function setup() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <EntryProvider>
          <Harness />
        </EntryProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

async function addRestaurant({
  favorite = false,
  beforeSubmit,
}: { favorite?: boolean; beforeSubmit?: () => void } = {}) {
  await userEvent.click(screen.getByText('ajouter'));
  const sheet = await screen.findByRole('dialog', { name: 'Ajouter' });
  await userEvent.click(within(sheet).getByRole('tab', { name: 'Saisie rapide' }));
  await userEvent.type(within(sheet).getByRole('textbox', { name: 'Nom' }), 'Restaurant');
  await userEvent.type(within(sheet).getByRole('textbox', { name: 'Énergie (kcal)' }), '850');
  await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au repas' }));
  if (favorite) {
    await userEvent.click(
      within(sheet).getByRole('checkbox', { name: 'Enregistrer comme favori' }),
    );
  }
  if (beforeSubmit) act(beforeSubmit);
  await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
}

// Le spy reste une variable : la règle `no-console` interdit d'écrire `console.error` hors de logError.
const consoleError = vi.fn();

beforeEach(() => {
  repos.save.mockReset().mockResolvedValue(undefined);
  repos.remove.mockReset().mockResolvedValue(undefined);
  repos.createFavorite.mockReset().mockResolvedValue({});
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => {
  resetOnline();
  vi.restoreAllMocks();
});

describe('EntryProvider', () => {
  it('enregistre le repas saisi et referme le panneau', async () => {
    setup();
    await addRestaurant();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(repos.save).toHaveBeenCalledWith(
      expect.objectContaining({
        eatenOn: DAY,
        slot: 'breakfast',
        items: [
          expect.objectContaining({
            label: 'Restaurant',
            values: expect.objectContaining({ kcal: 850 }),
          }),
        ],
      }),
    );
    expect(repos.createFavorite).not.toHaveBeenCalled();
  });
  it('crée aussi le favori demandé', async () => {
    setup();
    await addRestaurant({ favorite: true });
    await waitFor(() =>
      expect(repos.createFavorite).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Restaurant', defaultSlot: 'breakfast' }),
      ),
    );
  });
  it('annonce un enregistrement raté et le journalise', async () => {
    repos.save.mockRejectedValue(new Error('réseau'));
    setup();
    await addRestaurant();
    expect(await screen.findByText(SAVE_FAILED)).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      '[NutriSuivi] Enregistrement du repas',
      expect.any(Error),
    );
  });
  it('supprime tout de suite et rétablit le repas avec « Annuler »', async () => {
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    expect(await screen.findByText('Repas supprimé')).toBeInTheDocument();
    await waitFor(() => expect(repos.remove).toHaveBeenCalledWith('m1'));
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(repos.save).toHaveBeenCalledWith(toMealInput(LUNCH)));
  });
  it('annonce une suppression ratée et ne rétablit rien', async () => {
    repos.remove.mockRejectedValue(new Error('réseau'));
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    expect(await screen.findByText(DELETE_FAILED)).toBeInTheDocument();
    expect(repos.save).not.toHaveBeenCalled();
  });
  it('ne crée pas le favori si l’enregistrement du repas échoue', async () => {
    repos.save.mockRejectedValue(new Error('réseau'));
    setup();
    await addRestaurant({ favorite: true });
    expect(await screen.findByText(SAVE_FAILED)).toBeInTheDocument();
    expect(repos.createFavorite).not.toHaveBeenCalled();
  });
  it('annonce un favori non créé alors que le repas est enregistré', async () => {
    repos.createFavorite.mockRejectedValue(new Error('réseau'));
    setup();
    await addRestaurant({ favorite: true });
    expect(await screen.findByText(FAVORITE_FAILED)).toBeInTheDocument();
    expect(repos.save).toHaveBeenCalledTimes(1);
  });
  it('« Annuler » pendant la suppression : rien n’est rétabli si elle échoue', async () => {
    let reject!: (error: Error) => void;
    repos.remove.mockReturnValue(new Promise<void>((_, r) => (reject = r)));
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    await userEvent.click(await screen.findByRole('button', { name: 'Annuler' }));
    reject(new Error('réseau'));
    expect(await screen.findByText(DELETE_FAILED)).toBeInTheDocument();
    expect(repos.save).not.toHaveBeenCalled();
  });
  it('« Annuler » pendant la suppression : le repas est rétabli une fois elle terminée', async () => {
    let resolve!: () => void;
    repos.remove.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    await userEvent.click(await screen.findByRole('button', { name: 'Annuler' }));
    expect(repos.save).not.toHaveBeenCalled();
    resolve();
    await waitFor(() => expect(repos.save).toHaveBeenCalledTimes(1));
    expect(repos.save).toHaveBeenCalledWith(toMealInput(LUNCH));
  });
  it('exige un EntryProvider', () => {
    expect(() => renderHook(() => useEntry())).toThrow('EntryProvider');
  });
});

describe('EntryProvider hors ligne', () => {
  it('« ajouter » explique que la saisie est indisponible au lieu d’ouvrir le panneau', async () => {
    setOnline(false);
    setup();
    await userEvent.click(screen.getByText('ajouter'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText(OFFLINE_ENTRY)).toBeInTheDocument();
  });
  it('ne supprime rien hors ligne et l’explique', async () => {
    setOnline(false);
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    expect(repos.remove).not.toHaveBeenCalled();
    expect(screen.getByText(OFFLINE_ENTRY)).toBeInTheDocument();
  });
  it('« Annuler » une suppression hors ligne garde l’annulation jusqu’au retour du réseau', async () => {
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    await waitFor(() => expect(repos.remove).toHaveBeenCalledWith('m1'));
    await screen.findByRole('button', { name: 'Annuler' });
    act(goOffline);
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(repos.save).not.toHaveBeenCalled();
    expect(screen.getByText(OFFLINE_ENTRY)).toBeInTheDocument();
    // L'annulation reste proposée : une fois le réseau revenu, le repas est rétabli.
    act(goOnline);
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(repos.save).toHaveBeenCalledWith(toMealInput(LUNCH)));
  });
  it('garde le panneau et la saisie si le réseau tombe avant l’enregistrement', async () => {
    setup();
    await addRestaurant({ beforeSubmit: goOffline });
    expect(repos.save).not.toHaveBeenCalled();
    expect(screen.getByText(OFFLINE_ENTRY)).toBeInTheDocument();
    // Le réseau revient : la même saisie s'enregistre sans rien retaper.
    const sheet = screen.getByRole('dialog', { name: 'Ajouter' });
    act(goOnline);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    await waitFor(() => expect(repos.save).toHaveBeenCalledOnce());
    expect(repos.save).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [expect.objectContaining({ values: expect.objectContaining({ kcal: 850 }) })],
      }),
    );
  });
});

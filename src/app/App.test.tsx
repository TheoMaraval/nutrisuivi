import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthListener, Session } from '../data/authRepo';
import { dayTotalsOf, type Meal, type MealInput } from '../domain/meals';
import { consumeAuthLinkError } from '../features/auth/authLinkError';
import { FOODS, GOAL, meal, OATS_60G } from '../test/fixtures';
import { App } from './App';

const mocks = vi.hoisted(() => ({
  session: null as unknown,
  goals: [] as unknown[],
  meals: [] as Meal[],
  save: vi.fn(),
}));
vi.mock('../data/repos', () => ({
  getRepos: () => ({
    auth: {
      onAuthChange: (listener: AuthListener) => {
        listener('INITIAL_SESSION', mocks.session as Session | null);
        return () => {};
      },
      signOut: vi.fn(),
    },
    goals: { list: () => Promise.resolve(mocks.goals) },
    profile: {
      get: () =>
        Promise.resolve({
          displayName: 'Théo',
          tolerances: { kcalPct: 10, macroPct: 15 },
          extraNutrients: [],
        }),
    },
    foods: { list: () => Promise.resolve(FOODS) },
    favorites: { list: () => Promise.resolve({ favorites: [], unreadable: [] }), create: vi.fn() },
    meals: {
      listBetween: (from: string, to: string) =>
        Promise.resolve(mocks.meals.filter((m) => m.eatenOn >= from && m.eatenOn <= to)),
      save: mocks.save,
      remove: async (id: string) => {
        mocks.meals = mocks.meals.filter((m) => m.id !== id);
      },
    },
    summaries: {
      listBetween: (from: string, to: string) =>
        Promise.resolve(
          dayTotalsOf(mocks.meals.filter((m) => m.eatenOn >= from && m.eatenOn <= to)),
        ),
    },
  }),
}));

function signedInWithGoal() {
  mocks.session = { user: { id: 'u1' } };
  mocks.goals = [GOAL];
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 8, 0)); // 8 h : petit-déjeuner présélectionné
  window.location.hash = '';
  mocks.session = null;
  mocks.goals = [];
  mocks.meals = [];
  mocks.save.mockReset().mockImplementation(async (meal: MealInput) => {
    mocks.meals = [
      ...mocks.meals.filter((m) => m.id !== meal.id),
      { ...meal, createdAt: '2026-12-09T07:00:00Z' },
    ];
  });
});
afterEach(() => vi.useRealTimers());

describe('App', () => {
  it('un lien d’email s’ouvre sans session et attend un clic', async () => {
    window.location.hash = '#/lien?token_hash=abc&type=email';
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Confirme ton adresse' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmer mon adresse' })).toBeInTheDocument();
  });

  it('sans session, affiche la connexion', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });
  it('connecté sans objectif, affiche le premier lancement', async () => {
    mocks.session = { user: { id: 'u1' } };
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Tes objectifs' })).toBeInTheDocument();
  });
  it('connecté avec un objectif, affiche Aujourd’hui', async () => {
    signedInWithGoal();
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(await screen.findByText('Bonjour Théo')).toBeInTheDocument();
    expect(await screen.findByText('Ajoute ton premier repas')).toBeInTheDocument();
  });
  it('le « + » ajoute 60 g de flocons et met à jour les anneaux (critère 13.2)', async () => {
    signedInWithGoal();
    render(<App />);
    await screen.findByText('Ajoute ton premier repas');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ajouter' });
    await userEvent.type(
      within(sheet).getByRole('searchbox', { name: 'Rechercher un aliment' }),
      'flocons',
    );
    await userEvent.click(within(sheet).getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    const quantity = within(sheet).getByRole('textbox', { name: 'Quantité (g)' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '60');
    expect(within(sheet).getByRole('textbox', { name: 'Énergie (kcal)' })).toHaveValue('220');
    expect(within(sheet).getByRole('textbox', { name: 'Protéines (g)' })).toHaveValue('8,1');
    expect(within(sheet).getByRole('textbox', { name: 'Lipides (g)' })).toHaveValue('4,2');
    expect(within(sheet).getByRole('textbox', { name: 'Glucides (g)' })).toHaveValue('35,4');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({
        eatenOn: '2026-12-09',
        slot: 'breakfast',
        items: [
          expect.objectContaining({
            foodId: 'f-oats',
            quantityG: 60,
            values: expect.objectContaining({ kcal: 220, protein: 8.1, fat: 4.2, carbs: 35.4 }),
          }),
        ],
      }),
    );
    expect(
      await screen.findByRole('img', { name: /^Énergie : 220 sur 1\s650\u00a0kcal/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Modifier : Flocons d’avoine, 220\u00a0kcal' }),
    ).toBeInTheDocument();
  });
  it('« Supprimer ce repas » rend le focus au titre « Repas », pas à <body>', async () => {
    signedInWithGoal();
    mocks.meals = [meal('m1', 'breakfast', [OATS_60G])];
    render(<App />);
    await userEvent.click(
      await screen.findByRole('button', { name: 'Modifier : Flocons d’avoine, 220\u00a0kcal' }),
    );
    const sheet = await screen.findByRole('dialog', { name: 'Modifier le repas' });
    await userEvent.click(within(sheet).getByRole('button', { name: 'Supprimer ce repas' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Modifier : Flocons/ })).toBeNull(),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Repas' })).toHaveFocus());
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
  });
  it('la barre d’onglets mène à Historique, Bilan, Réglages et retour au Jour', async () => {
    signedInWithGoal();
    render(<App />);
    await userEvent.click(await screen.findByRole('link', { name: 'Historique' }));
    expect(await screen.findByRole('heading', { name: 'Historique' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Bilan' }));
    expect(await screen.findByRole('heading', { name: 'Bilan' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Réglages' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Compte/ })).toHaveAttribute(
      'href',
      '#/reglages/compte',
    );
    await userEvent.click(screen.getByRole('link', { name: 'Jour' }));
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
  });
  it('ouvre un jour passé par son adresse', async () => {
    signedInWithGoal();
    window.location.hash = '#/jour/2026-12-08';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Hier' })).toBeInTheDocument();
  });
  it('changer de semaine garde l’écran monté et place le focus sur le titre', async () => {
    signedInWithGoal();
    render(<App />);
    await screen.findByText('Ajoute ton premier repas');
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    await waitFor(() => expect(window.location.hash).toBe('#/jour/2026-12-02'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
  it('la politique de confidentialité est accessible déconnecté comme connecté', async () => {
    window.location.hash = '#/confidentialite';
    const { unmount } = render(<App />);
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    const title = screen.getByRole('heading', { level: 1 }).textContent;
    unmount();
    mocks.session = { user: { id: 'u1' } };
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: title ?? '' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/confidentialite');
  });
  it('une adresse inconnue redirige vers l’accueil', async () => {
    signedInWithGoal();
    window.location.hash = '#/n-importe-quoi';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });
  it('un lien expiré revenant avec l’erreur dans le hash mène à la connexion avec l’explication', async () => {
    window.history.replaceState(
      null,
      '',
      '/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
    );
    // Comme main.tsx : l'URL est lue et nettoyée avant le montage de HashRouter.
    const linkError = consumeAuthLinkError(window.location, window.history);
    render(<App linkError={linkError} />);
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Ce lien a expiré');
    expect(window.location.hash).toBe('#/connexion');
  });
  it('l’historique colore un jour saisi et l’ouvre dans l’écran Jour', async () => {
    signedInWithGoal();
    mocks.meals = [
      meal('m1', 'breakfast', [OATS_60G], {
        eatenOn: '2026-12-08',
        createdAt: '2026-12-08T07:00:00Z',
      }),
    ];
    window.location.hash = '#/historique';
    render(<App />);
    await userEvent.click(await screen.findByRole('link', { name: 'Mardi 8 décembre, Écart' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Hier' })).toBeInTheDocument();
  });
  it('un repas ajouté depuis l’historique colore le jour en cours (résumés relus)', async () => {
    signedInWithGoal();
    window.location.hash = '#/historique';
    render(<App />);
    await screen.findByRole('link', { name: 'Mercredi 9 décembre, Rien saisi, en cours' });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ajouter' });
    await userEvent.type(
      within(sheet).getByRole('searchbox', { name: 'Rechercher un aliment' }),
      'flocons',
    );
    await userEvent.click(within(sheet).getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(
      await screen.findByRole('link', { name: 'Mercredi 9 décembre, Écart, en cours' }),
    ).toBeInTheDocument();
  });
  it('le bilan s’ouvre sur la semaine en cours et passe au mois (critère 13.5)', async () => {
    signedInWithGoal();
    mocks.meals = [
      meal('m1', 'breakfast', [OATS_60G], {
        eatenOn: '2026-12-08',
        createdAt: '2026-12-08T07:00:00Z',
      }),
      meal('m2', 'breakfast', [OATS_60G]),
    ];
    window.location.hash = '#/bilan';
    render(<App />);
    expect(
      await screen.findByRole('heading', { level: 2, name: '7 – 13 déc.' }),
    ).toBeInTheDocument();
    // Le jour en cours (9 décembre) est exclu du score : seul le 8 compte.
    expect(await screen.findByRole('region', { name: 'Jours dans l’objectif' })).toHaveTextContent(
      '0 sur 1 jour saisi',
    );
    await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Décembre 2026' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/bilan?vue=mois');
  });
});

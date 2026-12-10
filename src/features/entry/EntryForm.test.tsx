import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExtraNutrient } from '../../domain/nutrients';
import { FOODS, meal, OATS_60G, quickItem, TODAY, YESTERDAY } from '../../test/fixtures';
import { EntryForm, type EntryRequest } from './EntryForm';

const mocks = vi.hoisted(() => ({
  favorites: {
    data: { favorites: [], unreadable: [] } as { favorites: unknown[]; unreadable: unknown[] },
  },
}));
vi.mock('../../data/queries', () => ({ useFavorites: () => mocks.favorites }));

const ADD: EntryRequest = { mode: 'add', date: TODAY, slot: 'breakfast' };

function setup(request: EntryRequest, extras: ExtraNutrient[] = []) {
  let n = 0;
  const handlers = { onClose: vi.fn(), onSubmit: vi.fn(), onDelete: vi.fn() };
  render(
    <EntryForm
      request={request}
      today={TODAY}
      foods={FOODS}
      extras={extras}
      newId={() => `id-${++n}`}
      {...handlers}
    />,
  );
  return handlers;
}

const textbox = (name: string) => screen.getByRole('textbox', { name });

async function pickOats() {
  await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un aliment' }), 'flocons');
  await userEvent.click(screen.getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
}

async function replace(name: string, value: string) {
  await userEvent.clear(textbox(name));
  await userEvent.type(textbox(name), value);
}

beforeEach(() => {
  mocks.favorites = { data: { favorites: [], unreadable: [] } };
});

describe('EntryForm', () => {
  it('ajoute 60 g de flocons d’avoine au petit-déjeuner (critère 13.2)', async () => {
    const { onSubmit } = setup(ADD);
    expect(screen.getByRole('dialog', { name: 'Ajouter' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toBeChecked();
    await pickOats();
    expect(textbox('Quantité (g)')).toHaveValue('40');
    await replace('Quantité (g)', '60');
    expect(textbox('Énergie (kcal)')).toHaveValue('220');
    expect(textbox('Protéines (g)')).toHaveValue('8,1');
    expect(textbox('Lipides (g)')).toHaveValue('4,2');
    expect(textbox('Glucides (g)')).toHaveValue('35,4');
    expect(screen.getByText('220 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit).toHaveBeenCalledWith({
      meal: { id: 'id-1', eatenOn: TODAY, slot: 'breakfast', name: null, items: [OATS_60G] },
      favorite: null,
    });
  });
  it('mélange un aliment corrigé et une saisie rapide dans un même repas', async () => {
    const { onSubmit } = setup(ADD);
    await pickOats(); // 40 g : 147 kcal
    await replace('Protéines (g)', '10');
    await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
    expect(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 40\u00a0g, 147\u00a0kcal' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Saisie rapide' }));
    await userEvent.type(textbox('Nom'), 'Restaurant');
    await userEvent.type(textbox('Énergie (kcal)'), '850');
    await userEvent.type(textbox('Protéines (g)'), '40');
    await userEvent.type(textbox('Lipides (g)'), '35');
    await userEvent.type(textbox('Glucides (g)'), '90');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(screen.getByText('997 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit.mock.calls[0][0].meal.items).toEqual([
      {
        foodId: 'f-oats',
        label: 'Flocons d’avoine',
        quantityG: 40,
        values: { kcal: 147, protein: 10, fat: 2.8, carbs: 23.6 },
        overridden: ['protein'],
      },
      {
        foodId: null,
        label: 'Restaurant',
        quantityG: null,
        values: { kcal: 850, protein: 40, fat: 35, carbs: 90 },
        overridden: [],
      },
    ]);
  });
  it('refuse un repas vide', async () => {
    const { onSubmit } = setup(ADD);
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ajoute au moins un aliment ou une saisie rapide.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('adapte le bouton principal au moment choisi', async () => {
    setup(ADD);
    await userEvent.click(screen.getByRole('radio', { name: 'Dîner' }));
    expect(screen.getByRole('button', { name: 'Ajouter au dîner' })).toBeInTheDocument();
  });
  it('modifie un repas d’hier, ou le supprime', async () => {
    const lunch = meal('m1', 'lunch', [OATS_60G], { eatenOn: YESTERDAY });
    const { onSubmit, onDelete } = setup({ mode: 'edit', meal: lunch });
    expect(screen.getByRole('dialog', { name: 'Modifier le repas' })).toBeInTheDocument();
    expect(screen.getByText('Pour hier')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Déjeuner' })).toBeChecked();
    await userEvent.click(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 60\u00a0g, 220\u00a0kcal' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Plus 10\u00a0g' }));
    expect(screen.getByText('257 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(onSubmit.mock.calls[0][0].meal).toMatchObject({
      id: 'm1',
      eatenOn: YESTERDAY,
      slot: 'lunch',
      items: [{ quantityG: 70, values: { kcal: 257 } }],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer ce repas' }));
    expect(onDelete).toHaveBeenCalledWith(lunch);
  });
  it('ajoute un favori et reprend son moment sur un repas vide', async () => {
    mocks.favorites = {
      data: {
        favorites: [{ id: 'fav1', name: 'Bol du soir', defaultSlot: 'dinner', items: [OATS_60G] }],
        unreadable: [],
      },
    };
    setup({ mode: 'add', date: TODAY, slot: 'lunch' });
    await userEvent.click(screen.getByRole('tab', { name: 'Favoris' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Ajouter Bol du soir, 1 ligne, 220\u00a0kcal' }),
    );
    expect(screen.getByRole('radio', { name: 'Dîner' })).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 60\u00a0g, 220\u00a0kcal' }),
    ).toBeInTheDocument();
  });
  it('enregistre aussi le repas comme favori, nommé d’après ses aliments ou à la main', async () => {
    const { onSubmit } = setup(ADD);
    await pickOats();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Enregistrer comme favori' }));
    expect(textbox('Nom du favori')).toHaveAttribute('placeholder', 'Flocons d’avoine');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit.mock.calls[0][0].favorite).toMatchObject({
      name: 'Flocons d’avoine',
      defaultSlot: 'breakfast',
    });
    await userEvent.type(textbox('Nom du favori'), 'Mon bol');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit.mock.calls[1][0].favorite).toMatchObject({ name: 'Mon bol' });
  });
  it('se ferme avec le bouton Fermer', async () => {
    const { onClose } = setup(ADD);
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onClose).toHaveBeenCalled();
  });

  describe('focus et annonces', () => {
    const THREE = meal(
      'm3',
      'lunch',
      [OATS_60G, quickItem('Café au lait', 180), quickItem('Thé', 5)],
      {
        eatenOn: YESTERDAY,
      },
    );
    const editButton = (label: string, detail: string, kcal: number) =>
      screen.getByRole('button', { name: `Modifier ${label}, ${detail}, ${kcal}\u00a0kcal` });

    it('rend le focus à la ligne refermée avec « Terminé »', async () => {
      setup({ mode: 'edit', meal: THREE });
      await userEvent.click(editButton('Café au lait', 'Saisie rapide', 180));
      await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
      expect(editButton('Café au lait', 'Saisie rapide', 180)).toHaveFocus();
    });
    it('envoie le focus à la ligne suivante après « Retirer »', async () => {
      setup({ mode: 'edit', meal: THREE });
      await userEvent.click(editButton('Café au lait', 'Saisie rapide', 180));
      await userEvent.click(screen.getByRole('button', { name: 'Retirer Café au lait' }));
      expect(editButton('Thé', 'Saisie rapide', 5)).toHaveFocus();
    });
    it('envoie le focus à la ligne précédente quand la dernière est retirée', async () => {
      setup({ mode: 'edit', meal: THREE });
      await userEvent.click(editButton('Thé', 'Saisie rapide', 5));
      await userEvent.click(screen.getByRole('button', { name: 'Retirer Thé' }));
      expect(editButton('Café au lait', 'Saisie rapide', 180)).toHaveFocus();
    });
    it('envoie le focus au champ de recherche quand plus aucune ligne ne reste', async () => {
      setup({ mode: 'edit', meal: meal('m1', 'lunch', [OATS_60G], { eatenOn: YESTERDAY }) });
      await userEvent.click(editButton('Flocons d’avoine', '60\u00a0g', 220));
      await userEvent.click(screen.getByRole('button', { name: 'Retirer Flocons d’avoine' }));
      expect(screen.getByRole('searchbox', { name: 'Rechercher un aliment' })).toHaveFocus();
    });
    it('annonce l’ajout d’une saisie rapide sans quitter l’onglet', async () => {
      setup(ADD);
      await userEvent.click(screen.getByRole('tab', { name: 'Saisie rapide' }));
      await userEvent.type(textbox('Nom'), 'Restaurant');
      await userEvent.type(textbox('Énergie (kcal)'), '850');
      await userEvent.type(textbox('Protéines (g)'), '40');
      await userEvent.type(textbox('Lipides (g)'), '35');
      await userEvent.type(textbox('Glucides (g)'), '90');
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
      expect(screen.getByText('Ligne ajoutée au repas.')).toBeInTheDocument();
      expect(screen.getByRole('tabpanel')).toContainElement(document.activeElement as HTMLElement);
    });
    it('annonce l’ajout d’un favori sans quitter l’onglet', async () => {
      mocks.favorites = {
        data: {
          favorites: [
            { id: 'fav1', name: 'Duo', defaultSlot: null, items: [OATS_60G, quickItem('Thé', 5)] },
          ],
          unreadable: [],
        },
      };
      setup(ADD);
      await userEvent.click(screen.getByRole('tab', { name: 'Favoris' }));
      await userEvent.click(screen.getByRole('button', { name: /^Ajouter Duo/ }));
      expect(screen.getByText('Lignes ajoutées au repas.')).toBeInTheDocument();
      expect(screen.getByRole('tabpanel')).toContainElement(document.activeElement as HTMLElement);
    });
  });

  describe('revue de la tâche 15', () => {
    const THREE = meal(
      'm3',
      'lunch',
      [OATS_60G, quickItem('Café au lait', 180), quickItem('Thé', 5)],
      {
        eatenOn: YESTERDAY,
      },
    );

    async function fillQuick() {
      await userEvent.click(screen.getByRole('tab', { name: 'Saisie rapide' }));
      await userEvent.type(textbox('Nom'), 'Restaurant');
      await userEvent.type(textbox('Énergie (kcal)'), '850');
      await userEvent.type(textbox('Protéines (g)'), '40');
      await userEvent.type(textbox('Lipides (g)'), '35');
      await userEvent.type(textbox('Glucides (g)'), '90');
    }

    it('refuse d’enregistrer tant qu’une saisie rapide est en cours', async () => {
      const { onSubmit } = setup(ADD);
      await pickOats();
      await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
      await userEvent.click(screen.getByRole('tab', { name: 'Saisie rapide' }));
      await fillQuick();
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
      expect(onSubmit).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Ajoute ou efface la saisie rapide en cours.',
      );
    });
    it('enregistre normalement une fois la saisie rapide ajoutée', async () => {
      const { onSubmit } = setup(ADD);
      await pickOats();
      await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
      await fillQuick();
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][0].meal.items).toHaveLength(2);
    });
    it('enregistre le supplément saisi en saisie rapide', async () => {
      const { onSubmit } = setup(ADD, ['fiber']);
      await userEvent.click(screen.getByRole('tab', { name: 'Saisie rapide' }));
      await userEvent.type(textbox('Nom'), 'Restaurant');
      await userEvent.type(textbox('Énergie (kcal)'), '850');
      await userEvent.type(textbox('Fibres (g)'), '6');
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
      await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][0].meal.items[0].values.fiber).toBe(6);
    });
    it('annonce le changement de moment dû à un favori', async () => {
      mocks.favorites = {
        data: {
          favorites: [{ id: 'fav1', name: 'Bol', defaultSlot: 'dinner', items: [OATS_60G] }],
          unreadable: [],
        },
      };
      setup({ mode: 'add', date: TODAY, slot: 'lunch' });
      await userEvent.click(screen.getByRole('tab', { name: 'Favoris' }));
      await userEvent.click(screen.getByRole('button', { name: /^Ajouter Bol/ }));
      expect(screen.getByText('Ligne ajoutée au repas, moment : Dîner.')).toBeInTheDocument();
    });
    it('ré-annonce l’erreur à chaque tentative refusée', async () => {
      setup(ADD);
      const button = screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' });
      await userEvent.click(button);
      const first = screen.getByRole('alert');
      await userEvent.click(button);
      const second = screen.getByRole('alert');
      expect(second).toHaveTextContent('Ajoute au moins un aliment ou une saisie rapide.');
      expect(second).not.toBe(first);
    });
    it('envoie le focus à la ligne fermée la plus proche quand on retire une ligne fermée', async () => {
      setup({ mode: 'edit', meal: THREE });
      await userEvent.click(
        screen.getByRole('button', { name: 'Modifier Café au lait, Saisie rapide, 180\u00a0kcal' }),
      );
      // La voisine suivante (Thé) est fermée : retrait de la première ligne, ouverte ailleurs.
      await userEvent.click(screen.getByRole('button', { name: 'Retirer Flocons d’avoine' }));
      expect(
        screen.getByRole('button', { name: 'Modifier Thé, Saisie rapide, 5\u00a0kcal' }),
      ).toHaveFocus();
    });
    it('ne laisse pas le focus sur <body> si la seule voisine est la ligne ouverte', async () => {
      setup({ mode: 'edit', meal: meal('m2', 'lunch', [OATS_60G, quickItem('Thé', 5)]) });
      await userEvent.click(
        screen.getByRole('button', { name: 'Modifier Thé, Saisie rapide, 5\u00a0kcal' }),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Retirer Flocons d’avoine' }));
      expect(document.body).not.toHaveFocus();
      expect(screen.getByRole('searchbox', { name: 'Rechercher un aliment' })).toHaveFocus();
    });
    it('énonce les noms complets des macros dans le total', () => {
      setup({ mode: 'edit', meal: meal('m1', 'lunch', [OATS_60G], { eatenOn: YESTERDAY }) });
      const macros = screen.getByText(
        (_, element) =>
          element?.tagName === 'P' &&
          /Protéines.*8,1\u00a0g.*Lipides.*4,2\u00a0g.*Glucides.*35,4\u00a0g/.test(
            element.textContent ?? '',
          ),
      );
      // Les lettres abrégées sont masquées aux lecteurs d’écran.
      expect(macros.querySelectorAll('[aria-hidden]')).toHaveLength(3);
    });
  });

  describe('valeurs en erreur dans la ligne ouverte', () => {
    const SUBMIT = { name: 'Ajouter au petit-déjeuner' };

    it('refuse d’enregistrer un macro requis vidé, et garde le panneau ouvert', async () => {
      const { onSubmit, onClose } = setup(ADD);
      await pickOats();
      await userEvent.clear(textbox('Protéines (g)'));
      await userEvent.click(screen.getByRole('button', SUBMIT));
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent('Corrige les valeurs en rouge.');
      expect(screen.getByRole('dialog', { name: 'Ajouter' })).toBeInTheDocument();
    });
    it('refuse d’enregistrer une quantité à deux décimales, et ré-annonce le refus', async () => {
      const { onSubmit } = setup(ADD);
      await pickOats();
      await replace('Quantité (g)', '60,55');
      await userEvent.click(screen.getByRole('button', SUBMIT));
      const first = screen.getByRole('alert');
      expect(first).toHaveTextContent('Corrige les valeurs en rouge.');
      await userEvent.click(screen.getByRole('button', SUBMIT));
      expect(screen.getByRole('alert')).not.toBe(first);
      expect(onSubmit).not.toHaveBeenCalled();
    });
    it('enregistre la valeur corrigée', async () => {
      const { onSubmit } = setup(ADD);
      await pickOats();
      await replace('Quantité (g)', '60,55');
      await userEvent.click(screen.getByRole('button', SUBMIT));
      await userEvent.type(textbox('Quantité (g)'), '{Backspace}');
      await userEvent.click(screen.getByRole('button', SUBMIT));
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][0].meal.items[0]).toMatchObject({ quantityG: 60.5 });
      expect(screen.queryByRole('alert')).toBeNull();
    });
    it('oublie le texte invalide quand la ligne se referme : la valeur gardée s’enregistre', async () => {
      const { onSubmit } = setup(ADD);
      await pickOats();
      await userEvent.clear(textbox('Protéines (g)'));
      await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
      expect(
        screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 40\u00a0g, 147\u00a0kcal' }),
      ).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', SUBMIT));
      expect(onSubmit).toHaveBeenCalledTimes(1);
      expect(onSubmit.mock.calls[0][0].meal.items[0].values.protein).toBe(5.4);
    });
  });
});

import { describe, expect, it } from 'vitest';
import {
  CATEGORY_LABELS,
  FOOD_CATEGORIES,
  isFoodCategory,
  normalizeSearch,
  searchFoods,
  type Food,
} from './foods';

function food(name: string, extra: Partial<Food> = {}): Food {
  return {
    id: name,
    name,
    category: 'divers',
    per100g: { kcal: 100, protein: 1, fat: 1, carbs: 1 },
    defaultPortionG: null,
    archived: false,
    ...extra,
  };
}

const names = (foods: Food[]) => foods.map((f) => f.name);

describe('catégories', () => {
  it('ont toutes un libellé français', () => {
    expect(FOOD_CATEGORIES).toHaveLength(8);
    for (const category of FOOD_CATEGORIES) expect(CATEGORY_LABELS[category]).not.toBe('');
  });
  it('isFoodCategory reconnaît les catégories de la base', () => {
    expect(isFoodCategory('matieres_grasses')).toBe(true);
    expect(isFoodCategory('boissons')).toBe(false);
  });
});

describe('normalizeSearch', () => {
  it('retire casse, accents, ligatures, ponctuation et espaces superflus', () => {
    expect(normalizeSearch('  Œuf   ENTIER ')).toBe('oeuf entier');
    expect(normalizeSearch('Pâtes complètes')).toBe('pates completes');
    expect(normalizeSearch('Flocons d’avoine')).toBe('flocons d avoine');
    expect(normalizeSearch("Pomme de terre cuite à l'eau")).toBe('pomme de terre cuite a l eau');
    expect(normalizeSearch('Bœuf haché 5 % MG')).toBe('boeuf hache 5 % mg');
  });
  it('détache le « % » des chiffres', () => {
    expect(normalizeSearch('70%')).toBe('70 %');
  });
  it('décompose les ligatures de compatibilité', () => {
    expect(normalizeSearch('ﬁlet')).toBe('filet');
  });
});

describe('searchFoods', () => {
  const FOODS = [
    food('Œuf entier'),
    food('Pâtes cuites'),
    food('Riz blanc cuit'),
    food('Riz complet cuit'),
    food('Compote de pommes'),
    food('Pomme'),
    food('Pommes de terre'),
    food('Flocons d’avoine'),
    food('Ancien aliment', { archived: true }),
  ];

  it('ne propose rien pour une recherche vide', () => {
    expect(searchFoods(FOODS, '   ')).toEqual([]);
  });
  it('ignore accents et ligatures', () => {
    expect(names(searchFoods(FOODS, 'oeuf'))).toEqual(['Œuf entier']);
    expect(names(searchFoods(FOODS, 'PATES'))).toEqual(['Pâtes cuites']);
  });
  it('exige tous les mots, dans n’importe quel ordre', () => {
    expect(names(searchFoods(FOODS, 'cuit riz'))).toEqual(['Riz blanc cuit', 'Riz complet cuit']);
    expect(names(searchFoods(FOODS, 'flocons d’av'))).toEqual(['Flocons d’avoine']);
  });
  it('place d’abord les noms qui commencent par la recherche, puis l’ordre alphabétique', () => {
    expect(names(searchFoods(FOODS, 'pomme'))).toEqual([
      'Pomme',
      'Pommes de terre',
      'Compote de pommes',
    ]);
  });
  it('trouve « 70 % » même tapé « 70% »', () => {
    expect(names(searchFoods([food('Chocolat noir 70 %')], 'chocolat 70%'))).toEqual([
      'Chocolat noir 70 %',
    ]);
  });
  it('écarte les aliments archivés', () => {
    expect(searchFoods(FOODS, 'ancien')).toEqual([]);
  });
});

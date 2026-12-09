import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createFavoritesRepo, toFavorite } from './favoritesRepo';

const ITEM = {
  food_id: 'oats',
  label: 'Flocons d’avoine',
  quantity_g: 60,
  kcal: 220,
  protein: 8.1,
  fat: 4.2,
  carbs: 35.4,
  overridden: [],
};
const ROW = {
  id: 'fav1',
  user_id: 'u1',
  name: 'Petit-déj du matin',
  default_slot: 'breakfast',
  items: [ITEM],
  created_at: '2026-12-09T07:30:00+00:00',
};

describe('toFavorite', () => {
  it('convertit un favori ; les suppléments absents valent null', () => {
    expect(toFavorite(ROW)).toEqual({
      id: 'fav1',
      name: 'Petit-déj du matin',
      defaultSlot: 'breakfast',
      items: [
        {
          foodId: 'oats',
          label: 'Flocons d’avoine',
          quantityG: 60,
          values: {
            kcal: 220,
            protein: 8.1,
            fat: 4.2,
            carbs: 35.4,
            fiber: null,
            sugars: null,
            salt: null,
            sat_fat: null,
          },
          overridden: [],
        },
      ],
    });
  });
  it('accepte un favori sans moment par défaut', () => {
    expect(toFavorite({ ...ROW, default_slot: null }).defaultSlot).toBeNull();
  });
  it('refuse des lignes mal formées ou un moment inconnu', () => {
    expect(() => toFavorite({ ...ROW, items: [{ ...ITEM, kcal: 'beaucoup' }] })).toThrow(DataError);
    expect(() => toFavorite({ ...ROW, items: { not: 'an array' } })).toThrow(DataError);
    expect(() => toFavorite({ ...ROW, default_slot: 'brunch' })).toThrow(DataError);
  });
});

describe('favoritesRepo', () => {
  it('liste les favoris par nom', async () => {
    const query = fakeQuery({ data: [ROW], error: null });
    const { client, from } = fakeTableClient(query);
    const favorites = await createFavoritesRepo(client).list();
    expect(from).toHaveBeenCalledWith('favorite_meals');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['order', ['name']],
    ]);
    expect(favorites[0].name).toBe('Petit-déj du matin');
  });
  it('crée un favori au format des lignes de repas', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client } = fakeTableClient(query);
    const created = await createFavoritesRepo(client).create({
      name: '  Petit-déj du matin ',
      defaultSlot: 'breakfast',
      items: toFavorite(ROW).items,
    });
    expect(query.calls).toEqual([
      [
        'insert',
        [
          {
            name: 'Petit-déj du matin',
            default_slot: 'breakfast',
            items: [{ ...ITEM, fiber: null, sugars: null, salt: null, sat_fat: null }],
          },
        ],
      ],
      ['select', []],
      ['single', []],
    ]);
    expect(created.id).toBe('fav1');
  });
  it('lève une DataError si la création échoue', async () => {
    const { client } = fakeTableClient(
      fakeQuery({ data: null, error: { code: '23503', message: 'x' } }),
    );
    await expect(
      createFavoritesRepo(client).create({ name: 'x', defaultSlot: null, items: [] }),
    ).rejects.toBeInstanceOf(DataError);
  });
});

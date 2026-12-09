import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createFoodsRepo, toFood } from './foodsRepo';

const ROW = {
  id: 'f1',
  user_id: 'u1',
  name: 'Flocons d’avoine',
  category: 'feculents',
  kcal: 367,
  protein: 13.5,
  fat: 7,
  carbs: 59,
  fiber: 10,
  sugars: 1.1,
  salt: 0,
  sat_fat: 1.3,
  default_portion_g: 40,
  archived: false,
  created_at: '2026-12-08T10:00:00+00:00',
};

describe('toFood', () => {
  it('convertit une ligne en aliment du domaine', () => {
    expect(toFood(ROW)).toEqual({
      id: 'f1',
      name: 'Flocons d’avoine',
      category: 'feculents',
      per100g: {
        kcal: 367,
        protein: 13.5,
        fat: 7,
        carbs: 59,
        fiber: 10,
        sugars: 1.1,
        salt: 0,
        sat_fat: 1.3,
      },
      defaultPortionG: 40,
      archived: false,
    });
  });
  it('refuse une catégorie inconnue', () => {
    expect(() => toFood({ ...ROW, category: 'boissons' })).toThrow(DataError);
  });
});

describe('foodsRepo.list', () => {
  it('liste tous les aliments, archivés compris, par nom', async () => {
    const query = fakeQuery({ data: [ROW, { ...ROW, id: 'f2', archived: true }], error: null });
    const { client, from } = fakeTableClient(query);
    const foods = await createFoodsRepo(client).list();
    expect(from).toHaveBeenCalledWith('foods');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['order', ['name']],
    ]);
    expect(foods.map((f) => f.archived)).toEqual([false, true]);
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createFoodsRepo(client).list()).rejects.toBeInstanceOf(DataError);
  });
});

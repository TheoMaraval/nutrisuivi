import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeRpcClient, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createFoodsRepo, toFood, type FoodInput } from './foodsRepo';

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

const INPUT: FoodInput = {
  name: '  Skyr  ',
  category: 'laitiers',
  per100g: { kcal: 57.4, protein: 10.04, fat: 0.2, carbs: 3.6, fiber: null },
  defaultPortionG: 150,
};
const COLUMNS = {
  name: 'Skyr',
  category: 'laitiers',
  kcal: 57,
  protein: 10,
  fat: 0.2,
  carbs: 3.6,
  fiber: null,
  sugars: null,
  salt: null,
  sat_fat: null,
  default_portion_g: 150,
};

describe('foodsRepo.create', () => {
  it('insère l’aliment, nom nettoyé et valeurs arrondies comme en base', async () => {
    const query = fakeQuery({ data: { ...ROW, category: 'laitiers' }, error: null });
    const { client, from } = fakeTableClient(query);
    await createFoodsRepo(client).create(INPUT);
    expect(from).toHaveBeenCalledWith('foods');
    expect(query.calls).toEqual([
      ['insert', [COLUMNS]],
      ['select', []],
      ['single', []],
    ]);
  });
});
describe('foodsRepo.update', () => {
  it('modifie cet aliment', async () => {
    const query = fakeQuery({ data: { ...ROW, category: 'laitiers' }, error: null });
    const { client } = fakeTableClient(query);
    await createFoodsRepo(client).update('f1', INPUT);
    expect(query.calls).toEqual([
      ['update', [COLUMNS]],
      ['eq', ['id', 'f1']],
      ['select', []],
      ['single', []],
    ]);
  });
});
describe('foodsRepo.setArchived', () => {
  it('archive ou désarchive', async () => {
    const query = fakeQuery({ data: { ...ROW, archived: true }, error: null });
    const { client } = fakeTableClient(query);
    const food = await createFoodsRepo(client).setArchived('f1', true);
    expect(query.calls[0]).toEqual(['update', [{ archived: true }]]);
    expect(query.calls[1]).toEqual(['eq', ['id', 'f1']]);
    expect(food.archived).toBe(true);
  });
});
describe('foodsRepo.remove', () => {
  it.each(['archived', 'deleted'] as const)('renvoie « %s »', async (result) => {
    const query = fakeQuery({ data: result, error: null });
    const { client, rpc } = fakeRpcClient(query);
    expect(await createFoodsRepo(client).remove('f1')).toBe(result);
    expect(rpc).toHaveBeenCalledWith('delete_food', { p_id: 'f1' });
  });
  it('refuse une réponse inattendue', async () => {
    const { client } = fakeRpcClient(fakeQuery({ data: 'oops', error: null }));
    await expect(createFoodsRepo(client).remove('f1')).rejects.toBeInstanceOf(DataError);
  });
  it('lève une DataError si la fonction échoue', async () => {
    const { client } = fakeRpcClient(
      fakeQuery({ data: null, error: { code: 'P0002', message: 'x' } }),
    );
    await expect(createFoodsRepo(client).remove('f1')).rejects.toBeInstanceOf(DataError);
  });
});

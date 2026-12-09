import { describe, expect, it } from 'vitest';
import type { MealInput } from '../domain/meals';
import { fakeQuery, fakeRpcClient, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createMealsRepo, toMeal } from './mealsRepo';

const ITEM_ROW = {
  id: 'i1',
  meal_id: 'm1',
  user_id: 'u1',
  food_id: 'oats',
  label: 'Flocons d’avoine',
  quantity_g: 60,
  kcal: 220,
  protein: 8.1,
  fat: 4.2,
  carbs: 35.4,
  fiber: 6,
  sugars: null,
  salt: null,
  sat_fat: null,
  overridden: ['kcal', 'sodium'],
  position: 1,
  created_at: '2026-12-09T07:30:00+00:00',
};
const QUICK_ROW = {
  ...ITEM_ROW,
  id: 'i0',
  food_id: null,
  label: 'Café',
  quantity_g: null,
  kcal: 5,
  protein: 0.3,
  fat: 0,
  carbs: 0.5,
  fiber: null,
  overridden: [],
  position: 0,
};
const MEAL_ROW = {
  id: 'm1',
  user_id: 'u1',
  eaten_on: '2026-12-09',
  slot: 'breakfast',
  name: null,
  created_at: '2026-12-09T07:30:00+00:00',
  meal_items: [ITEM_ROW, QUICK_ROW],
};

describe('toMeal', () => {
  it('convertit un repas et ses lignes, dans l’ordre des positions', () => {
    const meal = toMeal(MEAL_ROW);
    expect(meal).toMatchObject({
      id: 'm1',
      eatenOn: '2026-12-09',
      slot: 'breakfast',
      name: null,
      createdAt: '2026-12-09T07:30:00+00:00',
    });
    expect(meal.items.map((i) => i.label)).toEqual(['Café', 'Flocons d’avoine']);
    expect(meal.items[1]).toMatchObject({ foodId: 'oats', quantityG: 60, overridden: ['kcal'] });
    expect(meal.items[1].values).toMatchObject({ kcal: 220, fiber: 6, sugars: null });
  });
  it('refuse un moment ou une date invalides', () => {
    expect(() => toMeal({ ...MEAL_ROW, slot: 'brunch' })).toThrow(DataError);
    expect(() => toMeal({ ...MEAL_ROW, eaten_on: '2026-02-30' })).toThrow(DataError);
  });
});

describe('mealsRepo.listBetween', () => {
  it('lit les repas d’une période avec leurs lignes', async () => {
    const query = fakeQuery({ data: [MEAL_ROW], error: null });
    const { client, from } = fakeTableClient(query);
    const meals = await createMealsRepo(client).listBetween('2026-12-07', '2026-12-13');
    expect(from).toHaveBeenCalledWith('meals');
    expect(query.calls).toEqual([
      ['select', ['*, meal_items(*)']],
      ['gte', ['eaten_on', '2026-12-07']],
      ['lte', ['eaten_on', '2026-12-13']],
      ['order', ['eaten_on']],
      ['order', ['created_at']],
    ]);
    expect(meals).toHaveLength(1);
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(
      createMealsRepo(client).listBetween('2026-12-07', '2026-12-13'),
    ).rejects.toBeInstanceOf(DataError);
  });
});

describe('mealsRepo.save', () => {
  const MEAL: MealInput = {
    id: 'm1',
    eatenOn: '2026-12-09',
    slot: 'breakfast',
    name: null,
    items: [
      {
        foodId: 'oats',
        label: 'Flocons d’avoine',
        quantityG: 60,
        values: { kcal: 220.4, protein: 8.12, fat: 4.2, carbs: 35.4 },
        overridden: ['kcal'],
      },
    ],
  };
  it('enregistre le repas et ses lignes en un seul appel à save_meal', async () => {
    const { client, rpc } = fakeRpcClient(fakeQuery({ data: 'm1', error: null }));
    await createMealsRepo(client).save(MEAL);
    expect(rpc).toHaveBeenCalledWith('save_meal', {
      p_id: 'm1',
      p_eaten_on: '2026-12-09',
      p_slot: 'breakfast',
      p_items: [
        {
          food_id: 'oats',
          label: 'Flocons d’avoine',
          quantity_g: 60,
          kcal: 220,
          protein: 8.1,
          fat: 4.2,
          carbs: 35.4,
          fiber: null,
          sugars: null,
          salt: null,
          sat_fat: null,
          overridden: ['kcal'],
        },
      ],
      p_name: undefined,
    });
  });
  it('transmet le nom du repas s’il existe', async () => {
    const { client, rpc } = fakeRpcClient(fakeQuery({ data: 'm1', error: null }));
    await createMealsRepo(client).save({ ...MEAL, name: 'Brunch' });
    expect(rpc).toHaveBeenCalledWith('save_meal', expect.objectContaining({ p_name: 'Brunch' }));
  });
  it('lève une DataError si l’enregistrement échoue', async () => {
    const { client } = fakeRpcClient(
      fakeQuery({ data: null, error: { message: 'Failed to fetch' } }),
    );
    await expect(createMealsRepo(client).save(MEAL)).rejects.toThrow(
      'Connexion impossible. Vérifie ton réseau.',
    );
  });
});

describe('mealsRepo.remove', () => {
  it('supprime le repas (ses lignes suivent en cascade)', async () => {
    const query = fakeQuery({ data: null, error: null });
    const { client, from } = fakeTableClient(query);
    await createMealsRepo(client).remove('m1');
    expect(from).toHaveBeenCalledWith('meals');
    expect(query.calls).toEqual([
      ['delete', []],
      ['eq', ['id', 'm1']],
    ]);
  });
  it('lève une DataError si la suppression échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createMealsRepo(client).remove('m1')).rejects.toBeInstanceOf(DataError);
  });
});

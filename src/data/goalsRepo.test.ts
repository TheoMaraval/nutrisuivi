import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createGoalsRepo, toGoal } from './goalsRepo';

const ROW = {
  id: 'g1',
  user_id: 'u1',
  effective_from: '2026-12-08',
  kcal: 1650,
  protein: 100,
  fat: 55,
  carbs: 180,
  fiber: 30,
  sugars: null,
  salt: null,
  sat_fat: null,
  created_at: '2026-12-08T10:00:00+00:00',
};

describe('toGoal', () => {
  it('convertit une ligne en objectif du domaine', () => {
    expect(toGoal(ROW)).toEqual({
      effectiveFrom: '2026-12-08',
      values: {
        kcal: 1650,
        protein: 100,
        fat: 55,
        carbs: 180,
        fiber: 30,
        sugars: null,
        salt: null,
        sat_fat: null,
      },
    });
  });
  it('traite un supplément à 0 comme absent', () => {
    const goal = toGoal({ ...ROW, fiber: 0, sugars: 0, salt: 4 });
    expect(goal.values).toEqual(expect.objectContaining({ fiber: null, sugars: null, salt: 4 }));
  });
  it('refuse une date d’effet invalide', () => {
    expect(() => toGoal({ ...ROW, effective_from: '2026-02-30' })).toThrow(DataError);
  });
});

describe('goalsRepo.list', () => {
  it('liste les objectifs par date d’effet croissante', async () => {
    const query = fakeQuery({ data: [ROW], error: null });
    const { client, from } = fakeTableClient(query);
    const goals = await createGoalsRepo(client).list();
    expect(from).toHaveBeenCalledWith('goals');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['order', ['effective_from']],
    ]);
    expect(goals).toHaveLength(1);
    expect(goals[0].values.kcal).toBe(1650);
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createGoalsRepo(client).list()).rejects.toBeInstanceOf(DataError);
  });
});

describe('goalsRepo.save', () => {
  it('enregistre l’objectif du jour (arrondi) en remplaçant celui de la même date', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client } = fakeTableClient(query);
    const saved = await createGoalsRepo(client).save('2026-12-08', {
      kcal: 1650.4,
      protein: 100.04,
      fat: 55,
      carbs: 180,
      fiber: 30,
    });
    expect(query.calls).toEqual([
      [
        'upsert',
        [
          {
            effective_from: '2026-12-08',
            kcal: 1650,
            protein: 100,
            fat: 55,
            carbs: 180,
            fiber: 30,
            sugars: null,
            salt: null,
            sat_fat: null,
          },
          { onConflict: 'user_id,effective_from' },
        ],
      ],
      ['select', []],
      ['single', []],
    ]);
    expect(saved.effectiveFrom).toBe('2026-12-08');
  });
  it('refuse une date invalide sans appeler Supabase', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client, from } = fakeTableClient(query);
    await expect(
      createGoalsRepo(client).save('08/12/2026', { kcal: 1, protein: 1, fat: 1, carbs: 1 }),
    ).rejects.toBeInstanceOf(RangeError);
    expect(from).not.toHaveBeenCalled();
  });
});

describe('goalsRepo.remove', () => {
  it('supprime l’objectif de cette date d’effet', async () => {
    const query = fakeQuery({ data: null, error: null });
    const { client, from } = fakeTableClient(query);
    await createGoalsRepo(client).remove('2026-12-08');
    expect(from).toHaveBeenCalledWith('goals');
    expect(query.calls).toEqual([
      ['delete', []],
      ['eq', ['effective_from', '2026-12-08']],
    ]);
  });
  it('refuse une date invalide sans appeler la base', async () => {
    const { client, from } = fakeTableClient(fakeQuery({ data: null, error: null }));
    await expect(createGoalsRepo(client).remove('2026-02-30')).rejects.toBeInstanceOf(RangeError);
    expect(from).not.toHaveBeenCalled();
  });
  it('lève une DataError si la suppression échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createGoalsRepo(client).remove('2026-12-08')).rejects.toBeInstanceOf(DataError);
  });
});

import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeRpcClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createSummariesRepo, toDayTotals } from './summariesRepo';

const ROW = {
  day: '2026-12-08',
  kcal: 1650,
  protein: 100.5,
  fat: 55,
  carbs: 180,
  fiber: 0,
  sugars: 12.3,
  salt: 0,
  sat_fat: 0,
  entries_count: 4,
};

describe('toDayTotals', () => {
  it('convertit une ligne de daily_summaries', () => {
    expect(toDayTotals(ROW)).toEqual({
      day: '2026-12-08',
      totals: {
        kcal: 1650,
        protein: 100.5,
        fat: 55,
        carbs: 180,
        fiber: 0,
        sugars: 12.3,
        salt: 0,
        sat_fat: 0,
      },
      entriesCount: 4,
    });
  });
  it('accepte un numeric renvoyé en chaîne', () => {
    expect(toDayTotals({ ...ROW, protein: '100.5' as unknown as number }).totals.protein).toBe(
      100.5,
    );
  });
  it('refuse un jour invalide', () => {
    expect(() => toDayTotals({ ...ROW, day: '2026-13-01' })).toThrow(DataError);
  });
});

describe('summariesRepo', () => {
  it('appelle daily_summaries sur la période', async () => {
    const query = fakeQuery({ data: [ROW], error: null });
    const { client, rpc } = fakeRpcClient(query);
    const result = await createSummariesRepo(client).listBetween('2026-12-01', '2026-12-31');
    expect(rpc).toHaveBeenCalledWith('daily_summaries', {
      p_from: '2026-12-01',
      p_to: '2026-12-31',
    });
    expect(result).toEqual([toDayTotals(ROW)]);
  });
  it('transforme une erreur en DataError', async () => {
    const query = fakeQuery({ data: null, error: { message: 'boom' } });
    const { client } = fakeRpcClient(query);
    await expect(
      createSummariesRepo(client).listBetween('2026-12-01', '2026-12-31'),
    ).rejects.toBeInstanceOf(DataError);
  });
});

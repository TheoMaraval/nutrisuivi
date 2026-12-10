import { describe, expect, it, vi } from 'vitest';
import type { AppSupabaseClient } from './supabaseClient';
import { fakeQuery } from '../test/fakeSupabase';
import { createAccountRepo } from './accountRepo';
import { DataError } from './errors';

function fakeClient(pages: Record<string, unknown[][]>) {
  const queries: Record<string, Array<ReturnType<typeof fakeQuery>>> = {};
  const from = vi.fn((table: string) => {
    const query = fakeQuery({ data: pages[table]?.shift() ?? [], error: null });
    (queries[table] ??= []).push(query);
    return query.builder;
  });
  const rpc = vi.fn(() => fakeQuery({ data: null, error: null }).builder);
  const signOut = vi.fn().mockResolvedValue({ error: null });
  const client = { from, rpc, auth: { signOut } } as unknown as AppSupabaseClient;
  return { client, from, rpc, signOut, queries };
}

describe('accountRepo.exportData', () => {
  it('lit les six tables, triées par clé', async () => {
    const { client, from, queries } = fakeClient({});
    await createAccountRepo(client).exportData();
    expect(from.mock.calls.map(([table]) => table).sort()).toEqual([
      'favorite_meals',
      'foods',
      'goals',
      'meal_items',
      'meals',
      'profiles',
    ]);
    const order = (table: string) => queries[table][0].calls.find(([n]) => n === 'order')?.[1];
    expect(order('profiles')).toEqual(['user_id']);
    for (const table of ['goals', 'foods', 'meals', 'meal_items', 'favorite_meals']) {
      expect(order(table)).toEqual(['id']);
    }
  });
  it('pagine par clé jusqu’à une page vide, sans s’arrêter sur une page incomplète', async () => {
    const { client, queries } = fakeClient({
      profiles: [[{ user_id: 'u1' }]],
      meals: [[{ id: 'a' }, { id: 'b' }], [{ id: 'c' }], []],
    });
    const data = await createAccountRepo(client).exportData();
    expect(data.profile).toEqual({ user_id: 'u1' });
    expect(data.meals.map((m) => m.id)).toEqual(['a', 'b', 'c']);
    expect(data.goals).toEqual([]);
    const gt = (q: (typeof queries)['meals'][number]) => q.calls.find(([n]) => n === 'gt')?.[1];
    expect(queries.meals.map(gt)).toEqual([undefined, ['id', 'b'], ['id', 'c']]);
    expect(queries.meals[0].calls.find(([n]) => n === 'limit')?.[1]).toEqual([1000]);
    expect(queries.profiles.map(gt)).toEqual([undefined, ['user_id', 'u1']]);
  });
  it('profil absent : null', async () => {
    const { client } = fakeClient({});
    expect((await createAccountRepo(client).exportData()).profile).toBeNull();
  });
  it('lève une DataError si une lecture échoue', async () => {
    const from = vi.fn(() => fakeQuery({ data: null, error: { message: 'boom' } }).builder);
    const client = { from } as unknown as AppSupabaseClient;
    await expect(createAccountRepo(client).exportData()).rejects.toBeInstanceOf(DataError);
  });
});

describe('accountRepo.deleteAccount', () => {
  it('supprime le compte puis ferme la session locale', async () => {
    const { client, rpc, signOut } = fakeClient({});
    await createAccountRepo(client).deleteAccount();
    expect(rpc).toHaveBeenCalledWith('delete_my_account');
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
  it('ignore une erreur de fermeture de session : le compte est déjà supprimé', async () => {
    const { client, signOut } = fakeClient({});
    signOut.mockRejectedValue(new Error('réseau'));
    await expect(createAccountRepo(client).deleteAccount()).resolves.toBeUndefined();
  });
  it('échec : DataError, la session reste ouverte', async () => {
    const { client, rpc, signOut } = fakeClient({});
    rpc.mockReturnValue(fakeQuery({ data: null, error: { message: 'boom' } }).builder);
    await expect(createAccountRepo(client).deleteAccount()).rejects.toBeInstanceOf(DataError);
    expect(signOut).not.toHaveBeenCalled();
  });
});

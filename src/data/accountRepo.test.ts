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
  it('lit chaque table par pages de 1 000 lignes', async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ id: `m${i}` }));
    const { client, queries } = fakeClient({
      profiles: [[{ user_id: 'u1' }]],
      meals: [page, [{ id: 'last' }]],
    });
    const data = await createAccountRepo(client).exportData();
    expect(data.profile).toEqual({ user_id: 'u1' });
    expect(data.meals).toHaveLength(1001);
    expect(data.goals).toEqual([]);
    expect(queries.meals.map((q) => q.calls.find(([name]) => name === 'range')?.[1])).toEqual([
      [0, 999],
      [1000, 1999],
    ]);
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
  it('échec : DataError, la session reste ouverte', async () => {
    const { client, rpc, signOut } = fakeClient({});
    rpc.mockReturnValue(fakeQuery({ data: null, error: { message: 'boom' } }).builder);
    await expect(createAccountRepo(client).deleteAccount()).rejects.toBeInstanceOf(DataError);
    expect(signOut).not.toHaveBeenCalled();
  });
});

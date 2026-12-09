import { vi } from 'vitest';
import type { AppSupabaseClient } from '../data/supabaseClient';

export type QueryResult = {
  data: unknown;
  error: { code?: string; message: string; details?: string | null; hint?: string | null } | null;
};

/**
 * Faux constructeur de requête PostgREST : chaque méthode chaînée est enregistrée dans `calls`,
 * et `await` renvoie `result`.
 */
export function fakeQuery(result: QueryResult) {
  const calls: Array<[string, unknown[]]> = [];
  const builder: object = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'then') {
          return (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
            Promise.resolve(result).then(resolve, reject);
        }
        return (...args: unknown[]) => {
          calls.push([String(prop), args]);
          return builder;
        };
      },
    },
  );
  return { builder, calls };
}

/** Client dont `from(table)` renvoie toujours la même requête factice. */
export function fakeTableClient(query: ReturnType<typeof fakeQuery>) {
  const from = vi.fn(() => query.builder);
  return { client: { from } as unknown as AppSupabaseClient, from };
}

/** Client dont `rpc(fonction, arguments)` renvoie toujours la même requête factice. */
export function fakeRpcClient(query: ReturnType<typeof fakeQuery>) {
  const rpc = vi.fn(() => query.builder);
  return { client: { rpc } as unknown as AppSupabaseClient, rpc };
}

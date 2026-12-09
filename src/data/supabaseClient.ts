import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { readSupabaseEnv } from './env';

export type AppSupabaseClient = SupabaseClient<Database>;

let client: AppSupabaseClient | null = null;

/** Client unique, créé au premier appel : les tests n'en créent jamais. */
export function getSupabase(): AppSupabaseClient {
  if (!client) {
    const { url, publishableKey } = readSupabaseEnv(import.meta.env);
    client = createClient<Database>(url, publishableKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}

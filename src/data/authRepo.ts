import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { authErrorMessage, DataError, type AuthErrorLike } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

export interface Credentials {
  email: string;
  password: string;
}

export interface SignUpInput extends Credentials {
  displayName: string;
}

export type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;

const NO_SESSION_AFTER_SIGNUP =
  'Ton compte est créé, mais la confirmation par email est active : ouvre le lien reçu, puis connecte-toi.';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function fail(error: AuthErrorLike): never {
  throw new DataError(authErrorMessage(error), { cause: error });
}

export function createAuthRepo(client: AppSupabaseClient) {
  return {
    /** Les écouteurs ne doivent pas rappeler Supabase de façon synchrone (verrou interne). */
    onAuthChange(listener: AuthListener): () => void {
      const { data } = client.auth.onAuthStateChange(listener);
      return () => data.subscription.unsubscribe();
    },

    async signIn({ email, password }: Credentials): Promise<void> {
      const { error } = await client.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
      });
      if (error) fail(error);
    },

    /** Le consentement est exigé par le trigger `handle_new_user` : l'interface l'a déjà recueilli. */
    async signUp({ email, password, displayName }: SignUpInput): Promise<void> {
      const { data, error } = await client.auth.signUp({
        email: normalizeEmail(email),
        password,
        options: { data: { consent: true, display_name: displayName.trim() } },
      });
      if (error) fail(error);
      if (!data.session) throw new DataError(NO_SESSION_AFTER_SIGNUP);
    },

    async signOut(): Promise<void> {
      const { error } = await client.auth.signOut();
      if (error) fail(error);
    },

    async requestPasswordReset(email: string, redirectTo: string): Promise<void> {
      const { error } = await client.auth.resetPasswordForEmail(normalizeEmail(email), {
        redirectTo,
      });
      if (error) fail(error);
    },

    async updatePassword(password: string): Promise<void> {
      const { error } = await client.auth.updateUser({ password });
      if (error) fail(error);
    },
  };
}

export type AuthRepo = ReturnType<typeof createAuthRepo>;

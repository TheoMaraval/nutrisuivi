import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { MAX_NAME_LENGTH } from '../domain/limits';
import { authErrorMessage, DataError, type AuthErrorLike } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

/** Types de session exposés au reste de l'app : seul src/data dépend de @supabase/*. */
export type { AuthChangeEvent, Session };

export interface Credentials {
  email: string;
  password: string;
}

export interface SignUpInput extends Credentials {
  displayName: string;
}

export type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;

/** `confirmation-required` : compte créé, mais Supabase attend le clic sur le lien de l'email. */
export type SignUpResult = 'signed-in' | 'confirmation-required';

/** Lien d'email validé dans l'app : confirmation d'inscription ou réinitialisation du mot de passe. */
export type EmailLinkType = 'email' | 'recovery';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function fail(error: AuthErrorLike, context?: { signUp?: boolean }): never {
  throw new DataError(authErrorMessage(error, context), { cause: error });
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

    /**
     * Le consentement est exigé par le trigger `handle_new_user` : l'interface l'a déjà recueilli.
     * `redirectTo` : adresse de l'app où ramène le lien de confirmation (`{{ .RedirectTo }}`).
     */
    async signUp(
      { email, password, displayName }: SignUpInput,
      redirectTo: string,
    ): Promise<SignUpResult> {
      const name = displayName.trim();
      if (name.length > MAX_NAME_LENGTH) {
        throw new DataError(`Le prénom ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.`);
      }
      const { data, error } = await client.auth.signUp({
        email: normalizeEmail(email),
        password,
        options: { emailRedirectTo: redirectTo, data: { consent: true, display_name: name } },
      });
      if (error) fail(error, { signUp: true });
      return data.session ? 'signed-in' : 'confirmation-required';
    },

    async signOut(): Promise<void> {
      const { error } = await client.auth.signOut();
      if (!error) return;
      // Révocation côté serveur impossible (réseau…) : on garantit au moins la session locale.
      const local = await client.auth.signOut({ scope: 'local' });
      if (local.error) fail(local.error);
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

    /**
     * Valide un lien d'email (`token_hash`), sans code PKCE : marche dans n'importe quel navigateur.
     * Ouvre la session ; pour `recovery`, Supabase émet PASSWORD_RECOVERY, qu'AuthProvider
     * transforme en mode « nouveau mot de passe ».
     */
    async verifyEmailLink(tokenHash: string, type: EmailLinkType): Promise<void> {
      const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) fail(error);
    },
  };
}

export type AuthRepo = ReturnType<typeof createAuthRepo>;

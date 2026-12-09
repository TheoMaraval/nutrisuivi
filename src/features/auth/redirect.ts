/**
 * URL racine de l'app (avec le `base` Vite) : Supabase y renvoie après les liens d'email
 * (confirmation d'inscription et réinitialisation du mot de passe).
 */
export function appRootUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

/** URL racine de l'app (avec le `base` Vite) : Supabase y renvoie après le lien de réinitialisation. */
export function appRootUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}

/**
 * Seul point de journalisation de l'app (règle ESLint `no-console`) : le détail technique va
 * dans la console, jamais dans l'interface (spec §9).
 */
export function logError(error: unknown, context?: string): void {
  console.error(context ? `[NutriSuivi] ${context}` : '[NutriSuivi]', error);
}

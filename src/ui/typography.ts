/**
 * Espaces insécables de la typographie française (plan 7). Dans les chaînes, gabarits et textes
 * JSX, on écrit le caractère littéral. Quand l'insécable touche un retour à la ligne JSX, on écrit
 * `{NBSP}` (ou `{NNBSP}`) en expression : le compilateur JSX rogne les blancs de bord de ligne.
 */

/** Espace insécable (U+00A0) : entre un nombre et son unité (« 100 g », « 1 650 kcal »). */
export const NBSP = '\u00A0';
/** Espace fine insécable (U+202F) : avant « % » et à l'intérieur des guillemets « ». */
export const NNBSP = '\u202F';

import { formatNumber } from './format';

export interface AmountRules {
  /** Décimales autorisées : 0 pour les kcal, 1 pour les grammes (numeric(7,1)). */
  decimals: 0 | 1;
  max: number;
  /** Strictement positif (quantités). */
  positive?: boolean;
  /** Champ vide refusé. */
  required?: boolean;
}

export type ParsedAmount = { ok: true; value: number | null } | { ok: false; error: string };

/** Chiffres, puis éventuellement un séparateur et des décimales (le séparateur seul est toléré pendant la frappe). */
const DECIMAL = /^\d+([.,]\d*)?$/;
const INTEGER = /^\d+$/;
const ONE_DECIMAL = /^\d+([.,]\d?)?$/;

/** Lit un nombre saisi au clavier français, avec les mêmes messages que les autres formulaires. */
export function parseAmount(text: string, rules: AmountRules): ParsedAmount {
  const value = text.trim();
  if (value === '') {
    return rules.required ? { ok: false, error: 'Saisis une valeur.' } : { ok: true, value: null };
  }
  if (!DECIMAL.test(value)) return { ok: false, error: 'Nombre invalide.' };
  if (rules.decimals === 0 && !INTEGER.test(value)) {
    return { ok: false, error: 'Nombre entier attendu.' };
  }
  if (rules.decimals === 1 && !ONE_DECIMAL.test(value)) {
    return { ok: false, error: 'Une décimale maximum.' };
  }
  const amount = Number(value.replace(',', '.'));
  if (rules.positive && amount <= 0) return { ok: false, error: 'Doit être supérieur à 0.' };
  if (amount > rules.max) return { ok: false, error: `${formatNumber(rules.max)} maximum.` };
  return { ok: true, value: amount };
}

/** Texte d'un champ : virgule décimale, vide pour une valeur inconnue. */
export function amountToText(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',');
}

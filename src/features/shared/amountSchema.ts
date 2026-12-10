import { z } from 'zod';
import { parseAmount, type AmountRules } from '../../ui/numberInput';

/** Texte d'un champ → nombre, ou `null` s'il est vide ; mêmes messages que `NumberField`. */
export function amount(rules: AmountRules) {
  return z.string().transform((text, ctx) => {
    const parsed = parseAmount(text, rules);
    if (parsed.ok) return parsed.value;
    ctx.addIssue({ code: 'custom', message: parsed.error });
    return z.NEVER;
  });
}

/** Comme `amount`, mais le champ est obligatoire : la sortie est toujours un nombre. */
export function requiredAmount(rules: Omit<AmountRules, 'required'>) {
  return z.string().transform((text, ctx) => {
    const parsed = parseAmount(text, { ...rules, required: true });
    if (parsed.ok && parsed.value !== null) return parsed.value;
    ctx.addIssue({ code: 'custom', message: parsed.ok ? 'Saisis une valeur.' : parsed.error });
    return z.NEVER;
  });
}

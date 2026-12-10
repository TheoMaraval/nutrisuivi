import { describe, expect, it } from 'vitest';
import { formatNumber } from '../../ui/format';
import { EMPTY_QUICK_ENTRY, quickEntrySchema, readGrams } from './quickEntrySchema';

function parse(input: Partial<typeof EMPTY_QUICK_ENTRY>) {
  return quickEntrySchema.safeParse({ ...EMPTY_QUICK_ENTRY, ...input });
}

function messages(input: Partial<typeof EMPTY_QUICK_ENTRY>) {
  const result = parse(input);
  return result.success
    ? {}
    : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
}

describe('quickEntrySchema', () => {
  it('lit une saisie complète (critère 13.3)', () => {
    expect(
      parse({ label: ' Restaurant ', kcal: '850', protein: '40', fat: '35', carbs: '90' }).data,
    ).toEqual({
      label: 'Restaurant',
      values: { kcal: 850, protein: 40, fat: 35, carbs: 90 },
    });
  });
  it('calcule les kcal laissées vides et compte 0 g pour une macro vide', () => {
    expect(parse({ label: 'Barre', protein: '10', carbs: '20,5' }).data).toEqual({
      label: 'Barre',
      values: { kcal: 122, protein: 10, fat: 0, carbs: 20.5 },
    });
  });
  it('exige un nom et au moins une valeur', () => {
    expect(messages({})).toEqual({
      label: 'Donne un nom à cette saisie.',
      kcal: 'Renseigne au moins une valeur.',
    });
    expect(messages({ label: 'x'.repeat(81), kcal: '10' })).toEqual({
      label: '80 caractères maximum.',
    });
  });
  it('réutilise les messages des champs numériques', () => {
    expect(messages({ label: 'A', kcal: '12,5', protein: '8,55' })).toEqual({
      kcal: 'Nombre entier attendu.',
      protein: 'Une décimale maximum.',
    });
  });
  it('garde un supplément saisi, et laisse absent un supplément vide', () => {
    const parsed = parse({ label: 'Resto', kcal: '850', fiber: '6,5' });
    expect(parsed.data?.values).toEqual({ kcal: 850, protein: 0, fat: 0, carbs: 0, fiber: 6.5 });
    expect(parsed.data !== undefined && 'salt' in parsed.data.values).toBe(false);
  });
  it('un supplément seul ne suffit pas', () => {
    expect(messages({ label: 'X', fiber: '3' })).toEqual({
      kcal: 'Renseigne au moins une valeur.',
    });
  });
  it('refuse un supplément invalide', () => {
    expect(messages({ label: 'X', kcal: '100', salt: '1,25' })).toEqual({
      salt: 'Une décimale maximum.',
    });
  });
  it('refuse des kcal calculées au-delà de 9 999', () => {
    expect(messages({ label: 'A', fat: '1200' })).toEqual({
      kcal: `Plus de ${formatNumber(9999)}\u00a0kcal calculées : saisis les kcal.`,
    });
  });
});

describe('readGrams', () => {
  it('lit un champ de grammes, ou null s’il est vide ou invalide', () => {
    expect(readGrams('8,5')).toBe(8.5);
    expect(readGrams('')).toBeNull();
    expect(readGrams('abc')).toBeNull();
  });
});

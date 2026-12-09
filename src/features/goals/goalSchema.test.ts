import { describe, expect, it } from 'vitest';
import { DEFAULT_GOAL_INPUT, goalSchema } from './goalSchema';

function firstMessage(input: Record<string, string>) {
  const result = goalSchema.safeParse({ ...DEFAULT_GOAL_INPUT, ...input });
  return result.success ? null : result.error.issues[0].message;
}

describe('goalSchema', () => {
  it('convertit les valeurs par défaut en nombres', () => {
    expect(goalSchema.parse(DEFAULT_GOAL_INPUT)).toEqual({
      kcal: 1650,
      protein: 100,
      fat: 55,
      carbs: 180,
    });
  });
  it('accepte la virgule décimale française', () => {
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, protein: '100,5' }).protein).toBe(100.5);
  });
  it('exige chaque valeur', () => {
    expect(firstMessage({ protein: ' ' })).toBe('Saisis les protéines.');
  });
  it('exige des kcal entières', () => {
    expect(firstMessage({ kcal: '1650,5' })).toBe('Nombre entier attendu.');
  });
  it('refuse zéro, le texte et les valeurs démesurées', () => {
    expect(firstMessage({ fat: '0' })).toBe('Doit être supérieur à 0.');
    expect(firstMessage({ carbs: 'beaucoup' })).toBe('Nombre invalide.');
    expect(firstMessage({ kcal: '10000' })).toBe('9 999 maximum.');
  });
  it('refuse plus d’une décimale, qui violerait la base une fois arrondie', () => {
    expect(firstMessage({ protein: '0,04' })).toBe('Une décimale maximum.');
    expect(firstMessage({ carbs: '9999,96' })).toBe('Une décimale maximum.');
    expect(firstMessage({ fat: '55.25' })).toBe('Une décimale maximum.');
  });
  it('vérifie les bornes sur la valeur saisie', () => {
    expect(firstMessage({ protein: '0,0' })).toBe('Doit être supérieur à 0.');
    expect(firstMessage({ protein: '9999,9' })).toBe('9 999 maximum.');
    expect(firstMessage({ kcal: '0' })).toBe('Doit être supérieur à 0.');
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, protein: '0,1' }).protein).toBe(0.1);
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, carbs: '9999' }).carbs).toBe(9999);
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, kcal: ' 9999 ' }).kcal).toBe(9999);
  });
  it('refuse les écritures hexadécimales, exponentielles ou signées', () => {
    for (const value of ['0x10', '1e3', '-5', '+5', '1 000', '.5', '5.', 'Infinity']) {
      expect(firstMessage({ protein: value })).toBe('Nombre invalide.');
      expect(firstMessage({ kcal: value })).toBe('Nombre invalide.');
    }
  });
  it('refuse une décimale dans les kcal, même nulle', () => {
    expect(firstMessage({ kcal: '1650.0' })).toBe('Nombre entier attendu.');
  });
});

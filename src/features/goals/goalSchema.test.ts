import { describe, expect, it } from 'vitest';
import { formatNumber } from '../../ui/format';
import { MAX_NUTRIENT_VALUE } from '../../domain/limits';
import { DEFAULT_GOAL_INPUT, goalSchema, goalToInput } from './goalSchema';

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
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
  });
  it('accepte la virgule décimale française', () => {
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, protein: '100,5' }).protein).toBe(100.5);
  });
  it('exige chaque valeur', () => {
    expect(firstMessage({ protein: ' ' })).toBe('Saisis une valeur.');
  });
  it('exige des kcal entières', () => {
    expect(firstMessage({ kcal: '1650,5' })).toBe('Nombre entier attendu.');
  });
  it('refuse zéro, le texte et les valeurs démesurées', () => {
    expect(firstMessage({ fat: '0' })).toBe('Doit être supérieur à 0.');
    expect(firstMessage({ carbs: 'beaucoup' })).toBe('Nombre invalide.');
    expect(firstMessage({ kcal: '10000' })).toBe('9\u202f999 maximum.');
  });
  it('refuse plus d’une décimale, qui violerait la base une fois arrondie', () => {
    expect(firstMessage({ protein: '0,04' })).toBe('Une décimale maximum.');
    expect(firstMessage({ carbs: '9999,96' })).toBe('Une décimale maximum.');
    expect(firstMessage({ fat: '55.25' })).toBe('Une décimale maximum.');
  });
  it('vérifie les bornes sur la valeur saisie', () => {
    expect(firstMessage({ protein: '0,0' })).toBe('Doit être supérieur à 0.');
    expect(firstMessage({ protein: '9999,9' })).toBe('9\u202f999 maximum.');
    expect(firstMessage({ kcal: '0' })).toBe('Doit être supérieur à 0.');
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, protein: '0,1' }).protein).toBe(0.1);
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, carbs: '9999' }).carbs).toBe(9999);
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, kcal: ' 9999 ' }).kcal).toBe(9999);
  });
  it('refuse les écritures hexadécimales, exponentielles ou signées', () => {
    for (const value of ['0x10', '1e3', '-5', '+5', '1 000', '.5', 'Infinity']) {
      expect(firstMessage({ protein: value })).toBe('Nombre invalide.');
      expect(firstMessage({ kcal: value })).toBe('Nombre invalide.');
    }
  });
  it('accepte un séparateur décimal final, comme les autres champs', () => {
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, protein: '100,' }).protein).toBe(100);
  });
  it('refuse une décimale dans les kcal, même nulle', () => {
    expect(firstMessage({ kcal: '1650.0' })).toBe('Nombre entier attendu.');
  });
});

describe('goalSchema — suppléments', () => {
  const base = { kcal: '1650', protein: '100', fat: '55', carbs: '180' };

  it('un supplément vide ou absent vaut null', () => {
    const parsed = goalSchema.parse({ ...base, fiber: '' });
    expect(parsed).toEqual({
      kcal: 1650,
      protein: 100,
      fat: 55,
      carbs: 180,
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
  });
  it('accepte un supplément décimal à virgule', () => {
    expect(goalSchema.parse({ ...base, fiber: '30,5' }).fiber).toBe(30.5);
  });
  it.each([
    ['abc', 'Nombre invalide.'],
    ['1,25', 'Une décimale maximum.'],
    ['0', 'Doit être supérieur à 0.'],
    ['10000', `${formatNumber(MAX_NUTRIENT_VALUE)} maximum.`],
  ])('refuse « %s » pour un supplément', (fiber, message) => {
    const result = goalSchema.safeParse({ ...base, fiber });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ['fiber'], message });
  });
});

describe('goalToInput', () => {
  it('reprend les valeurs d’un objectif en texte de formulaire', () => {
    expect(
      goalToInput({ kcal: 1650, protein: 100, fat: 55.5, carbs: 180, fiber: 30, salt: null }),
    ).toEqual({
      kcal: '1650',
      protein: '100',
      fat: '55,5',
      carbs: '180',
      fiber: '30',
      sugars: '',
      salt: '',
      sat_fat: '',
    });
  });
  it('recopie toujours les quatre suppléments existants', () => {
    const values = { kcal: 1650, protein: 100, fat: 55, carbs: 180, fiber: 30, salt: 4 };
    expect(goalToInput(values)).toEqual(
      expect.objectContaining({ fiber: '30', salt: '4', sugars: '', sat_fat: '' }),
    );
  });
});

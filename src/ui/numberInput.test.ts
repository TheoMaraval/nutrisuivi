import { describe, expect, it } from 'vitest';
import { amountToText, parseAmount } from './numberInput';

const GRAMS = { decimals: 1, max: 9999 } as const;

describe('parseAmount', () => {
  it('lit la virgule ou le point, et accepte un séparateur final pendant la frappe', () => {
    expect(parseAmount('8,1', GRAMS)).toEqual({ ok: true, value: 8.1 });
    expect(parseAmount(' 8.1 ', GRAMS)).toEqual({ ok: true, value: 8.1 });
    expect(parseAmount('8,', GRAMS)).toEqual({ ok: true, value: 8 });
  });
  it('vide : null, ou erreur si la valeur est requise', () => {
    expect(parseAmount('', GRAMS)).toEqual({ ok: true, value: null });
    expect(parseAmount('  ', { ...GRAMS, required: true })).toEqual({
      ok: false,
      error: 'Saisis une valeur.',
    });
  });
  it('refuse signe, exposant, lettres et décimales en trop', () => {
    for (const text of ['-1', '1e3', 'abc', ',5', '0x10']) {
      expect(parseAmount(text, GRAMS)).toEqual({ ok: false, error: 'Nombre invalide.' });
    }
    expect(parseAmount('8,12', GRAMS)).toEqual({ ok: false, error: 'Une décimale maximum.' });
    expect(parseAmount('8,5', { decimals: 0, max: 9999 })).toEqual({
      ok: false,
      error: 'Nombre entier attendu.',
    });
  });
  it('applique les bornes', () => {
    expect(parseAmount('0', { ...GRAMS, positive: true })).toEqual({
      ok: false,
      error: 'Doit être supérieur à 0.',
    });
    expect(parseAmount('0', GRAMS)).toEqual({ ok: true, value: 0 });
    expect(parseAmount('10000', GRAMS)).toEqual({ ok: false, error: '9\u202f999 maximum.' });
  });
});

describe('amountToText', () => {
  it('écrit la virgule décimale, et rien pour une valeur inconnue', () => {
    expect(amountToText(8.1)).toBe('8,1');
    expect(amountToText(220)).toBe('220');
    expect(amountToText(null)).toBe('');
  });
});

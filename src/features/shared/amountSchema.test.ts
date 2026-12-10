import { describe, expect, it } from 'vitest';
import { amount, requiredAmount } from './amountSchema';

describe('amount', () => {
  const schema = amount({ decimals: 1, max: 100 });
  it('vide : null', () => {
    expect(schema.parse('')).toBeNull();
  });
  it('accepte la virgule', () => {
    expect(schema.parse('2,5')).toBe(2.5);
  });
  it('refuse un texte', () => {
    expect(schema.safeParse('x').error?.issues[0]?.message).toBe('Nombre invalide.');
  });
});

describe('requiredAmount', () => {
  const schema = requiredAmount({ decimals: 0, max: 100 });
  it('refuse un champ vide', () => {
    expect(schema.safeParse('').error?.issues[0]?.message).toBe('Saisis une valeur.');
  });
  it('accepte 0 sans positive', () => {
    expect(schema.parse('0')).toBe(0);
  });
  it('lit un nombre', () => {
    expect(schema.parse('12')).toBe(12);
  });
  it('relaie l’erreur de lecture', () => {
    expect(schema.safeParse('1,5').error?.issues[0]?.message).toBe('Nombre entier attendu.');
  });
});

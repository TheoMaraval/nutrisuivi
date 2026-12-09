import { describe, expect, it } from 'vitest';
import { formatNumber } from './numberFormat';

describe('formatNumber', () => {
  it('écrit les nombres en fr-FR : virgule décimale, espace fine insécable entre les milliers', () => {
    expect(formatNumber(8.1, 1)).toBe('8,1');
    expect(formatNumber(1650)).toBe('1\u202f650');
    expect(formatNumber(5000)).toBe('5\u202f000');
  });
  it('arrondit à l’unité par défaut', () => {
    expect(formatNumber(8.16)).toBe('8');
    expect(formatNumber(1707.5)).toBe('1\u202f708');
  });
});

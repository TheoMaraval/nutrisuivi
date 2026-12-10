import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('écrit l’en-tête puis une ligne par objet, en CRLF', () => {
    expect(toCsv([{ a: 1, b: 'x' }], ['a', 'b'])).toBe('a,b\r\n1,x\r\n');
  });
  it('écrit l’en-tête seul pour une table vide', () => {
    expect(toCsv([], ['a', 'b'])).toBe('a,b\r\n');
  });
  it('met entre guillemets et double les guillemets si besoin', () => {
    expect(toCsv([{ a: 'dit "oui", puis\nnon' }], ['a'])).toBe('a\r\n"dit ""oui"", puis\nnon"\r\n');
  });
  it('null et undefined donnent une cellule vide ; booléens et nombres en texte', () => {
    expect(toCsv([{ a: null, b: undefined, c: true, d: 10.5 }], ['a', 'b', 'c', 'd'])).toBe(
      'a,b,c,d\r\n,,true,10.5\r\n',
    );
  });
  it('tableaux et objets en JSON', () => {
    expect(toCsv([{ a: ['fiber', 'salt'], b: { x: 1 } }], ['a', 'b'])).toBe(
      'a,b\r\n"[""fiber"",""salt""]","{""x"":1}"\r\n',
    );
  });
});

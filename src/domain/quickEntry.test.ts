import { describe, expect, it } from 'vitest';
import { suggestKcal } from './quickEntry';

describe('suggestKcal', () => {
  it('applique 4 kcal/g pour P et G, 9 kcal/g pour L', () => {
    expect(suggestKcal({ protein: 40, fat: 35, carbs: 90 })).toBe(835);
  });
  it('compte les macros manquantes comme 0', () => {
    expect(suggestKcal({ protein: 10 })).toBe(40);
    expect(suggestKcal({ fat: 10 })).toBe(90);
    expect(suggestKcal({ carbs: 10 })).toBe(40);
  });
  it('arrondit à l’unité', () => {
    expect(suggestKcal({ protein: 1.1, fat: 1.1, carbs: 1.1 })).toBe(19);
  });
  it('ne suggère rien si aucune macro n’est renseignée', () => {
    expect(suggestKcal({})).toBeNull();
    expect(suggestKcal({ protein: null, fat: null, carbs: null })).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createProfileRepo, toProfile } from './profileRepo';

const ROW = {
  user_id: 'u1',
  display_name: 'Théo',
  tolerance_kcal_pct: 10,
  tolerance_macro_pct: 15,
  extra_nutrients: ['fiber', 'salt'],
  consented_at: '2026-12-08T10:00:00+00:00',
  created_at: '2026-12-08T10:00:00+00:00',
};

describe('toProfile', () => {
  it('convertit une ligne en profil du domaine', () => {
    expect(toProfile(ROW)).toEqual({
      userId: 'u1',
      displayName: 'Théo',
      tolerances: { kcalPct: 10, macroPct: 15 },
      extraNutrients: ['fiber', 'salt'],
      consentedAt: '2026-12-08T10:00:00+00:00',
    });
  });
  it('ignore un nutriment supplémentaire inconnu', () => {
    expect(toProfile({ ...ROW, extra_nutrients: ['fiber', 'vitamine_c'] }).extraNutrients).toEqual([
      'fiber',
    ]);
  });
});

describe('profileRepo.get', () => {
  it('lit le profil de l’utilisateur connecté', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client, from } = fakeTableClient(query);
    const profile = await createProfileRepo(client).get();
    expect(from).toHaveBeenCalledWith('profiles');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['single', []],
    ]);
    expect(profile.displayName).toBe('Théo');
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(
      fakeQuery({ data: null, error: { message: 'JWT expired' } }),
    );
    await expect(createProfileRepo(client).get()).rejects.toBeInstanceOf(DataError);
  });
});

describe('profileRepo.update', () => {
  it('enregistre tolérances et nutriments suivis de cet utilisateur', async () => {
    const query = fakeQuery({
      data: { ...ROW, tolerance_kcal_pct: 12, tolerance_macro_pct: 20, extra_nutrients: ['fiber'] },
      error: null,
    });
    const { client, from } = fakeTableClient(query);
    const profile = await createProfileRepo(client).update('u1', {
      tolerances: { kcalPct: 12, macroPct: 20 },
      extraNutrients: ['fiber'],
    });
    expect(from).toHaveBeenCalledWith('profiles');
    expect(query.calls).toEqual([
      ['update', [{ tolerance_kcal_pct: 12, tolerance_macro_pct: 20, extra_nutrients: ['fiber'] }]],
      ['eq', ['user_id', 'u1']],
      ['select', []],
      ['single', []],
    ]);
    expect(profile.tolerances).toEqual({ kcalPct: 12, macroPct: 20 });
    expect(profile.extraNutrients).toEqual(['fiber']);
  });
  it('n’envoie que les champs fournis', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client } = fakeTableClient(query);
    await createProfileRepo(client).update('u1', { extraNutrients: [] });
    expect(query.calls[0]).toEqual(['update', [{ extra_nutrients: [] }]]);
  });
  it('lève une DataError si l’enregistrement échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createProfileRepo(client).update('u1', {})).rejects.toBeInstanceOf(DataError);
  });
});

import { describe, expect, it } from 'vitest';
import {
  changePasswordSchema,
  forgotSchema,
  loginSchema,
  newPasswordSchema,
  signupSchema,
} from './schemas';

function messages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('schémas des formulaires de compte', () => {
  it('connexion : email nettoyé, champs obligatoires', () => {
    expect(loginSchema.parse({ email: '  a@b.fr ', password: 'x' })).toEqual({
      email: 'a@b.fr',
      password: 'x',
    });
    expect(messages(loginSchema.safeParse({ email: '', password: '' }))).toEqual([
      'Saisis ton email.',
      'Saisis ton mot de passe.',
    ]);
    expect(messages(loginSchema.safeParse({ email: 'pas-un-email', password: 'x' }))).toEqual([
      'Adresse email invalide.',
    ]);
  });
  it('inscription : mot de passe de 8 caractères et consentement obligatoire', () => {
    const valid = { displayName: ' Théo ', email: 'a@b.fr', password: '12345678', consent: true };
    expect(signupSchema.parse(valid).displayName).toBe('Théo');
    expect(messages(signupSchema.safeParse({ ...valid, password: '1234567' }))).toEqual([
      '8 caractères minimum.',
    ]);
    expect(messages(signupSchema.safeParse({ ...valid, consent: false }))).toEqual([
      'Ton consentement est nécessaire pour créer un compte.',
    ]);
    expect(messages(signupSchema.safeParse({ ...valid, displayName: 'x'.repeat(81) }))).toEqual([
      '80 caractères maximum.',
    ]);
  });
  it('nouveau mot de passe : confirmation identique', () => {
    expect(
      messages(newPasswordSchema.safeParse({ password: '12345678', confirm: '12345679' })),
    ).toEqual(['Les mots de passe ne correspondent pas.']);
    expect(newPasswordSchema.safeParse({ password: '12345678', confirm: '12345678' }).success).toBe(
      true,
    );
  });
  it('changement de mot de passe : actuel, nouveau, confirmation', () => {
    const valid = { current: 'ancien-mdp', password: 'nouveau-mdp', confirm: 'nouveau-mdp' };
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
    expect(messages(changePasswordSchema.safeParse({ ...valid, current: '' }))).toEqual([
      'Saisis ton mot de passe actuel.',
    ]);
    expect(
      messages(
        changePasswordSchema.safeParse({ ...valid, password: '1234567', confirm: '1234567' }),
      ),
    ).toEqual(['8 caractères minimum.']);
    expect(messages(changePasswordSchema.safeParse({ ...valid, confirm: 'autre-mdp-xx' }))).toEqual(
      ['Les mots de passe ne correspondent pas.'],
    );
    expect(
      messages(
        changePasswordSchema.safeParse({
          current: 'meme-mdp-1',
          password: 'meme-mdp-1',
          confirm: 'meme-mdp-1',
        }),
      ),
    ).toEqual(['Choisis un mot de passe différent de l’actuel.']);
  });
  it('mot de passe oublié : email valide', () => {
    expect(forgotSchema.safeParse({ email: 'a@b.fr' }).success).toBe(true);
    expect(messages(forgotSchema.safeParse({ email: 'a@' }))).toEqual(['Adresse email invalide.']);
  });
  it('mot de passe : 72 octets maximum, les lettres accentuées comptant double', () => {
    const valid = { displayName: '', email: 'a@b.fr', consent: true };
    const tooLong =
      'Mot de passe trop long : 72 octets maximum (une lettre accentuée en compte 2).';
    expect(signupSchema.safeParse({ ...valid, password: 'a'.repeat(72) }).success).toBe(true);
    expect(messages(signupSchema.safeParse({ ...valid, password: 'a'.repeat(73) }))).toEqual([
      tooLong,
    ]);
    // 36 « é » = 72 octets en UTF-8 ; 37 « é » = 74 octets pour seulement 37 caractères.
    expect(signupSchema.safeParse({ ...valid, password: 'é'.repeat(36) }).success).toBe(true);
    expect(messages(signupSchema.safeParse({ ...valid, password: 'é'.repeat(37) }))).toEqual([
      tooLong,
    ]);
    const password = 'é'.repeat(37);
    expect(messages(newPasswordSchema.safeParse({ password, confirm: password }))).toEqual([
      tooLong,
    ]);
  });
});

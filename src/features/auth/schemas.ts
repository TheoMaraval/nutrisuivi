import { z } from 'zod';
import { MAX_NAME_LENGTH } from '../../domain/limits';

const email = z
  .string()
  .trim()
  .min(1, 'Saisis ton email.')
  .pipe(z.email('Adresse email invalide.'));

/** Supabase Auth (bcrypt) limite le mot de passe à 72 octets en UTF-8, pas à 72 caractères. */
const MAX_PASSWORD_BYTES = 72;

const newPassword = z
  .string()
  .min(8, '8 caractères minimum.')
  .refine(
    (password) => new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES,
    'Mot de passe trop long : 72 octets maximum (une lettre accentuée en compte 2).',
  );

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Saisis ton mot de passe.'),
});

export const signupSchema = z.object({
  displayName: z.string().trim().max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
  email,
  password: newPassword,
  consent: z
    .boolean()
    .refine((value) => value, 'Ton consentement est nécessaire pour créer un compte.'),
});

export const forgotSchema = z.object({ email });

export const newPasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((values) => values.password === values.confirm, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirm'],
  });

export const changePasswordSchema = z
  .object({
    current: z.string().min(1, 'Saisis ton mot de passe actuel.'),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirm'],
  })
  .refine((values) => values.password !== values.current, {
    message: 'Choisis un mot de passe différent de l’actuel.',
    path: ['password'],
  });

export type LoginInput = z.input<typeof loginSchema>;
export type LoginOutput = z.output<typeof loginSchema>;
export type SignupInput = z.input<typeof signupSchema>;
export type SignupOutput = z.output<typeof signupSchema>;
export type ForgotInput = z.input<typeof forgotSchema>;
export type ForgotOutput = z.output<typeof forgotSchema>;
export type NewPasswordInput = z.input<typeof newPasswordSchema>;
export type NewPasswordOutput = z.output<typeof newPasswordSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
export type ChangePasswordOutput = z.output<typeof changePasswordSchema>;

import { z } from 'zod';

const email = z
  .string()
  .trim()
  .min(1, 'Saisis ton email.')
  .pipe(z.email('Adresse email invalide.'));

const newPassword = z.string().min(8, '8 caractères minimum.').max(72, '72 caractères maximum.');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Saisis ton mot de passe.'),
});

export const signupSchema = z.object({
  displayName: z.string().trim().max(80, '80 caractères maximum.'),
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

export type LoginInput = z.input<typeof loginSchema>;
export type LoginOutput = z.output<typeof loginSchema>;
export type SignupInput = z.input<typeof signupSchema>;
export type SignupOutput = z.output<typeof signupSchema>;
export type ForgotInput = z.input<typeof forgotSchema>;
export type ForgotOutput = z.output<typeof forgotSchema>;
export type NewPasswordInput = z.input<typeof newPasswordSchema>;
export type NewPasswordOutput = z.output<typeof newPasswordSchema>;

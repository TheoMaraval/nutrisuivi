import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { appRootUrl } from './redirect';
import { signupSchema, type SignupInput, type SignupOutput } from './schemas';

export function SignupPage() {
  const consentErrorId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput, unknown, SignupOutput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { displayName: '', email: '', password: '', consent: false },
  });

  // Confirmation d'email désactivée : la session s'ouvre et les gardes mènent à la suite.
  // Activée : le compte attend le clic sur le lien reçu.
  const onSubmit = handleSubmit(async ({ displayName, email, password }) => {
    setFormError(null);
    try {
      const result = await getRepos().auth.signUp({ displayName, email, password }, appRootUrl());
      setAwaitingConfirmation(result === 'confirmation-required');
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Crée ton compte en quelques secondes."
      footer={
        <p>
          Déjà un compte ?{' '}
          <Link to="/connexion" className={LINK_CLASS}>
            Se connecter
          </Link>
        </p>
      }
    >
      {awaitingConfirmation ? (
        <FormAlert tone="success">
          Compte créé. Ouvre le lien de confirmation reçu par email (sur cet appareil ou un autre),
          puis touche « Confirmer mon adresse ».
        </FormAlert>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <TextField
            label="Prénom (facultatif)"
            autoComplete="given-name"
            error={errors.displayName?.message}
            {...register('displayName')}
          />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            error={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label="Mot de passe"
            type="password"
            autoComplete="new-password"
            hint="8 caractères minimum"
            error={errors.password?.message}
            {...register('password')}
          />
          <div>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-5 shrink-0 accent-brand-to"
                aria-invalid={errors.consent ? true : undefined}
                aria-describedby={errors.consent ? consentErrorId : undefined}
                {...register('consent')}
              />
              <span>
                J’accepte que mes données nutritionnelles, qui sont des données de santé, soient
                conservées pour suivre mes objectifs.{' '}
                {/* Nouvel onglet : la saisie en cours n'est pas perdue. */}
                <Link to="/confidentialite" target="_blank" rel="noopener" className={LINK_CLASS}>
                  En savoir plus<span className="sr-only"> (nouvel onglet)</span>
                </Link>
              </span>
            </label>
            {errors.consent && (
              <p id={consentErrorId} className="mt-1 text-sm font-semibold text-status-bad-ink">
                {errors.consent.message}
              </p>
            )}
          </div>
          <Button type="submit" loading={isSubmitting}>
            Créer mon compte
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

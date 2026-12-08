import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { appRootUrl } from './redirect';
import { forgotSchema, type ForgotInput, type ForgotOutput } from './schemas';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotInput, unknown, ForgotOutput>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await getRepos().auth.requestPasswordReset(email, appRootUrl());
      setSent(true);
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Tu vas recevoir un lien pour en choisir un nouveau."
      footer={
        <Link to="/connexion" className={LINK_CLASS}>
          Retour à la connexion
        </Link>
      }
    >
      {sent ? (
        <FormAlert tone="success">
          Si un compte existe pour cet email, tu vas recevoir un lien. Ouvre-le sur cet appareil,
          dans ce navigateur.
        </FormAlert>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" loading={isSubmitting}>
            Envoyer le lien
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

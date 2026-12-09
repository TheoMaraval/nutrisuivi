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
import { useAuth } from './AuthProvider';
import { loginSchema, type LoginInput, type LoginOutput } from './schemas';

export function LoginPage() {
  const { linkError, clearLinkError } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput, unknown, LoginOutput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // En cas de succès, AuthProvider reçoit SIGNED_IN et la garde GuestOnly redirige.
  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    clearLinkError();
    try {
      await getRepos().auth.signIn(values);
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Connexion"
      subtitle="Content de te revoir."
      footer={
        <p>
          Pas encore de compte ?{' '}
          <Link to="/inscription" className={LINK_CLASS}>
            Créer un compte
          </Link>
        </p>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {linkError && (
          <FormAlert tone="error">
            {linkError}{' '}
            <Link to="/mot-de-passe-oublie" className={LINK_CLASS} onClick={clearLinkError}>
              Redemander un lien
            </Link>
          </FormAlert>
        )}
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
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Link to="/mot-de-passe-oublie" className={`self-end text-sm ${LINK_CLASS}`}>
          Mot de passe oublié ?
        </Link>
        <Button type="submit" loading={isSubmitting}>
          Se connecter
        </Button>
      </form>
    </AuthLayout>
  );
}

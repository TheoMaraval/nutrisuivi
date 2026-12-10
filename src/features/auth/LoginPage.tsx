import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { isEmailNotConfirmed, userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { clearAccountDeleted, wasAccountDeleted } from './accountDeleted';
import { useAuth } from './AuthProvider';
import { appRootUrl } from './redirect';
import { loginSchema, type LoginInput, type LoginOutput } from './schemas';

export function LoginPage() {
  const { linkError, clearLinkError } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  // Lu au premier rendu sans effet de bord (StrictMode appelle l'initialiseur deux fois), effacé ensuite.
  const [accountDeleted] = useState(wasAccountDeleted);
  const deletedRef = useRef<HTMLParagraphElement>(null);
  // Le message est présent dès le premier rendu, donc non annoncé : on lui donne le focus.
  useEffect(() => {
    if (!accountDeleted) return;
    clearAccountDeleted();
    deletedRef.current?.focus();
  }, [accountDeleted]);
  // Le bouton « Renvoyer » disparaît au clic : le focus passe au message de résultat.
  const resendResultRef = useRef<HTMLParagraphElement>(null);
  const [resendOutcomes, setResendOutcomes] = useState(0);
  useEffect(() => {
    if (resendOutcomes > 0) resendResultRef.current?.focus();
  }, [resendOutcomes]);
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
    setUnconfirmedEmail(null);
    setResent(false);
    clearLinkError();
    try {
      await getRepos().auth.signIn(values);
    } catch (error) {
      setFormError(userMessage(error));
      if (isEmailNotConfirmed(error)) setUnconfirmedEmail(values.email);
    }
  });

  async function resend() {
    if (!unconfirmedEmail) return;
    setResending(true);
    setFormError(null);
    try {
      await getRepos().auth.resendConfirmation(unconfirmedEmail, appRootUrl());
      setResent(true);
    } catch (error) {
      setFormError(userMessage(error));
    } finally {
      setResending(false);
      setResendOutcomes((count) => count + 1);
    }
  }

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
        {accountDeleted && (
          <FormAlert tone="success" ref={deletedRef} tabIndex={-1}>
            Ton compte et toutes tes données ont été supprimés.
          </FormAlert>
        )}
        {linkError && (
          <FormAlert tone="error">
            {linkError}{' '}
            <Link to="/mot-de-passe-oublie" className={LINK_CLASS} onClick={clearLinkError}>
              Redemander un lien
            </Link>
          </FormAlert>
        )}
        {formError && (
          <FormAlert tone="error" ref={resendResultRef} tabIndex={-1}>
            {formError}
          </FormAlert>
        )}
        {unconfirmedEmail && !resent && (
          <Button variant="ghost" loading={resending} onClick={() => void resend()}>
            Renvoyer l’email de confirmation
          </Button>
        )}
        {resent && (
          <FormAlert tone="success" ref={resendResultRef} tabIndex={-1}>
            Email renvoyé. Ouvre le lien qu’il contient pour activer ton compte.
          </FormAlert>
        )}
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

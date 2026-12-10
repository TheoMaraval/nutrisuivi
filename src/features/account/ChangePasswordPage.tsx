import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DataError, GENERIC_ERROR, userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { useAuth } from '../auth/AuthProvider';
import {
  changePasswordSchema,
  type ChangePasswordInput,
  type ChangePasswordOutput,
} from '../auth/schemas';
import { SettingsSubpage } from '../settings/SettingsSubpage';

const EMPTY: ChangePasswordInput = { current: '', password: '', confirm: '' };

export function ChangePasswordPage() {
  const email = useAuth().session?.user.email ?? null;
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput, unknown, ChangePasswordOutput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit(async ({ current, password }) => {
    setFormError(null);
    setDone(false);
    try {
      if (!email) throw new DataError(GENERIC_ERROR);
      await getRepos().auth.changePassword(email, current, password);
      reset(EMPTY);
      setDone(true);
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <SettingsSubpage title="Mot de passe" back={{ to: '/reglages/compte', label: 'Compte' }}>
      <form
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-card bg-card p-4 shadow-card"
      >
        {done && <FormAlert tone="success">Mot de passe modifié.</FormAlert>}
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <TextField
          label="Mot de passe actuel"
          type="password"
          autoComplete="current-password"
          error={errors.current?.message}
          {...register('current')}
        />
        <TextField
          label="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          hint="8 caractères minimum"
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Confirmation"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" loading={isSubmitting}>
          Enregistrer
        </Button>
      </form>
    </SettingsSubpage>
  );
}

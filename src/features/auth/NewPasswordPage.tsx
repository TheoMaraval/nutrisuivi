import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { useAuth } from './AuthProvider';
import { newPasswordSchema, type NewPasswordInput, type NewPasswordOutput } from './schemas';

export function NewPasswordPage() {
  const navigate = useNavigate();
  const { endRecovery } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput, unknown, NewPasswordOutput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setFormError(null);
    try {
      await getRepos().auth.updatePassword(password);
      endRecovery();
      navigate('/', { replace: true });
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Nouveau mot de passe"
      subtitle="Choisis-en un que tu n’utilises pas ailleurs."
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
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
    </AuthLayout>
  );
}

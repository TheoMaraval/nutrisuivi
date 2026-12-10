import { useState } from 'react';
import { useNavigate } from 'react-router';
import { DataError, userMessage } from '../../data/errors';
import { useSaveGoal } from '../../data/queries';
import { toIsoDate } from '../../domain/period';
import { AuthLayout } from '../../ui/AuthLayout';
import { FormAlert } from '../../ui/FormAlert';
import { logError } from '../../ui/logError';
import { GoalForm } from '../goals/GoalForm';
import { DEFAULT_GOAL_INPUT, type GoalFormOutput } from '../goals/goalSchema';

export function OnboardingPage() {
  const navigate = useNavigate();
  const saveGoal = useSaveGoal();
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(values: GoalFormOutput): Promise<boolean> {
    setFormError(null);
    try {
      await saveGoal.mutateAsync({ effectiveFrom: toIsoDate(new Date()), values });
      navigate('/', { replace: true });
      return true;
    } catch (error) {
      if (!(error instanceof DataError)) logError(error, 'Premier objectif');
      setFormError(userMessage(error));
      return false;
    }
  }

  return (
    <AuthLayout
      title="Tes objectifs"
      subtitle="Fixe tes objectifs journaliers. Tu pourras les ajuster à tout moment dans Réglages."
    >
      <div className="flex flex-col gap-4">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <GoalForm
          defaultValues={DEFAULT_GOAL_INPUT}
          submitLabel="C’est parti"
          onSubmit={handleSubmit}
        />
      </div>
    </AuthLayout>
  );
}

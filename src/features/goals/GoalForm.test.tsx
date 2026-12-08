import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GoalForm } from './GoalForm';
import { DEFAULT_GOAL_INPUT } from './goalSchema';

describe('GoalForm', () => {
  it('préremplit les valeurs et soumet des nombres', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={onSubmit} />,
    );
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1650');
    const protein = screen.getByLabelText('Protéines (g)');
    await userEvent.clear(protein);
    await userEvent.type(protein, '110,5');
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(onSubmit).toHaveBeenCalledWith({ kcal: 1650, protein: 110.5, fat: 55, carbs: 180 });
  });
  it('affiche l’erreur sous le champ concerné', async () => {
    const onSubmit = vi.fn();
    render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={onSubmit} />,
    );
    await userEvent.clear(screen.getByLabelText('Lipides (g)'));
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByText('Saisis les lipides.')).toBeInTheDocument();
    expect(screen.getByLabelText('Lipides (g)')).toHaveAccessibleDescription('Saisis les lipides.');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

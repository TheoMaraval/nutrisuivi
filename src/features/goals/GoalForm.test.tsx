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
    expect(onSubmit).toHaveBeenCalledWith({
      kcal: 1650,
      protein: 110.5,
      fat: 55,
      carbs: 180,
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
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
  it('affiche les champs des suppléments demandés et transmet leur valeur', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <GoalForm
        defaultValues={DEFAULT_GOAL_INPUT}
        extras={['fiber', 'salt']}
        submitLabel="Enregistrer"
        onSubmit={onSubmit}
      />,
    );
    expect(screen.queryByLabelText('Sucres (g)')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Fibres (g)'), '30');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ fiber: 30, salt: null, sugars: null }),
    );
  });
  it('affiche le contenu supplémentaire avant le bouton', () => {
    render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="OK" onSubmit={vi.fn()}>
        <p>Date d’effet</p>
      </GoalForm>,
    );
    const extra = screen.getByText('Date d’effet');
    const button = screen.getByRole('button', { name: 'OK' });
    expect(extra.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('affiche l’erreur d’un supplément sous son champ', async () => {
    const onSubmit = vi.fn();
    render(
      <GoalForm
        defaultValues={DEFAULT_GOAL_INPUT}
        extras={['fiber']}
        submitLabel="Valider"
        onSubmit={onSubmit}
      />,
    );
    await userEvent.type(screen.getByLabelText('Fibres (g)'), '0');
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(screen.getByLabelText('Fibres (g)')).toHaveAccessibleDescription(
      'Doit être supérieur à 0, ou laisse vide.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('vérifie les champs extérieurs en même temps que les siens', async () => {
    const onSubmit = vi.fn();
    const validateExtra = vi.fn().mockReturnValue(false);
    render(
      <GoalForm
        defaultValues={DEFAULT_GOAL_INPUT}
        submitLabel="Valider"
        onSubmit={onSubmit}
        validateExtra={validateExtra}
      />,
    );
    await userEvent.clear(screen.getByLabelText('Énergie (kcal)'));
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(validateExtra).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveAccessibleDescription(/Saisis/);
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('signale chaque modification', async () => {
    const onEdit = vi.fn();
    render(
      <GoalForm
        defaultValues={DEFAULT_GOAL_INPUT}
        submitLabel="Valider"
        onSubmit={vi.fn()}
        onEdit={onEdit}
      />,
    );
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    expect(onEdit).toHaveBeenCalled();
  });
});

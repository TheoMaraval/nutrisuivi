import { act, render, screen, waitFor } from '@testing-library/react';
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
    expect(await screen.findByText('Saisis une valeur.')).toBeInTheDocument();
    expect(screen.getByLabelText('Lipides (g)')).toHaveAccessibleDescription('Saisis une valeur.');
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
      'Doit être supérieur à 0.',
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
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveAccessibleDescription(
      'Saisis une valeur.',
    );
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
  it('n’envoie rien si un champ extérieur est invalide, même avec des valeurs valides', async () => {
    const onSubmit = vi.fn();
    render(
      <GoalForm
        defaultValues={DEFAULT_GOAL_INPUT}
        submitLabel="Valider"
        onSubmit={onSubmit}
        validateExtra={() => false}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('focalise le premier champ en erreur, dans l’ordre affiché', async () => {
    render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={vi.fn()} />,
    );
    await userEvent.clear(screen.getByLabelText('Glucides (g)'));
    await userEvent.clear(screen.getByLabelText('Protéines (g)'));
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(screen.getByLabelText('Protéines (g)')).toHaveFocus());
  });
  it('laisse le focus au champ extérieur invalide', async () => {
    render(
      <>
        <input aria-label="Date" />
        <GoalForm
          defaultValues={DEFAULT_GOAL_INPUT}
          submitLabel="Valider"
          onSubmit={vi.fn()}
          validateExtra={() => {
            screen.getByLabelText('Date').focus();
            return false;
          }}
        />
      </>,
    );
    await userEvent.clear(screen.getByLabelText('Énergie (kcal)'));
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByText('Saisis une valeur.')).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toHaveFocus();
  });
  it('reprend les nouvelles valeurs proposées tant que rien n’est saisi', () => {
    const { rerender } = render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={vi.fn()} />,
    );
    rerender(
      <GoalForm
        defaultValues={{ ...DEFAULT_GOAL_INPUT, kcal: '1500' }}
        submitLabel="Valider"
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1500');
  });
  it('garde la saisie quand de nouvelles valeurs sont proposées', async () => {
    const { rerender } = render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={vi.fn()} />,
    );
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    rerender(
      <GoalForm
        defaultValues={{ ...DEFAULT_GOAL_INPUT, kcal: '1500' }}
        submitLabel="Valider"
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1650');
    expect(screen.getByLabelText('Protéines (g)')).toHaveValue('1001');
  });
  it('repart non modifié après un enregistrement réussi', async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    const { rerender } = render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={onSubmit} />,
    );
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Valider' })).not.toHaveAttribute('aria-busy'),
    );
    rerender(
      <GoalForm
        defaultValues={{ ...DEFAULT_GOAL_INPUT, kcal: '1500' }}
        submitLabel="Valider"
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1500');
  });
  it('reste modifié après un échec d’enregistrement', async () => {
    const onSubmit = vi.fn().mockResolvedValue(false);
    const { rerender } = render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={onSubmit} />,
    );
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    rerender(
      <GoalForm
        defaultValues={{ ...DEFAULT_GOAL_INPUT, kcal: '1500' }}
        submitLabel="Valider"
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1650');
    expect(screen.getByLabelText('Protéines (g)')).toHaveValue('1001');
  });
  it('garde « modifiée » une saisie faite pendant l’envoi', async () => {
    let resolve: (ok: boolean) => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        }),
    );
    const { rerender } = render(
      <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={onSubmit} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    await act(async () => resolve(true));
    rerender(
      <GoalForm
        defaultValues={{ ...DEFAULT_GOAL_INPUT, kcal: '1500' }}
        submitLabel="Valider"
        onSubmit={onSubmit}
      />,
    );
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1650');
    expect(screen.getByLabelText('Protéines (g)')).toHaveValue('1001');
  });
});

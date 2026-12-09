import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuickEntryForm } from './QuickEntryForm';

async function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    await userEvent.type(screen.getByRole('textbox', { name: label }), value);
  }
}

describe('QuickEntryForm', () => {
  it('ajoute « Restaurant » 850 / 40 / 35 / 90 puis se vide (critère 13.3)', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} />);
    await fill({
      Nom: 'Restaurant',
      'Énergie (kcal)': '850',
      'Protéines (g)': '40',
      'Lipides (g)': '35',
      'Glucides (g)': '90',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(onAdd).toHaveBeenCalledWith('Restaurant', {
      kcal: 850,
      protein: 40,
      fat: 35,
      carbs: 90,
    });
    expect(screen.getByRole('textbox', { name: 'Nom' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Énergie (kcal)' })).toHaveValue('');
  });
  it('propose les kcal calculées à partir des macros', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} />);
    await fill({ Nom: 'Barre', 'Protéines (g)': '10', 'Glucides (g)': '20' });
    expect(screen.getByText('Laissé vide : 120 kcal calculées.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(onAdd).toHaveBeenCalledWith('Barre', { kcal: 120, protein: 10, fat: 0, carbs: 20 });
  });
  it('explique ce qui manque', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(await screen.findByText('Donne un nom à cette saisie.')).toBeInTheDocument();
    expect(screen.getByText('Renseigne au moins une valeur.')).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });
});

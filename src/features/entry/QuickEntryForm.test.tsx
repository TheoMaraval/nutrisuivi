import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { formatNumber } from '../../ui/format';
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
  it('retire l’erreur des kcal et affiche l’aide dès qu’une macro est saisie', async () => {
    render(<QuickEntryForm onAdd={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(await screen.findByText('Renseigne au moins une valeur.')).toBeInTheDocument();
    await fill({ 'Protéines (g)': '10' });
    expect(screen.queryByText('Renseigne au moins une valeur.')).not.toBeInTheDocument();
    expect(screen.getByText('Laissé vide : 40 kcal calculées.')).toBeInTheDocument();
  });
  it('retire l’erreur « plus de 9 999 kcal » quand la macro est corrigée', async () => {
    render(<QuickEntryForm onAdd={vi.fn()} />);
    await fill({ Nom: 'Test', 'Lipides (g)': '1200' });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(await screen.findByText(/Plus de 9 999 kcal calculées/)).toBeInTheDocument();
    const fat = screen.getByRole('textbox', { name: 'Lipides (g)' });
    await userEvent.clear(fat);
    await userEvent.type(fat, '12');
    expect(screen.queryByText(/Plus de 9 999 kcal calculées/)).not.toBeInTheDocument();
    expect(screen.getByText('Laissé vide : 108 kcal calculées.')).toBeInTheDocument();
  });
  it('formate le placeholder des kcal comme l’aide', async () => {
    render(<QuickEntryForm onAdd={vi.fn()} />);
    await fill({ 'Lipides (g)': '134' });
    expect(screen.getByRole('textbox', { name: 'Énergie (kcal)' })).toHaveAttribute(
      'placeholder',
      formatNumber(1206),
    );
  });
  it('annonce la consigne des macros sur les trois champs', () => {
    render(<QuickEntryForm onAdd={vi.fn()} />);
    for (const label of ['Protéines (g)', 'Lipides (g)', 'Glucides (g)']) {
      expect(screen.getByRole('textbox', { name: label })).toHaveAccessibleDescription(
        'Une macro laissée vide compte 0\u00a0g.',
      );
    }
    expect(screen.getByRole('textbox', { name: 'Énergie (kcal)' })).not.toHaveAccessibleDescription(
      'Une macro laissée vide compte 0\u00a0g.',
    );
  });
  it('accepte la virgule décimale', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} />);
    await fill({ Nom: 'Barre', 'Protéines (g)': '10', 'Glucides (g)': '20,5' });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(onAdd).toHaveBeenCalledWith('Barre', { kcal: 122, protein: 10, fat: 0, carbs: 20.5 });
  });
  it('signale une saisie en cours, jusqu’à l’ajout ou au démontage', async () => {
    const onPendingChange = vi.fn();
    const { unmount } = render(
      <QuickEntryForm onAdd={vi.fn()} onPendingChange={onPendingChange} />,
    );
    expect(onPendingChange).toHaveBeenLastCalledWith(false);
    await fill({ Nom: 'Res' });
    expect(onPendingChange).toHaveBeenLastCalledWith(true);
    await fill({
      'Énergie (kcal)': '100',
      'Protéines (g)': '1',
      'Lipides (g)': '1',
      'Glucides (g)': '1',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(onPendingChange).toHaveBeenLastCalledWith(false);
    await fill({ Nom: 'Autre' });
    expect(onPendingChange).toHaveBeenLastCalledWith(true);
    unmount();
    expect(onPendingChange).toHaveBeenLastCalledWith(false);
  });

  it('affiche les champs des suppléments suivis et les transmet', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} extras={['fiber']} />);
    expect(screen.queryByLabelText('Sel (g)')).not.toBeInTheDocument();
    await fill({ Nom: 'Resto', 'Énergie (kcal)': '850', 'Fibres (g)': '6' });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(onAdd).toHaveBeenCalledWith('Resto', {
      kcal: 850,
      protein: 0,
      fat: 0,
      carbs: 0,
      fiber: 6,
    });
  });
  it('un supplément rempli compte comme une saisie en attente', async () => {
    const onPendingChange = vi.fn();
    render(<QuickEntryForm onAdd={vi.fn()} extras={['fiber']} onPendingChange={onPendingChange} />);
    await fill({ 'Fibres (g)': '6' });
    expect(onPendingChange).toHaveBeenLastCalledWith(true);
  });
});

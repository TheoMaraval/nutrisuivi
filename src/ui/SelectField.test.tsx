import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SelectField } from './SelectField';

const OPTIONS = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
] as const;

describe('SelectField', () => {
  it('associe le libellé à la liste et rend les options', () => {
    render(<SelectField label="Catégorie" options={OPTIONS} />);
    const select = screen.getByLabelText('Catégorie');
    expect(select.tagName).toBe('SELECT');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Option A',
      'Option B',
    ]);
  });
  it('signale l’erreur et la lie au champ', () => {
    render(<SelectField label="Catégorie" options={OPTIONS} error="Choisis une catégorie." />);
    const select = screen.getByLabelText('Catégorie');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('Choisis une catégorie.');
  });
  it('change de valeur', async () => {
    render(<SelectField label="Catégorie" options={OPTIONS} defaultValue="a" />);
    await userEvent.selectOptions(screen.getByLabelText('Catégorie'), 'b');
    expect(screen.getByLabelText('Catégorie')).toHaveValue('b');
  });
});

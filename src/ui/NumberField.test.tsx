import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NumberField } from './NumberField';

function Controlled({
  initial = 8.1,
  onValue = () => {},
}: {
  initial?: number | null;
  onValue?: (v: number | null) => void;
}) {
  const [value, setValue] = useState<number | null>(initial);
  return (
    <>
      <NumberField
        label="Protéines (g)"
        shortLabel="Prot."
        decimals={1}
        max={9999}
        value={value}
        onValueChange={(v) => {
          onValue(v);
          setValue(v);
        }}
      />
      <button onClick={() => setValue(9)}>recalculer</button>
    </>
  );
}

describe('NumberField', () => {
  it('affiche la valeur avec la virgule, sous un libellé court mais un nom accessible complet', () => {
    render(<Controlled />);
    const input = screen.getByRole('textbox', { name: 'Protéines (g)' });
    expect(input).toHaveValue('8,1');
    expect(input).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByText('Prot.')).toHaveAttribute('aria-hidden', 'true');
  });
  it('transmet chaque valeur valide, et pas les autres', async () => {
    const onValue = vi.fn();
    render(<Controlled onValue={onValue} />);
    const input = screen.getByRole('textbox', { name: 'Protéines (g)' });
    await userEvent.clear(input);
    await userEvent.type(input, '12,5');
    expect(onValue).toHaveBeenLastCalledWith(12.5);
    expect(input).toHaveValue('12,5');
    await userEvent.type(input, '5');
    expect(input).toHaveValue('12,55');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Une décimale maximum.')).toBeInTheDocument();
    expect(input).toHaveAccessibleDescription('Une décimale maximum.');
    expect(onValue).toHaveBeenLastCalledWith(12.5);
  });
  it('garde « 8, » pendant la frappe', async () => {
    render(<Controlled initial={null} />);
    const input = screen.getByRole('textbox', { name: 'Protéines (g)' });
    await userEvent.type(input, '8,');
    expect(input).toHaveValue('8,');
    expect(input).not.toHaveAttribute('aria-invalid');
  });
  it('suit une valeur changée de l’extérieur', async () => {
    render(<Controlled />);
    await userEvent.click(screen.getByText('recalculer'));
    expect(screen.getByRole('textbox', { name: 'Protéines (g)' })).toHaveValue('9');
  });
  it('signale un champ requis vidé', async () => {
    render(
      <NumberField
        label="Quantité (g)"
        decimals={1}
        max={5000}
        positive
        required
        value={60}
        onValueChange={() => {}}
      />,
    );
    await userEvent.clear(screen.getByRole('textbox', { name: 'Quantité (g)' }));
    expect(screen.getByText('Saisis une valeur.')).toBeInTheDocument();
  });
});

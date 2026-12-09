import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NumberField } from './NumberField';

function Controlled({
  initial = 8.1,
  onValue = () => {},
  onValidity,
}: {
  initial?: number | null;
  onValue?: (v: number | null) => void;
  onValidity?: (valid: boolean) => void;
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
        onValidityChange={onValidity}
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
  describe('onValidityChange', () => {
    it('signale l’apparition puis la disparition de l’erreur, une fois chacune', async () => {
      const onValidity = vi.fn();
      render(<Controlled onValidity={onValidity} />);
      const input = screen.getByRole('textbox', { name: 'Protéines (g)' });
      await userEvent.clear(input);
      await userEvent.type(input, '12,5');
      expect(onValidity).not.toHaveBeenCalled();
      await userEvent.type(input, '55');
      expect(onValidity.mock.calls).toEqual([[false]]);
      await userEvent.type(input, '{Backspace}');
      expect(onValidity.mock.calls).toEqual([[false]]);
      await userEvent.type(input, '{Backspace}');
      expect(onValidity.mock.calls).toEqual([[false], [true]]);
    });
    it('redevient valide quand la valeur change de l’extérieur', async () => {
      const onValidity = vi.fn();
      render(<Controlled onValidity={onValidity} />);
      await userEvent.type(screen.getByRole('textbox', { name: 'Protéines (g)' }), '55');
      expect(onValidity).toHaveBeenLastCalledWith(false);
      await userEvent.click(screen.getByText('recalculer'));
      expect(onValidity).toHaveBeenLastCalledWith(true);
      expect(onValidity).toHaveBeenCalledTimes(2);
    });
    it('redevient valide au démontage d’un champ en erreur', async () => {
      const onValidity = vi.fn();
      const { unmount } = render(<Controlled onValidity={onValidity} />);
      await userEvent.clear(screen.getByRole('textbox', { name: 'Protéines (g)' }));
      await userEvent.type(screen.getByRole('textbox', { name: 'Protéines (g)' }), '1,23');
      expect(onValidity.mock.calls).toEqual([[false]]);
      unmount();
      expect(onValidity.mock.calls).toEqual([[false], [true]]);
    });
    it('ne dit rien au démontage d’un champ valide', () => {
      const onValidity = vi.fn();
      const { unmount } = render(<Controlled onValidity={onValidity} />);
      unmount();
      expect(onValidity).not.toHaveBeenCalled();
    });
  });
});

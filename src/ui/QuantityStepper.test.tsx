import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { QuantityStepper } from './QuantityStepper';

function Harness({ initial = 40, portion = 40 as number | null, onChange = vi.fn() }) {
  const [value, setValue] = useState(initial);
  return (
    <QuantityStepper
      value={value}
      portionG={portion}
      onChange={(q) => {
        onChange(q);
        setValue(q);
      }}
    />
  );
}

describe('QuantityStepper', () => {
  it('ajoute et retire 10 g', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Plus 10\u00a0g' }));
    expect(screen.getByRole('textbox', { name: 'Quantité (g)' })).toHaveValue('50');
    await userEvent.click(screen.getByRole('button', { name: 'Moins 10\u00a0g' }));
    await userEvent.click(screen.getByRole('button', { name: 'Moins 10\u00a0g' }));
    expect(screen.getByRole('textbox', { name: 'Quantité (g)' })).toHaveValue('30');
  });
  it('ne descend pas à 0 et ne dépasse pas 5 000 g', () => {
    const { unmount } = render(<Harness initial={10} />);
    expect(screen.getByRole('button', { name: 'Moins 10\u00a0g' })).toBeDisabled();
    unmount();
    render(<Harness initial={4995} />);
    expect(screen.getByRole('button', { name: 'Plus 10\u00a0g' })).toBeDisabled();
  });
  it('propose la portion habituelle puis 50, 100 et 150 g', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const chips = screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed'));
    expect(chips.map((c) => c.textContent).sort()).toEqual(
      ['100\u00a0g', '150\u00a0g', '40\u00a0g · portion', '50\u00a0g'].sort(),
    );
    expect(screen.getByRole('button', { name: '40\u00a0g · portion' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: '150\u00a0g' }));
    expect(onChange).toHaveBeenLastCalledWith(150);
  });
  it('ne répète pas une portion égale à un raccourci', () => {
    render(<Harness initial={100} portion={100} />);
    expect(screen.getAllByRole('button', { name: /^100\u00a0g/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: '100\u00a0g · portion' })).toBeInTheDocument();
  });
  it('accepte une quantité saisie au clavier', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Quantité (g)' });
    await userEvent.clear(input);
    await userEvent.type(input, '60');
    expect(onChange).toHaveBeenLastCalledWith(60);
  });
});

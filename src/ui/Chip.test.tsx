import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sun, Sunrise } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Chip, ChipGroup } from './Chip';

const OPTIONS = [
  { value: 'breakfast', label: 'Petit-déj', icon: Sunrise },
  { value: 'lunch', label: 'Déjeuner', icon: Sun },
  { value: 'dinner', label: 'Dîner' },
] as const;

function Group() {
  const [value, setValue] = useState<'breakfast' | 'lunch' | 'dinner'>('lunch');
  return <ChipGroup label="Moment du repas" options={OPTIONS} value={value} onChange={setValue} />;
}

describe('Chip', () => {
  it('annonce son état pressé', async () => {
    const onClick = vi.fn();
    render(
      <Chip selected onClick={onClick}>
        100 g
      </Chip>,
    );
    const chip = screen.getByRole('button', { name: '100 g' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chip);
    expect(onClick).toHaveBeenCalled();
  });
});

describe('ChipGroup', () => {
  it('est un groupe radio : un seul choix, au clic ou aux flèches', async () => {
    render(<Group />);
    expect(screen.getByRole('radiogroup', { name: 'Moment du repas' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Déjeuner' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toHaveAttribute('tabindex', '-1');
    await userEvent.click(screen.getByRole('radio', { name: 'Dîner' }));
    expect(screen.getByRole('radio', { name: 'Dîner' })).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Dîner' })).toBeChecked();
  });
});

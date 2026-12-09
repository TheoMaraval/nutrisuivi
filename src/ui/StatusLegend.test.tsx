import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusLegend } from './StatusLegend';

describe('StatusLegend', () => {
  it('associe chaque forme à son libellé', () => {
    const { container } = render(<StatusLegend />);
    const legend = screen.getByRole('list', { name: 'Légende des statuts' });
    expect(
      within(legend)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Dans la cible', 'Proche', 'Écart', 'Rien saisi']);
    expect(container.querySelector('[data-status="close"]')).toHaveAttribute('aria-hidden', 'true');
  });
  it('peut se limiter à certains statuts', () => {
    render(<StatusLegend statuses={['on_target', 'off_target']} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});

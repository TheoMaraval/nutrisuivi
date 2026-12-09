import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { PeriodNav } from './PeriodNav';

/** Période 0 = période en cours : « Suivante » y est indisponible. */
function Harness() {
  const [n, setN] = useState(0);
  return (
    <PeriodNav
      label={`Période ${n}`}
      previousLabel="Précédente"
      nextLabel="Suivante"
      onPrevious={() => setN(n - 1)}
      onNext={() => setN(n + 1)}
      nextDisabled={n >= 0}
    />
  );
}

describe('PeriodNav', () => {
  it('affiche la période en titre et désactive « suivant » sur la période en cours', () => {
    render(<Harness />);
    expect(screen.getByRole('heading', { level: 2, name: 'Période 0' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suivante' })).toBeDisabled();
  });
  it('change de période en gardant le focus sur le bouton', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Précédente' }));
    expect(screen.getByRole('heading', { name: 'Période -1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Précédente' })).toHaveFocus();
  });
  it('place le focus sur le titre quand « suivant » devient indisponible', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Précédente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Suivante' }));
    expect(screen.getByRole('heading', { name: 'Période 0' })).toHaveFocus();
  });
});

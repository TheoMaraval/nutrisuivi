import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EnergySplitCard } from './EnergySplitCard';

describe('EnergySplitCard', () => {
  it('compare la répartition réelle à la cible, en texte et en segments', () => {
    const { container } = render(
      <EnergySplitCard
        real={{ protein: 24, fat: 31, carbs: 45 }}
        target={{ protein: 25, fat: 31, carbs: 44 }}
      />,
    );
    expect(
      screen.getByText('Réel : Protéines 24 % · Lipides 31 % · Glucides 45 %'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cible : Protéines 25 % · Lipides 31 % · Glucides 44 %'),
    ).toBeInTheDocument();
    const protein = container.querySelectorAll<HTMLElement>('[data-segment="protein"]');
    expect([...protein].map((el) => el.style.width)).toEqual(['24%', '25%']);
  });
  it('garde la cible quand les jours saisis n’ont que des kcal', () => {
    render(<EnergySplitCard real={null} target={{ protein: 25, fat: 31, carbs: 44 }} />);
    expect(screen.getByText(/n’ont que des kcal/)).toBeInTheDocument();
    expect(
      screen.getByText('Cible : Protéines 25 % · Lipides 31 % · Glucides 44 %'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/premier jour terminé saisi/)).not.toBeInTheDocument();
  });
  it('invite à saisir sans répartition', () => {
    render(<EnergySplitCard real={null} target={null} />);
    expect(
      screen.getByText('La répartition apparaît dès le premier jour terminé saisi.'),
    ).toBeInTheDocument();
  });
});

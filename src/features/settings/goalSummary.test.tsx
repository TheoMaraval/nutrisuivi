import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GOAL_VALUES } from '../../test/fixtures';
import { NBSP, NNBSP } from '../../ui/typography';
import { GoalSummary, goalSummarySpoken, goalSummaryText } from './goalSummary';

/** Espaces insécables ramenées à des espaces normales pour comparer. */
const plain = (text: string) => text.replaceAll(NBSP, ' ').replaceAll(NNBSP, ' ');

describe('goalSummary', () => {
  it('résumé court : kcal puis P, L, G', () => {
    expect(plain(goalSummaryText(GOAL_VALUES))).toBe('1 650 kcal · P 100 g · L 55 g · G 180 g');
  });
  it('ajoute les suppléments suivis qui ont un objectif', () => {
    expect(plain(goalSummaryText({ ...GOAL_VALUES, fiber: 30 }, ['fiber', 'salt']))).toBe(
      '1 650 kcal · P 100 g · L 55 g · G 180 g · Fibres 30 g',
    );
  });
  it('version lue : noms complets', () => {
    expect(plain(goalSummarySpoken(GOAL_VALUES))).toBe(
      '1 650 kcal, Protéines 100 g, Lipides 55 g, Glucides 180 g',
    );
  });
  it('le composant montre le résumé court et fait lire la version complète', () => {
    render(<GoalSummary values={GOAL_VALUES} />);
    expect(screen.getByText(/P 100 g/)).toHaveAttribute('aria-hidden');
    expect(screen.getByText(/Protéines 100 g/)).toHaveClass('sr-only');
  });
});

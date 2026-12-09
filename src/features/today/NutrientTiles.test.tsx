import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GOAL_VALUES } from '../../test/fixtures';
import { NutrientTiles } from './NutrientTiles';

const TOTALS = { kcal: 838, protein: 60.1, fat: 18.2, carbs: 95.4, fiber: 12.5 };

describe('NutrientTiles', () => {
  it('affiche une tuile par macro', () => {
    render(<NutrientTiles totals={TOTALS} goal={GOAL_VALUES} extras={[]} />);
    const tiles = screen.getByRole('region', { name: 'Nutriments' });
    for (const label of ['Protéines', 'Lipides', 'Glucides']) {
      expect(within(tiles).getByText(label)).toBeInTheDocument();
    }
    expect(within(tiles).queryByText('Fibres')).toBeNull();
    expect(within(tiles).getByText('60,1')).toBeInTheDocument();
  });
  it('ajoute les nutriments supplémentaires activés, même sans objectif', () => {
    render(<NutrientTiles totals={TOTALS} goal={GOAL_VALUES} extras={['fiber', 'salt']} />);
    expect(screen.getByText('Fibres')).toBeInTheDocument();
    expect(screen.getByText('12,5')).toBeInTheDocument();
    expect(screen.getByText('Sel')).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatTile } from './StatTile';

describe('StatTile', () => {
  it('affiche le libellé, la valeur et l’unité', () => {
    render(<StatTile label="Taux" value="71" unit="%" />);
    expect(screen.getByText('Taux').nextElementSibling).toHaveTextContent('71 %');
  });
  it('fonctionne sans unité', () => {
    render(<StatTile label="Moy. kcal" value="1 632" />);
    expect(screen.getByText('Moy. kcal').nextElementSibling).toHaveTextContent('1 632');
  });
});

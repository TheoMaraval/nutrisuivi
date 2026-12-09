import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NutrientTile } from './NutrientTile';

describe('NutrientTile', () => {
  it('affiche la valeur et l’objectif avec leurs décimales, et une barre de progression', () => {
    const { container } = render(<NutrientTile nutrient="fat" value={27.8} goal={55.5} />);
    expect(screen.getByText('Lipides')).toBeInTheDocument();
    expect(screen.getByText('27,8')).toBeInTheDocument();
    expect(screen.getByText('/ 55,5 g')).toBeInTheDocument();
    const bar = container.querySelector<HTMLElement>('[data-progress]');
    expect(parseFloat(bar?.style.width ?? '')).toBeCloseTo(50.09, 2);
  });
  it('plafonne la barre et annonce le dépassement', () => {
    const { container } = render(<NutrientTile nutrient="protein" value={120.3} goal={100} />);
    expect(container.querySelector<HTMLElement>('[data-progress]')?.style.width).toBe('100%');
    expect(screen.getByText('+20,3 g au-delà')).toBeInTheDocument();
  });
  it('affiche les kcal sans décimale', () => {
    render(<NutrientTile nutrient="kcal" value={1650.4} goal={1650} />);
    expect(screen.getByText('/ 1 650 kcal')).toBeInTheDocument();
  });
  it('sans objectif, montre la valeur seule ; une valeur inconnue s’affiche « – »', () => {
    const { container } = render(<NutrientTile nutrient="fiber" value={null} goal={null} />);
    expect(screen.getByText('Fibres')).toBeInTheDocument();
    expect(screen.getByText('–')).toBeInTheDocument();
    expect(container.querySelector('[data-progress]')).toBeNull();
  });
  it('n’annonce pas de dépassement invisible à la précision affichée', () => {
    const { unmount } = render(<NutrientTile nutrient="kcal" value={1650.4} goal={1650} />);
    expect(screen.queryByText(/au-delà/)).toBeNull();
    unmount();
    render(<NutrientTile nutrient="protein" value={100.04} goal={100} />);
    expect(screen.queryByText(/au-delà/)).toBeNull();
  });
  it('annonce un vrai dépassement, pas un manque', () => {
    const { unmount } = render(<NutrientTile nutrient="kcal" value={1700} goal={1650} />);
    expect(screen.getByText('+50 kcal au-delà')).toBeInTheDocument();
    unmount();
    render(<NutrientTile nutrient="fat" value={40} goal={55.5} />);
    expect(screen.queryByText(/au-delà/)).toBeNull();
  });
});

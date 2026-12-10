import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Nutrients } from '../../domain/nutrients';
import { GOAL_VALUES } from '../../test/fixtures';
import { MacroAverages } from './MacroAverages';

const AVERAGES: Nutrients = {
  kcal: 1600,
  protein: 94,
  fat: 58,
  carbs: 171,
  fiber: 22.4,
  sugars: 0,
  salt: 0,
  sat_fat: 0,
};
// Moyenne d'objectifs sans suppléments : averageNutrients les laisse à null.
const GOAL: Nutrients = { ...GOAL_VALUES, fiber: null, sugars: null, salt: null, sat_fat: null };

const fillWidths = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('[data-fill]')].map((el) =>
    parseFloat(el.style.width),
  );

describe('MacroAverages', () => {
  it('compare chaque macro à son objectif, en texte et en barre (objectif aux 4/5)', () => {
    const { container } = render(<MacroAverages averages={AVERAGES} goal={GOAL} extras={[]} />);
    expect(screen.getByText('Protéines : 94 g en moyenne, objectif 100 g')).toBeInTheDocument();
    expect(screen.getByText('Lipides : 58 g en moyenne, objectif 55 g')).toBeInTheDocument();
    expect(screen.getByText('Glucides : 171 g en moyenne, objectif 180 g')).toBeInTheDocument();
    const widths = fillWidths(container);
    expect(widths).toHaveLength(3);
    expect(widths[0]).toBeCloseTo(75.2);
    expect(widths[1]).toBeCloseTo((58 / 55) * 80);
  });
  it('ajoute les suppléments activés, sans barre ni « / 0 g » s’ils n’ont pas d’objectif', () => {
    const { container } = render(
      <MacroAverages averages={AVERAGES} goal={GOAL} extras={['fiber']} />,
    );
    expect(screen.getByText('Fibres : 22,4 g en moyenne, sans objectif')).toBeInTheDocument();
    expect(screen.queryByText(/\/ 0 g/)).toBeNull();
    expect(fillWidths(container)).toHaveLength(3);
  });
  it('traite un objectif de supplément à 0 comme absent', () => {
    const { container } = render(
      <MacroAverages averages={AVERAGES} goal={{ ...GOAL, fiber: 0 }} extras={['fiber']} />,
    );
    expect(screen.queryByText(/\/ 0 g/)).not.toBeInTheDocument();
    expect(screen.getByText('Fibres : 22,4 g en moyenne, sans objectif')).toBeInTheDocument();
    expect(fillWidths(container)).toHaveLength(3);
  });
  it('invite à saisir sans moyenne', () => {
    render(<MacroAverages averages={null} goal={null} extras={[]} />);
    expect(
      screen.getByText('Les moyennes apparaissent dès le premier jour terminé saisi.'),
    ).toBeInTheDocument();
  });
  it('dit qu’il n’y a pas de moyenne pour une valeur inconnue, sans « – g »', () => {
    const { container } = render(
      <MacroAverages averages={{ ...AVERAGES, fiber: null }} goal={GOAL} extras={['fiber']} />,
    );
    expect(screen.getByText('Fibres : pas de moyenne, sans objectif')).toBeInTheDocument();
    expect(screen.queryByText(/– g/)).not.toBeInTheDocument();
    expect(container.textContent).not.toMatch(/–\s*g/);
  });
  it('légende le trait d’objectif', () => {
    render(<MacroAverages averages={AVERAGES} goal={GOAL} extras={[]} />);
    expect(screen.getByText('Trait vertical : ton objectif')).toBeInTheDocument();
  });
});

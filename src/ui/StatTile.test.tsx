import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatTile } from './StatTile';

describe('StatTile', () => {
  it('relie le libellé et la valeur dans une liste de définitions', () => {
    render(
      <dl>
        <StatTile label="Taux" value="71" unit="%" />
      </dl>,
    );
    expect(screen.getByRole('term')).toHaveTextContent('Taux');
    expect(screen.getByRole('definition')).toHaveTextContent('71 %');
  });
  it('met une espace fine insécable avant « % » et une insécable avant les autres unités', () => {
    render(
      <dl>
        <StatTile label="Taux" value="71" unit="%" />
        <StatTile label="Série" value="4" unit="j" />
      </dl>,
    );
    const [rate, streak] = screen.getAllByRole('definition');
    expect(rate.textContent).toBe('71\u202f%');
    expect(streak.textContent).toBe('4\u00a0j');
  });
  it('fonctionne sans unité', () => {
    render(
      <dl>
        <StatTile label="Moy. kcal" value="1 632" />
      </dl>,
    );
    expect(screen.getByRole('definition')).toHaveTextContent('1 632');
  });
});

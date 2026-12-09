import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { daysOf, weekOf } from '../../domain/period';
import { evaluateDays } from '../../domain/stats';
import { GOAL_VALUES, TODAY, YESTERDAY } from '../../test/fixtures';
import { WeekStrip } from './WeekStrip';

const DAYS = evaluateDays(
  daysOf(weekOf(TODAY)),
  [{ day: '2026-12-07', totals: GOAL_VALUES, entriesCount: 3, goal: GOAL_VALUES }],
  TODAY,
);

function renderStrip(selected = TODAY) {
  return render(
    <MemoryRouter>
      <WeekStrip days={DAYS} selected={selected} today={TODAY} />
    </MemoryRouter>,
  );
}

describe('WeekStrip', () => {
  it('donne un lien par jour passé, avec son statut en texte', () => {
    renderStrip();
    expect(screen.getByRole('navigation', { name: 'Jours de la semaine' })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Lundi 7 décembre, Dans la cible' })).toHaveAttribute(
      'href',
      '/jour/2026-12-07',
    );
    expect(screen.getByRole('link', { name: 'Mardi 8 décembre, Rien saisi' })).toHaveAttribute(
      'href',
      '/jour/2026-12-08',
    );
    expect(
      screen.getByRole('link', { name: 'Mercredi 9 décembre, Rien saisi, en cours' }),
    ).toHaveAttribute('href', '/');
  });
  it('ne rend pas les jours à venir cliquables', () => {
    renderStrip();
    expect(
      screen.getByText('Jeudi 10 décembre, à venir').closest('[aria-disabled]'),
    ).not.toBeNull();
  });
  it('marque le jour affiché', () => {
    renderStrip(YESTERDAY);
    expect(screen.getByRole('link', { name: /^Mardi 8 décembre/ })).toHaveAttribute(
      'aria-current',
      'date',
    );
    expect(screen.getByRole('link', { name: /^Mercredi 9 décembre/ })).not.toHaveAttribute(
      'aria-current',
    );
  });
});

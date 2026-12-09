import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Goal } from '../../domain/goals';
import { daysOf, monthOf, weekOf } from '../../domain/period';
import { kcalBars } from '../../domain/report';
import { evaluateDays, type DaySummary } from '../../domain/stats';
import { GOAL, GOAL_VALUES, TODAY } from '../../test/fixtures';
import { KcalChart } from './KcalChart';

const summary = (day: string, kcal: number): DaySummary => ({
  day,
  totals: { ...GOAL_VALUES, kcal },
  entriesCount: 2,
  goal: GOAL_VALUES,
});
// Semaine du 7 au 13 décembre, au 9 : lundi dans la cible, mardi écart, mercredi en cours.
const WEEK_SUMMARIES = [
  summary('2026-12-07', 1650),
  summary('2026-12-08', 2050),
  summary('2026-12-09', 900),
];
const WEEK_BARS = kcalBars(evaluateDays(daysOf(weekOf(TODAY)), WEEK_SUMMARIES, TODAY), [GOAL]);
const CEILING = 2300; // 2 050 + 10 %, à la centaine supérieure

const height = (element: Element | null) =>
  parseFloat((element as HTMLElement | null)?.style.height ?? '');
const bottom = (element: Element | null) =>
  parseFloat((element as HTMLElement | null)?.style.bottom ?? '');

describe('KcalChart', () => {
  it('dessine une barre par jour saisi, à l’échelle et colorée par statut', () => {
    const { container } = render(
      <KcalChart bars={WEEK_BARS} kind="week" today={TODAY} average={1850} />,
    );
    expect(container.querySelectorAll('[data-bar]')).toHaveLength(3);
    const monday = container.querySelector('[data-bar="2026-12-07"]');
    expect(height(monday)).toBeCloseTo((1650 / CEILING) * 100);
    expect(monday).toHaveClass('bg-status-ok', 'border-status-ok-ink');
    expect(container.querySelector('[data-bar="2026-12-08"]')).toHaveClass(
      'bg-status-bad',
      'border-status-bad-ink',
    );
    expect(container.querySelector('[data-bar="2026-12-09"]')).toHaveClass('opacity-50');
  });
  it('repère l’objectif de chaque jour, même vide ou à venir', () => {
    const { container } = render(
      <KcalChart bars={WEEK_BARS} kind="week" today={TODAY} average={1850} />,
    );
    const goals = container.querySelectorAll('[data-goal]');
    expect(goals).toHaveLength(7);
    expect(goals[0]).toHaveClass('border-ink'); // lisible sur la carte comme sur une barre
    expect(bottom(goals[6])).toBeCloseTo((1650 / CEILING) * 100);
    expect(screen.getByText(/^Pointillés : objectif 1\s650 kcal$/)).toBeInTheDocument();
  });
  it('signale un changement d’objectif dans la période', () => {
    const goals: Goal[] = [
      GOAL,
      { effectiveFrom: '2026-12-10', values: { ...GOAL_VALUES, kcal: 1800 } },
    ];
    const bars = kcalBars(evaluateDays(daysOf(weekOf(TODAY)), WEEK_SUMMARIES, TODAY), goals);
    render(<KcalChart bars={bars} kind="week" today={TODAY} average={1850} />);
    expect(screen.getByText(/^Pointillés : objectif de 1\s650 à 1\s800 kcal$/)).toBeInTheDocument();
  });
  it('donne les valeurs en texte pour les lecteurs d’écran', () => {
    render(<KcalChart bars={WEEK_BARS} kind="week" today={TODAY} average={1850} />);
    const table = screen.getByRole('table', { name: 'Calories par jour' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(4); // en-tête + 7, 8 et 9 décembre (jours à venir omis)
    expect(rows[1]).toHaveTextContent(
      /Lundi 7 décembre\s*1\s650 kcal\s*1\s650 kcal\s*Dans la cible/,
    );
    expect(rows[3]).toHaveTextContent(/900 kcal.*Écart, en cours/);
    expect(screen.getByText(/^moy\./)).toHaveTextContent(/^moy\.\s*1\s850\s*kcal$/);
  });
  it('n’étiquette que quelques jours sur un mois', () => {
    const month = monthOf(TODAY);
    const bars = kcalBars(evaluateDays(daysOf(month), WEEK_SUMMARIES, TODAY), [GOAL]);
    render(<KcalChart bars={bars} kind="month" today={TODAY} average={null} />);
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.queryByText('16')).toBeNull();
    expect(screen.getByText(/^moy\./)).toHaveTextContent(/^moy\.\s*–\s*kcal$/);
  });
});

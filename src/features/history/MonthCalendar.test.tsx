import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { daysOf, monthOf, type Period } from '../../domain/period';
import { evaluateDays, type DayEvaluation, type DaySummary } from '../../domain/stats';
import { GOAL_VALUES, TODAY } from '../../test/fixtures';
import { MonthCalendar } from './MonthCalendar';

const DECEMBER = monthOf(TODAY);
const summary = (day: string, kcal: number): DaySummary => ({
  day,
  totals: { ...GOAL_VALUES, kcal },
  entriesCount: 2,
  goal: GOAL_VALUES,
});
// 1er : dans la cible ; 2 : proche (1 480) ; 3 : écart (2 050) ; 4 : rien ; 9 (aujourd'hui) : dans la cible.
const EVALUATIONS = evaluateDays(
  daysOf(DECEMBER),
  [
    summary('2026-12-01', 1650),
    summary('2026-12-02', 1480),
    summary('2026-12-03', 2050),
    summary('2026-12-09', 1650),
  ],
  TODAY,
);

function renderCalendar(
  evaluations: DayEvaluation[] | null = EVALUATIONS,
  month: Period = DECEMBER,
) {
  return render(
    <MemoryRouter>
      <MonthCalendar month={month} evaluations={evaluations} today={TODAY} />
    </MemoryRouter>,
  );
}

describe('MonthCalendar', () => {
  it('donne à chaque jour la couleur, la forme et le libellé de son statut', () => {
    renderCalendar();
    const cases = [
      ['Mardi 1er décembre, Dans la cible', 'bg-status-ok-bg', 'on_target'],
      ['Mercredi 2 décembre, Proche', 'bg-status-mid-bg', 'close'],
      ['Jeudi 3 décembre, Écart', 'bg-status-bad-bg', 'off_target'],
    ] as const;
    for (const [name, background, status] of cases) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveClass(background);
      expect(link.querySelector('[data-status]')).toHaveAttribute('data-status', status);
    }
    const empty = screen.getByRole('link', { name: 'Vendredi 4 décembre, Rien saisi' });
    expect(empty.className).not.toMatch(/bg-status-/);
    expect(empty.querySelector('[data-status]')).toHaveAttribute('data-status', 'empty');
  });
  it('marque le jour en cours et mène chaque jour à l’écran Jour', () => {
    renderCalendar();
    const today = screen.getByRole('link', {
      name: 'Mercredi 9 décembre, Dans la cible, en cours',
    });
    expect(today).toHaveAttribute('aria-current', 'date');
    expect(today).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Mardi 1er décembre, Dans la cible' })).toHaveAttribute(
      'href',
      '/jour/2026-12-01',
    );
  });
  it('ne rend pas les jours à venir cliquables, sans aria-disabled sans effet', () => {
    renderCalendar();
    const future = screen.getByText('Jeudi 10 décembre, à venir');
    expect(future.closest('a')).toBeNull();
    expect(future.closest('[aria-disabled]')).toBeNull();
  });
  it('n’annonce ni ne dessine aucun statut pendant le chargement', () => {
    const { container } = renderCalendar(null);
    expect(container.querySelector('[data-status]')).toBeNull();
    expect(screen.getByRole('link', { name: 'Mardi 1er décembre' })).toBeInTheDocument();
  });
  it('affiche « 1er » comme dans le nom du jour (WCAG 2.5.3)', () => {
    renderCalendar();
    expect(screen.getByRole('link', { name: /^Mardi 1er décembre/ })).toHaveTextContent(/^1er/);
  });
  it('nomme le mois et les jours, et tient sur 6 lignes si besoin', () => {
    const november = monthOf('2026-11-15');
    renderCalendar(evaluateDays(daysOf(november), [], TODAY), november);
    const table = screen.getByRole('table', { name: 'Novembre 2026' });
    expect(within(table).getByRole('columnheader', { name: 'lundi' })).toBeInTheDocument();
    expect(within(table).getAllByRole('row')).toHaveLength(7); // en-tête + 6 semaines
  });
});

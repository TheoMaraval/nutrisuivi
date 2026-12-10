import { render, screen, within } from '@testing-library/react';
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
  it('dessine le repère du jour sélectionné dans la couleur du texte, sur le fond encre', () => {
    renderStrip('2026-12-07');
    const selected = screen.getByRole('link', { name: 'Lundi 7 décembre, Dans la cible' });
    const marker = selected.querySelector('[data-status="on_target"]');
    expect(marker).toHaveClass('bg-current');
    expect(marker?.className).not.toMatch(/status-/);
    const other = screen.getByRole('link', { name: /^Mardi 8 décembre/ });
    expect(other.querySelector('[data-status]')?.className).toMatch(/status-none-ink/);
  });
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
  it('distingue les statuts par la forme, pas seulement par la couleur', () => {
    const days = evaluateDays(
      daysOf(weekOf(TODAY)),
      [
        { day: '2026-12-07', totals: GOAL_VALUES, entriesCount: 3, goal: GOAL_VALUES },
        {
          day: '2026-12-08',
          totals: { ...GOAL_VALUES, kcal: 1850 },
          entriesCount: 3,
          goal: GOAL_VALUES,
        },
        {
          day: '2026-12-09',
          totals: { ...GOAL_VALUES, kcal: 2600 },
          entriesCount: 3,
          goal: GOAL_VALUES,
        },
      ],
      TODAY,
    );
    const { container } = render(
      <MemoryRouter>
        <WeekStrip days={days} selected={TODAY} today={TODAY} />
      </MemoryRouter>,
    );
    const shape = (status: string) =>
      container.querySelector(`[data-status="${status}"]`)?.getAttribute('class');
    const shapes = [shape('on_target'), shape('close'), shape('off_target')];
    expect(shapes.every(Boolean)).toBe(true);
    expect(new Set(shapes).size).toBe(3);
    expect(shape('close')).toContain('border-2');
    expect(shape('close')).toContain('bg-transparent');
  });
  it('dit « Sans objectif » pour un jour saisi que aucun objectif ne couvre, sans toucher aux jours vides', () => {
    const { container } = render(
      <MemoryRouter>
        <WeekStrip
          days={DAYS}
          selected={TODAY}
          today={TODAY}
          noGoalDays={new Set(['2026-12-08'])}
        />
      </MemoryRouter>,
    );
    // Lundi a un résumé (objectif en vigueur) : son statut ne change pas.
    expect(
      screen.getByRole('link', { name: 'Lundi 7 décembre, Dans la cible' }),
    ).toBeInTheDocument();
    // Mardi a des repas mais aucun résumé (pas d'objectif) : « Sans objectif ».
    expect(
      screen.getByRole('link', { name: 'Mardi 8 décembre, Sans objectif' }),
    ).toBeInTheDocument();
    // Mercredi est vide : « Rien saisi » inchangé.
    expect(
      screen.getByRole('link', { name: 'Mercredi 9 décembre, Rien saisi, en cours' }),
    ).toBeInTheDocument();
    const dash = container.querySelector('[data-status="no_goal"]');
    const dot = container.querySelector('[data-status="empty"]');
    expect(dash).not.toBeNull();
    expect(dash?.getAttribute('class')).toContain('h-0.5');
    expect(dash?.getAttribute('class')).not.toBe(dot?.getAttribute('class'));
  });
  it('masque les statuts pendant le chargement, avec un repère neutre', () => {
    const { container } = render(
      <MemoryRouter>
        <WeekStrip days={DAYS} selected={TODAY} today={TODAY} loading />
      </MemoryRouter>,
    );
    expect(screen.queryByText(/Rien saisi|Dans la cible/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Lundi 7 décembre' })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-status="loading"]')).toHaveLength(3);
  });
  it('ne rend pas les jours à venir cliquables', () => {
    renderStrip();
    const future = screen.getByText('Jeudi 10 décembre, à venir');
    expect(future.closest('a')).toBeNull();
    expect(future.closest('[aria-disabled]')).toBeNull();
  });
  it('garde la sémantique de liste explicite (Safari / VoiceOver)', () => {
    renderStrip();
    const list = screen.getByRole('list');
    expect(list).toHaveAttribute('role', 'list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(7);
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

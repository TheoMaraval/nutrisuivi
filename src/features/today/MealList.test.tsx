import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { meal, OATS_60G, quickItem } from '../../test/fixtures';
import { MealList } from './MealList';

const BREAKFAST = meal('m1', 'breakfast', [OATS_60G], { createdAt: '2026-12-09T07:00:00Z' });
const COFFEE = meal('m2', 'breakfast', [quickItem('Café au lait', 60)], {
  createdAt: '2026-12-09T07:05:00Z',
});
const DINNER = meal('m3', 'dinner', [quickItem('Soupe', 300), quickItem('Pain', 120)]);
const SNACK = meal('m4', 'snack', [quickItem('Pomme', 80)]);
const MEALS = [DINNER, COFFEE, SNACK, BREAKFAST];

function renderList(meals = MEALS, isToday = true) {
  const handlers = { onEdit: vi.fn(), onDelete: vi.fn(), onAdd: vi.fn() };
  render(<MealList meals={meals} isToday={isToday} {...handlers} />);
  return handlers;
}

describe('MealList', () => {
  it('groupe les repas par moment, dans l’ordre de la journée, avec sous-totaux', () => {
    renderList();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Petit-déjeuner',
      'Collation',
      'Dîner',
    ]);
    expect(screen.getByText('280 kcal')).toBeInTheDocument(); // 220 + 60
    expect(screen.getByText('5 saisies')).toBeInTheDocument();
    const rows = screen.getAllByRole('button', { name: /^Modifier : / });
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual([
      'Modifier : Flocons d’avoine, 220 kcal',
      'Modifier : Café au lait, 60 kcal',
      'Modifier : Pomme, 80 kcal',
      'Modifier : Soupe, Pain, 420 kcal',
    ]);
  });
  it('ouvre un repas au toucher', async () => {
    const { onEdit } = renderList();
    await userEvent.click(screen.getByRole('button', { name: 'Modifier : Pomme, 80 kcal' }));
    expect(onEdit).toHaveBeenCalledWith(SNACK);
  });
  it('supprime un repas glissé vers la gauche', () => {
    const { onDelete } = renderList();
    const row = screen.getByRole('button', { name: 'Modifier : Pomme, 80 kcal' }).parentElement!;
    fireEvent.pointerDown(row, { clientX: 300, clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(row, { clientX: 120, clientY: 12, pointerId: 1 });
    fireEvent.pointerUp(row, { clientX: 120, clientY: 12, pointerId: 1 });
    expect(onDelete).toHaveBeenCalledWith(SNACK);
  });
  it('invite à saisir le premier repas du jour', async () => {
    const { onAdd } = renderList([]);
    expect(screen.getByText('Ajoute ton premier repas')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Saisir un repas' }));
    expect(onAdd).toHaveBeenCalled();
  });
  it('signale un jour passé sans saisie', () => {
    renderList([], false);
    expect(screen.getByText('Rien de saisi ce jour-là')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Saisir un repas' })).toBeInTheDocument();
  });
});

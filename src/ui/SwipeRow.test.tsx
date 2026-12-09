import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SwipeRow } from './SwipeRow';

function setup() {
  const onSwipe = vi.fn();
  const onClick = vi.fn();
  render(
    <SwipeRow onSwipe={onSwipe} actionLabel="Supprimer">
      <button onClick={onClick}>Déjeuner</button>
    </SwipeRow>,
  );
  const button = screen.getByRole('button', { name: 'Déjeuner' });
  const row = button.parentElement!;
  return { onSwipe, onClick, button, row };
}

function swipe(row: HTMLElement, toX: number) {
  fireEvent.pointerDown(row, { clientX: 300, clientY: 20, pointerId: 1 });
  fireEvent.pointerMove(row, { clientX: toX, clientY: 22, pointerId: 1 });
  fireEvent.pointerUp(row, { clientX: toX, clientY: 22, pointerId: 1 });
}

describe('SwipeRow', () => {
  it('déclenche l’action quand on glisse assez loin vers la gauche', () => {
    const { onSwipe, row } = setup();
    swipe(row, 150);
    expect(onSwipe).toHaveBeenCalledTimes(1);
    expect(row.style.transform).toBe('translateX(0px)');
  });
  it('revient en place après un petit glissement', () => {
    const { onSwipe, row } = setup();
    swipe(row, 250);
    expect(onSwipe).not.toHaveBeenCalled();
    expect(row.style.transform).toBe('translateX(0px)');
  });
  it('ignore un glissement vers la droite ou vertical', () => {
    const { onSwipe, row } = setup();
    swipe(row, 500);
    fireEvent.pointerDown(row, { clientX: 300, clientY: 20, pointerId: 1 });
    fireEvent.pointerMove(row, { clientX: 290, clientY: 120, pointerId: 1 });
    fireEvent.pointerMove(row, { clientX: 100, clientY: 130, pointerId: 1 });
    fireEvent.pointerUp(row, { clientX: 100, clientY: 130, pointerId: 1 });
    expect(onSwipe).not.toHaveBeenCalled();
  });
  it('laisse passer un simple appui, mais pas le clic qui suit un glissement', () => {
    const { onClick, button, row } = setup();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    swipe(row, 250);
    fireEvent.click(button, { detail: 1 });
    expect(onClick).toHaveBeenCalledTimes(1);
  });
  it('laisse passer un clic clavier (detail 0) après un glissement', () => {
    const { onClick, button, row } = setup();
    swipe(row, 250);
    fireEvent.click(button, { detail: 0 });
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

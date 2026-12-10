import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLogUnreadableFavorites } from './useLogUnreadableFavorites';

const logError = vi.hoisted(() => vi.fn());
vi.mock('../../ui/logError', () => ({ logError }));

beforeEach(() => logError.mockReset());

describe('useLogUnreadableFavorites', () => {
  it('journalise une fois les favoris illisibles', () => {
    const list = [{ id: 'f1', name: 'Petit-déj' }];
    const { rerender } = renderHook(({ items }) => useLogUnreadableFavorites(items), {
      initialProps: { items: list },
    });
    rerender({ items: [...list] });
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(expect.any(Error), 'Favoris illisibles');
  });
  it('ne journalise rien sans favori illisible', () => {
    renderHook(() => useLogUnreadableFavorites([]));
    renderHook(() => useLogUnreadableFavorites(undefined));
    expect(logError).not.toHaveBeenCalled();
  });
});

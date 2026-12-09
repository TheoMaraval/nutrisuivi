import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToday } from './useToday';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 9, 23, 59, 30));
});
afterEach(() => vi.useRealTimers());

describe('useToday', () => {
  it('donne la date locale et passe au lendemain après minuit', () => {
    const { result } = renderHook(() => useToday());
    expect(result.current).toBe('2026-12-09');
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toBe('2026-12-10');
  });
  it('se met à jour quand on revient sur l’app', () => {
    const { result } = renderHook(() => useToday());
    vi.setSystemTime(new Date(2026, 11, 11, 8, 0));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe('2026-12-11');
  });
});

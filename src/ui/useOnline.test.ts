import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { goOffline, goOnline, resetOnline, setOnline } from '../test/network';
import { useOnline } from './useOnline';

afterEach(resetOnline);

describe('useOnline', () => {
  it('lit navigator.onLine au montage', () => {
    setOnline(false);
    expect(renderHook(() => useOnline()).result.current).toBe(false);
  });
  it('suit les événements offline et online du navigateur', () => {
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);
    act(() => goOffline());
    expect(result.current).toBe(false);
    act(() => goOnline());
    expect(result.current).toBe(true);
  });
});

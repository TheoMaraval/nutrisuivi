import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearAccountDeleted, markAccountDeleted, wasAccountDeleted } from './accountDeleted';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('accountDeleted', () => {
  it('vaut faux par défaut', () => {
    expect(wasAccountDeleted()).toBe(false);
  });
  it('marque puis efface', () => {
    markAccountDeleted();
    expect(wasAccountDeleted()).toBe(true);
    clearAccountDeleted();
    expect(wasAccountDeleted()).toBe(false);
  });
  it('vaut faux si sessionStorage lève', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('indisponible');
    });
    expect(wasAccountDeleted()).toBe(false);
  });
  it('ne lève pas si sessionStorage est indisponible en écriture', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('indisponible');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('indisponible');
    });
    expect(() => markAccountDeleted()).not.toThrow();
    expect(() => clearAccountDeleted()).not.toThrow();
  });
});

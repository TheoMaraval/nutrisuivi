import { afterEach, describe, expect, it, vi } from 'vitest';
import { logError } from './logError';

afterEach(() => vi.restoreAllMocks());

describe('logError', () => {
  it('envoie l’erreur et son contexte dans la console', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('boom');
    logError(error, 'Déconnexion');
    expect(spy).toHaveBeenCalledWith('[NutriSuivi] Déconnexion', error);
  });
  it('fonctionne sans contexte', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logError('panne');
    expect(spy).toHaveBeenCalledWith('[NutriSuivi]', 'panne');
  });
});

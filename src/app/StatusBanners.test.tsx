import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goOffline, goOnline, resetOnline } from '../test/network';
import { OFFLINE_MESSAGE } from '../ui/OfflineBanner';
import { StatusBanners } from './StatusBanners';

const sw = vi.hoisted(() => ({
  needRefresh: false,
  setNeedRefresh: vi.fn(),
  updateServiceWorker: vi.fn(),
  options: {} as { onRegisterError?: (error: unknown) => void },
}));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options: typeof sw.options) => {
    sw.options = options;
    return {
      needRefresh: [sw.needRefresh, sw.setNeedRefresh],
      offlineReady: [false, vi.fn()],
      updateServiceWorker: sw.updateServiceWorker,
    };
  },
}));

// Le spy reste une variable : la règle `no-console` interdit d'écrire `console.error` hors de logError.
const consoleError = vi.fn();

beforeEach(() => {
  sw.needRefresh = false;
  sw.setNeedRefresh.mockReset();
  sw.updateServiceWorker.mockReset().mockResolvedValue(undefined);
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => {
  resetOnline();
  vi.restoreAllMocks();
});

describe('StatusBanners', () => {
  it('ne montre rien en ligne et à jour', () => {
    render(<StatusBanners />);
    expect(screen.queryByText(OFFLINE_MESSAGE)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mettre à jour' })).toBeNull();
  });
  it('affiche le bandeau hors ligne puis le retire au retour du réseau', () => {
    render(<StatusBanners />);
    act(() => goOffline());
    expect(screen.getByText(OFFLINE_MESSAGE)).toBeInTheDocument();
    act(() => goOnline());
    expect(screen.queryByText(OFFLINE_MESSAGE)).toBeNull();
  });
  it('active la nouvelle version au clic sur « Mettre à jour »', async () => {
    sw.needRefresh = true;
    render(<StatusBanners />);
    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));
    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true);
  });
  it('« Plus tard » masque la proposition', async () => {
    sw.needRefresh = true;
    render(<StatusBanners />);
    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
    expect(sw.setNeedRefresh).toHaveBeenCalledWith(false);
  });
  it('journalise un échec d’enregistrement du service worker', () => {
    render(<StatusBanners />);
    sw.options.onRegisterError?.(new Error('sw'));
    expect(consoleError).toHaveBeenCalledWith('[NutriSuivi] Service worker', expect.any(Error));
  });
});

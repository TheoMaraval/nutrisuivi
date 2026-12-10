import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  canShareFile,
  canShareFiles,
  downloadBlob,
  shareFile,
  shouldShareExport,
} from './download';

describe('downloadBlob', () => {
  const createObjectURL = vi.fn(() => 'blob:fake');
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
  });

  it('clique sur un lien de téléchargement, le retire, et libère l’URL après 5 min', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      expect(document.querySelector('a[download]')).not.toBeNull();
    });
    const blob = new Blob(['x']);

    downloadBlob(blob, 'export.zip');

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(click).toHaveBeenCalledTimes(1);
    const link = click.mock.contexts[0] as HTMLAnchorElement;
    expect(link.download).toBe('export.zip');
    expect(link.href).toBe('blob:fake');
    expect(document.body.contains(link)).toBe(false);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5 * 60_000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');
  });
});

describe('partage de fichier', () => {
  const FILE = new File(['x'], 'export.json', { type: 'application/json' });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'canShare');
    Reflect.deleteProperty(navigator, 'share');
  });

  it('ne propose pas le partage sans canShare', () => {
    expect(canShareFiles()).toBe(false);
  });
  it('ne propose pas le partage si canShare refuse les fichiers', () => {
    Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true });
    expect(canShareFiles()).toBe(false);
  });
  it('propose le partage si canShare accepte un fichier', () => {
    const canShare = vi.fn(() => true);
    Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
    expect(canShareFiles()).toBe(true);
    expect(canShare).toHaveBeenCalledWith({ files: [expect.any(File)] });
  });
  it('partage le fichier', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    await expect(shareFile(FILE)).resolves.toBe('shared');
    expect(share).toHaveBeenCalledWith({ files: [FILE] });
  });
  it('une annulation du partage n’est pas une erreur', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('annulé', 'AbortError'));
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    await expect(shareFile(FILE)).resolves.toBe('cancelled');
  });
  it('relance les autres erreurs', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('refusé', 'NotAllowedError'));
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    await expect(shareFile(FILE)).rejects.toThrow('refusé');
  });
});

describe('canShareFile', () => {
  const FILE = new File(['x'], 'export.json', { type: 'application/json' });
  afterEach(() => Reflect.deleteProperty(navigator, 'canShare'));

  it('faux sans canShare', () => {
    expect(canShareFile(FILE)).toBe(false);
  });
  it('interroge le navigateur avec le vrai fichier', () => {
    const canShare = vi.fn(() => true);
    Object.defineProperty(navigator, 'canShare', { value: canShare, configurable: true });
    expect(canShareFile(FILE)).toBe(true);
    expect(canShare).toHaveBeenCalledWith({ files: [FILE] });
  });
  it('faux si le navigateur refuse ce type de fichier', () => {
    Object.defineProperty(navigator, 'canShare', { value: () => false, configurable: true });
    expect(canShareFile(FILE)).toBe(false);
  });
  it('faux si canShare lève une exception', () => {
    Object.defineProperty(navigator, 'canShare', {
      value: () => {
        throw new TypeError('refusé');
      },
      configurable: true,
    });
    expect(canShareFile(FILE)).toBe(false);
  });
});

describe('shouldShareExport', () => {
  function setup(opts: {
    canShare: boolean;
    standalone: boolean;
    coarse: boolean;
    iosStandalone?: boolean;
  }) {
    Object.defineProperty(navigator, 'canShare', {
      value: () => opts.canShare,
      configurable: true,
    });
    if (opts.iosStandalone !== undefined) {
      Object.defineProperty(navigator, 'standalone', {
        value: opts.iosStandalone,
        configurable: true,
      });
    }
    window.matchMedia = vi.fn((query: string) => ({
      matches: query.includes('standalone') ? opts.standalone : opts.coarse,
    })) as unknown as typeof window.matchMedia;
  }
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'canShare');
    Reflect.deleteProperty(navigator, 'standalone');
  });

  it('vrai : PWA installée, tactile, partage de fichiers possible', () => {
    setup({ canShare: true, standalone: true, coarse: true });
    expect(shouldShareExport()).toBe(true);
  });
  it('vrai : iOS signale le mode installé par navigator.standalone', () => {
    setup({ canShare: true, standalone: false, coarse: true, iosStandalone: true });
    expect(shouldShareExport()).toBe(true);
  });
  it('faux sur ordinateur (pointeur fin), même installé', () => {
    setup({ canShare: true, standalone: true, coarse: false });
    expect(shouldShareExport()).toBe(false);
  });
  it('faux dans un onglet de navigateur', () => {
    setup({ canShare: true, standalone: false, coarse: true });
    expect(shouldShareExport()).toBe(false);
  });
  it('faux si le partage de fichiers est impossible', () => {
    setup({ canShare: false, standalone: true, coarse: true });
    expect(shouldShareExport()).toBe(false);
  });
});

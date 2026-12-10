import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { strFromU8, unzipSync } from 'fflate';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountExport } from '../../data/accountRepo';
import { DataError } from '../../data/errors';
import { AccountPage } from './AccountPage';

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  exportData: vi.fn(),
  downloadBlob: vi.fn(),
  shouldShareExport: vi.fn(),
  shareFile: vi.fn(),
  canShareFile: vi.fn(),
}));
vi.mock('../../data/repos', () => ({
  getRepos: () => ({
    auth: { signOut: mocks.signOut },
    account: { exportData: mocks.exportData },
  }),
}));
vi.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ session: { user: { email: 'theo@example.com' } } }),
}));
vi.mock('../../ui/download', () => ({
  downloadBlob: mocks.downloadBlob,
  shouldShareExport: mocks.shouldShareExport,
  shareFile: mocks.shareFile,
  canShareFile: mocks.canShareFile,
}));
vi.mock('./DeleteAccountSheet', () => ({
  DeleteAccountSheet: ({ open }: { open: boolean }) =>
    open ? <p>Panneau de suppression</p> : null,
}));

const DATA: AccountExport = {
  profile: null,
  goals: [],
  foods: [],
  meals: [],
  meal_items: [],
  favorite_meals: [],
};

function renderPage() {
  render(
    <MemoryRouter>
      <AccountPage />
    </MemoryRouter>,
  );
}

const consoleError = vi.fn();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.signOut.mockReset().mockResolvedValue(undefined);
  mocks.exportData.mockReset().mockResolvedValue(DATA);
  mocks.downloadBlob.mockReset();
  mocks.shouldShareExport.mockReset().mockReturnValue(false);
  mocks.shareFile.mockReset().mockResolvedValue('shared');
  mocks.canShareFile.mockReset().mockReturnValue(true);
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('AccountPage', () => {
  it('explique comment ouvrir les CSV dans Excel', () => {
    renderPage();
    expect(screen.getByText(/Données › À partir d’un fichier texte\/CSV/)).toBeInTheDocument();
  });

  it('affiche l’email et mène au changement de mot de passe', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Compte' })).toBeInTheDocument();
    expect(screen.getByText('Connecté avec theo@example.com')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Changer le mot de passe/ })).toHaveAttribute(
      'href',
      '/reglages/mot-de-passe',
    );
    expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute('href', '/reglages');
  });

  describe('export par téléchargement', () => {
    it('exporte en JSON', async () => {
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Exporter en JSON' }));
      expect(mocks.exportData).toHaveBeenCalled();
      expect(mocks.downloadBlob).toHaveBeenCalledWith(
        expect.any(Blob),
        'nutrisuivi-export-2026-12-09.json',
      );
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Export prêt : nutrisuivi-export-2026-12-09.json',
      );
    });
    it('exporte en CSV (zip)', async () => {
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Exporter en CSV (zip)' }));
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Export prêt : nutrisuivi-export-2026-12-09.zip',
      );
      expect(mocks.downloadBlob).toHaveBeenCalledWith(
        expect.any(Blob),
        'nutrisuivi-export-2026-12-09.zip',
      );
      const blob = mocks.downloadBlob.mock.calls[0][0] as Blob;
      const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
      const exportedAt = new Date(2026, 11, 9, 12, 0).toISOString();
      const about = files['a_propos.csv'];
      // Le décodeur retire le BOM : on le vérifie sur les octets.
      expect([...about.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
      expect(strFromU8(about)).toBe(
        `app,exported_at,email\r\nNutriSuivi,${exportedAt},theo@example.com\r\n`,
      );
    });
    it('affiche et journalise l’échec de l’export', async () => {
      mocks.exportData.mockRejectedValue(new DataError('Réseau indisponible.'));
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Exporter en JSON' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible.');
      expect(consoleError).toHaveBeenCalledWith(
        '[NutriSuivi] Export des données',
        expect.any(DataError),
      );
      expect(mocks.downloadBlob).not.toHaveBeenCalled();
    });
  });

  describe('export par partage (PWA installée sur appareil tactile)', () => {
    beforeEach(() => mocks.shouldShareExport.mockReturnValue(true));

    it('prépare le fichier sans le télécharger, puis l’enregistre dans le geste', async () => {
      renderPage();
      expect(screen.queryByRole('button', { name: 'Exporter en JSON' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Préparer l’export JSON' }));
      expect(await screen.findByRole('status')).toHaveTextContent(
        'Export prêt : nutrisuivi-export-2026-12-09.json',
      );
      expect(mocks.downloadBlob).not.toHaveBeenCalled();
      expect(mocks.shareFile).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole('button', { name: 'Enregistrer le fichier' }));
      expect(mocks.shareFile).toHaveBeenCalledTimes(1);
      const file = mocks.shareFile.mock.calls[0]?.[0] as File;
      expect(file).toBeInstanceOf(File);
      expect(file.name).toBe('nutrisuivi-export-2026-12-09.json');
      expect(file.type).toBe('application/json');
      expect(mocks.downloadBlob).not.toHaveBeenCalled();
    });
    it.each([
      ['JSON', 'Préparer l’export JSON', 'nutrisuivi-export-2026-12-09.json'],
      ['zip', 'Préparer l’export CSV (zip)', 'nutrisuivi-export-2026-12-09.zip'],
    ])(
      'télécharge directement si le navigateur refuse de partager le fichier %s',
      async (_kind, buttonName, fileName) => {
        mocks.canShareFile.mockReturnValue(false);
        renderPage();
        await userEvent.click(screen.getByRole('button', { name: buttonName }));
        expect(await screen.findByRole('status')).toHaveTextContent(`Export prêt : ${fileName}`);
        expect(mocks.canShareFile).toHaveBeenCalledWith(expect.any(File));
        expect(mocks.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), fileName);
        expect(
          screen.queryByRole('button', { name: 'Enregistrer le fichier' }),
        ).not.toBeInTheDocument();
      },
    );
    it('prépare le zip CSV', async () => {
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Préparer l’export CSV (zip)' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer le fichier' }));
      const file = mocks.shareFile.mock.calls[0]?.[0] as File;
      expect(file.name).toBe('nutrisuivi-export-2026-12-09.zip');
      expect(file.type).toBe('application/zip');
    });
    it('une annulation du partage n’affiche aucune erreur', async () => {
      mocks.shareFile.mockResolvedValue('cancelled');
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Préparer l’export JSON' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer le fichier' }));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Enregistrer le fichier' })).toBeInTheDocument();
    });
    it('affiche et journalise un partage refusé', async () => {
      mocks.shareFile.mockRejectedValue(new DOMException('refusé', 'NotAllowedError'));
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Préparer l’export JSON' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Enregistrer le fichier' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Impossible d’enregistrer le fichier',
      );
      expect(consoleError).toHaveBeenCalledWith(
        '[NutriSuivi] Partage de l’export',
        expect.any(DOMException),
      );
    });
    it('une nouvelle préparation remplace le fichier précédent', async () => {
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Préparer l’export JSON' }));
      await screen.findByRole('button', { name: 'Enregistrer le fichier' });
      await userEvent.click(screen.getByRole('button', { name: 'Préparer l’export CSV (zip)' }));
      expect(await screen.findByRole('status')).toHaveTextContent('.zip');
    });
    it('affiche l’échec de la préparation', async () => {
      mocks.exportData.mockRejectedValue(new DataError('Réseau indisponible.'));
      renderPage();
      await userEvent.click(screen.getByRole('button', { name: 'Préparer l’export JSON' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible.');
      expect(
        screen.queryByRole('button', { name: 'Enregistrer le fichier' }),
      ).not.toBeInTheDocument();
    });
  });

  it('déconnecte au clic', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalled();
  });
  it('affiche un message si la déconnexion échoue, et journalise l’erreur', async () => {
    mocks.signOut.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(consoleError).toHaveBeenCalledWith('[NutriSuivi] Déconnexion', expect.any(Error));
  });
  it('ne déconnecte qu’une fois en cas de double clic', async () => {
    mocks.signOut.mockReturnValue(new Promise(() => {}));
    renderPage();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });
  it('ouvre le panneau de suppression du compte', async () => {
    renderPage();
    expect(screen.queryByText('Panneau de suppression')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    expect(screen.getByText('Panneau de suppression')).toBeInTheDocument();
  });
});

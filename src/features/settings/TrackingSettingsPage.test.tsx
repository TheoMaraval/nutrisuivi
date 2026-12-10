import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { TrackingSettingsPage } from './TrackingSettingsPage';

const mocks = vi.hoisted(() => ({
  profile: {} as { data?: unknown; isError?: boolean; error?: unknown; refetch?: () => void },
  update: vi.fn(),
  logError: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useProfile: () => mocks.profile,
  useUpdateProfile: () => ({ mutateAsync: mocks.update }),
}));
vi.mock('../../ui/logError', () => ({ logError: mocks.logError }));

const PROFILE = {
  userId: 'u1',
  displayName: 'Théo',
  tolerances: { kcalPct: 10, macroPct: 15 },
  extraNutrients: ['fiber'],
  consentedAt: '2026-12-01T10:00:00Z',
};

function renderPage() {
  render(
    <MemoryRouter>
      <TrackingSettingsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mocks.profile = { data: PROFILE, isError: false, refetch: vi.fn() };
  mocks.update.mockReset().mockResolvedValue(PROFILE);
  mocks.logError.mockReset();
});

describe('TrackingSettingsPage', () => {
  it('préremplit les tolérances et les nutriments suivis', () => {
    renderPage();
    expect(screen.getByLabelText('Tolérance sur les kcal (%)')).toHaveValue('10');
    expect(screen.getByLabelText('Tolérance sur chaque macro (%)')).toHaveValue('15');
    expect(screen.getByRole('checkbox', { name: 'Fibres' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Sel' })).not.toBeChecked();
  });
  it('explique les couleurs avec les valeurs saisies', async () => {
    renderPage();
    const kcal = screen.getByLabelText('Tolérance sur les kcal (%)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, '8');
    expect(screen.getByText(/écart d’au plus 8 % sur les kcal/)).toBeInTheDocument();
  });
  it('affiche « … » tant que la tolérance saisie n’est pas un entier', async () => {
    renderPage();
    const kcal = screen.getByLabelText('Tolérance sur les kcal (%)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, 'abc');
    expect(screen.getByText(/écart d’au plus … % sur les kcal/)).toBeInTheDocument();
  });
  it('regroupe les cases sous « Nutriments suivis »', () => {
    renderPage();
    expect(screen.getByRole('group', { name: 'Nutriments suivis' })).toBeInTheDocument();
  });
  it('enregistre les réglages de cet utilisateur', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Sel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.update).toHaveBeenCalledWith({
      userId: 'u1',
      patch: { tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: ['fiber', 'salt'] },
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Réglages enregistrés.');
  });
  it('enregistre aucun nutriment suivi', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Fibres' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ patch: expect.objectContaining({ extraNutrients: [] }) }),
    );
  });
  it('affiche l’erreur de validation et n’enregistre pas', async () => {
    renderPage();
    const macro = screen.getByLabelText('Tolérance sur chaque macro (%)');
    await userEvent.clear(macro);
    await userEvent.type(macro, '60');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('50 % maximum.')).toBeInTheDocument();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('affiche l’échec d’enregistrement', async () => {
    mocks.update.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
  });
  it('efface « Réglages enregistrés. » à la modification suivante', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Réglages enregistrés.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Sel' }));
    expect(screen.queryByText('Réglages enregistrés.')).not.toBeInTheDocument();
  });
  it('met le focus sur « Réglages enregistrés. » après l’enregistrement', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    const message = await screen.findByText('Réglages enregistrés.');
    expect(message).toHaveFocus();
  });
  it('journalise une erreur inattendue d’enregistrement', async () => {
    const boom = new Error('boom');
    mocks.update.mockRejectedValueOnce(boom);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await screen.findByRole('alert');
    expect(mocks.logError).toHaveBeenCalledWith(boom, 'Enregistrement du suivi');
  });
  it('n’affiche pas le message et garde le focus si on tape pendant l’envoi', async () => {
    let resolve: (value: unknown) => void = () => {};
    mocks.update.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    const kcal = screen.getByLabelText('Tolérance sur les kcal (%)');
    await userEvent.type(kcal, '5');
    await act(async () => resolve(PROFILE));
    expect(screen.queryByText('Réglages enregistrés.')).not.toBeInTheDocument();
    expect(kcal).toHaveFocus();
  });
  it('ne journalise pas une DataError', async () => {
    mocks.update.mockRejectedValueOnce(new DataError('Pas de connexion.'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion.');
    expect(mocks.logError).not.toHaveBeenCalled();
  });
  it('propose de réessayer si le profil ne se charge pas', async () => {
    mocks.profile = { isError: true, error: new Error('x'), refetch: vi.fn() };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(mocks.profile.refetch).toHaveBeenCalled();
  });
});

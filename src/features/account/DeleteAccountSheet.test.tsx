import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { wasAccountDeleted } from '../auth/accountDeleted';
import { DeleteAccountSheet } from './DeleteAccountSheet';

const mocks = vi.hoisted(() => ({ deleteAccount: vi.fn() }));
vi.mock('../../data/repos', () => ({
  getRepos: () => ({ account: { deleteAccount: mocks.deleteAccount } }),
}));

const onClose = vi.fn();

function renderSheet() {
  render(<DeleteAccountSheet open onClose={onClose} />);
}
const confirmButton = () => screen.getByRole('button', { name: 'Supprimer définitivement' });

beforeEach(() => {
  sessionStorage.clear();
  onClose.mockClear();
  mocks.deleteAccount.mockReset().mockResolvedValue(undefined);
});

describe('DeleteAccountSheet', () => {
  it('explique les conséquences', () => {
    renderSheet();
    expect(screen.getByRole('dialog', { name: 'Supprimer ton compte ?' })).toBeInTheDocument();
    expect(screen.getByText('ton compte et ton email ;')).toBeInTheDocument();
    expect(screen.getByText('tes objectifs, aliments, repas et favoris.')).toBeInTheDocument();
    expect(screen.getByText(/impossible à annuler/)).toBeInTheDocument();
  });
  it('n’active la suppression qu’avec le mot de confirmation (casse et espaces ignorés)', async () => {
    renderSheet();
    const field = screen.getByLabelText('Pour confirmer, écris SUPPRIMER');
    expect(confirmButton()).toBeDisabled();
    await userEvent.type(field, 'supprim');
    expect(confirmButton()).toBeDisabled();
    await userEvent.type(field, 'er ');
    expect(confirmButton()).toBeEnabled();
  });
  it('pose le drapeau puis supprime le compte', async () => {
    mocks.deleteAccount.mockImplementation(() => {
      expect(wasAccountDeleted()).toBe(true);
      return Promise.resolve();
    });
    renderSheet();
    await userEvent.type(screen.getByLabelText(/Pour confirmer/), 'SUPPRIMER');
    await userEvent.click(confirmButton());
    expect(mocks.deleteAccount).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('nutrisuivi.accountDeleted')).toBe('1');
  });
  it('en cas d’échec, affiche l’erreur, efface le drapeau et rend le bouton utilisable', async () => {
    mocks.deleteAccount.mockRejectedValue(new DataError('Réseau indisponible.'));
    renderSheet();
    await userEvent.type(screen.getByLabelText(/Pour confirmer/), 'SUPPRIMER');
    await userEvent.click(confirmButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible.');
    expect(wasAccountDeleted()).toBe(false);
    expect(confirmButton()).not.toHaveAttribute('aria-disabled');
    expect(confirmButton()).toBeEnabled();
  });
  it('désactive correcteur et majuscules automatiques sur le champ de confirmation', () => {
    renderSheet();
    const field = screen.getByLabelText(/Pour confirmer/);
    expect(field).toHaveAttribute('spellcheck', 'false');
    expect(field).toHaveAttribute('autocorrect', 'off');
    expect(field).toHaveAttribute('autocapitalize', 'characters');
  });
  it('journalise un échec inattendu et affiche le message générique', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.deleteAccount.mockRejectedValue(new Error('boom'));
    renderSheet();
    await userEvent.type(screen.getByLabelText(/Pour confirmer/), 'SUPPRIMER');
    await userEvent.click(confirmButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(consoleError).toHaveBeenCalledWith(
      '[NutriSuivi] Suppression du compte',
      expect.any(Error),
    );
    consoleError.mockRestore();
  });
  it('ne journalise pas une erreur attendue (DataError)', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.deleteAccount.mockRejectedValue(new DataError('Réseau indisponible.'));
    renderSheet();
    await userEvent.type(screen.getByLabelText(/Pour confirmer/), 'SUPPRIMER');
    await userEvent.click(confirmButton());
    await screen.findByRole('alert');
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });
  it('remet le mot et l’erreur à zéro après Annuler puis réouverture', async () => {
    mocks.deleteAccount.mockRejectedValue(new DataError('Réseau indisponible.'));
    function Host() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button onClick={() => setOpen(true)}>rouvrir</button>
          <DeleteAccountSheet open={open} onClose={() => setOpen(false)} />
        </>
      );
    }
    render(<Host />);
    await userEvent.type(screen.getByLabelText(/Pour confirmer/), 'SUPPRIMER');
    await userEvent.click(confirmButton());
    await screen.findByRole('alert');
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    await userEvent.click(screen.getByRole('button', { name: 'rouvrir' }));
    expect(screen.getByLabelText(/Pour confirmer/)).toHaveValue('');
    expect(confirmButton()).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('Annuler ferme le panneau sans rien supprimer', async () => {
    renderSheet();
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onClose).toHaveBeenCalled();
    expect(mocks.deleteAccount).not.toHaveBeenCalled();
  });
});

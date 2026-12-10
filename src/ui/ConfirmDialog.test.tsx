import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

function renderDialog(props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const onConfirm = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <ConfirmDialog
      open
      title="Supprimer cet objectif ?"
      confirmLabel="Supprimer"
      onConfirm={onConfirm}
      onClose={onClose}
      {...props}
    >
      Les jours concernés reprendront l’objectif précédent.
    </ConfirmDialog>,
  );
  return { onConfirm, onClose };
}

describe('ConfirmDialog', () => {
  it('affiche le titre, le message et confirme', async () => {
    const { onConfirm } = renderDialog();
    expect(screen.getByRole('dialog', { name: 'Supprimer cet objectif ?' })).toBeInTheDocument();
    expect(screen.getByText(/reprendront l’objectif précédent/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
  it('« Annuler » ferme sans confirmer', async () => {
    const { onConfirm, onClose } = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
  it('affiche l’erreur fournie', () => {
    renderDialog({ error: 'La suppression a échoué.' });
    expect(screen.getByRole('alert')).toHaveTextContent('La suppression a échoué.');
  });
  it('en mode danger, le bouton de confirmation est rouge', () => {
    renderDialog({ danger: true });
    expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveClass('bg-status-bad-ink');
  });
  it('pendant l’envoi, le bouton est occupé et Annuler désactivé', () => {
    renderDialog({ pending: true });
    expect(screen.getByRole('button', { name: /Supprimer/ })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
  });
});

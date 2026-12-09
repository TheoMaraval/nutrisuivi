import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Sheet } from './Sheet';

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>ouvrir</button>
      <Sheet
        open={open}
        title="Ajouter"
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        footer={<button>valider</button>}
      >
        <button>premier</button>
      </Sheet>
    </>
  );
}

describe('Sheet', () => {
  it('ne rend rien fermé', () => {
    render(<Sheet open={false} title="Ajouter" onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('s’ouvre en dialogue modal nommé, prend le focus et bloque le défilement', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('ouvrir'));
    const dialog = screen.getByRole('dialog', { name: 'Ajouter' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');
  });
  it('se ferme avec Échap, le bouton Fermer ou le fond, et rend le focus', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByText('ouvrir');
    await userEvent.click(opener);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await userEvent.click(opener);
    await userEvent.click(document.querySelector('[data-sheet-backdrop]')!);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
  it('garde le focus clavier dans le panneau', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('ouvrir'));
    screen.getByText('valider').focus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByText('valider')).toHaveFocus();
  });
});

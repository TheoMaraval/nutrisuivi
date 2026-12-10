import { act, render, screen } from '@testing-library/react';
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
  it('prend en compte busy après le montage', async () => {
    const onClose = vi.fn();
    const { rerender } = render(<Sheet open title="Ajouter" onClose={onClose} />);
    rerender(<Sheet open busy title="Ajouter" onClose={onClose} />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    rerender(<Sheet open busy={false} title="Ajouter" onClose={onClose} />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
  it('occupé : bouton Fermer désactivé, Échap et fond sans effet', async () => {
    const onClose = vi.fn();
    render(
      <Sheet open busy title="Ajouter" onClose={onClose}>
        <button>premier</button>
      </Sheet>,
    );
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(document.querySelector('[data-sheet-backdrop]') as HTMLElement);
    expect(onClose).not.toHaveBeenCalled();
  });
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
  it('rend le focus au déclencheur après Fermer et après un clic sur le fond', async () => {
    render(<Harness />);
    const opener = screen.getByText('ouvrir');
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(opener).toHaveFocus();
    await userEvent.click(opener);
    await userEvent.click(document.querySelector('[data-sheet-backdrop]')!);
    expect(opener).toHaveFocus();
  });
  it('reste ouvert après un clic à l’intérieur du panneau', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('ouvrir'));
    await userEvent.click(screen.getByText('premier'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
  it('se ferme avec Échap même si le focus est sur le body', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('ouvrir'));
    const first = screen.getByText('premier');
    act(() => first.focus());
    act(() => first.blur());
    expect(document.body).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('ramène Tab du body vers le premier élément, Maj+Tab vers le dernier', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('ouvrir'));
    act(() => screen.getByRole('dialog').blur());
    expect(document.body).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
    act(() => screen.getByRole('button', { name: 'Fermer' }).blur());
    await userEvent.tab({ shift: true });
    expect(screen.getByText('valider')).toHaveFocus();
  });
  it('ne rétablit le défilement qu’à la fermeture du dernier panneau', () => {
    document.body.style.overflow = 'auto';
    const { rerender } = render(
      <>
        <Sheet open title="A" onClose={() => {}} />
        <Sheet open title="B" onClose={() => {}} />
      </>,
    );
    expect(document.body.style.overflow).toBe('hidden');
    rerender(
      <>
        <Sheet open={false} title="A" onClose={() => {}} />
        <Sheet open title="B" onClose={() => {}} />
      </>,
    );
    expect(document.body.style.overflow).toBe('hidden');
    rerender(
      <>
        <Sheet open={false} title="A" onClose={() => {}} />
        <Sheet open={false} title="B" onClose={() => {}} />
      </>,
    );
    expect(document.body.style.overflow).toBe('auto');
    document.body.style.overflow = '';
  });
});

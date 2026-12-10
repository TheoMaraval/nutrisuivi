import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('est un bouton simple par défaut', () => {
    render(<Button>Valider</Button>);
    expect(screen.getByRole('button', { name: 'Valider' })).toHaveAttribute('type', 'button');
  });
  it('s’annonce occupé pendant le chargement sans perdre le focus', () => {
    render(
      <Button type="submit" loading>
        Valider
      </Button>,
    );
    const button = screen.getByRole('button', { name: /Valider/ });
    expect(button).not.toBeDisabled();
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveTextContent('Envoi en cours…');
  });
  it('ignore les clics et n’envoie pas le formulaire pendant le chargement', async () => {
    const onClick = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <input aria-label="Email" />
        <Button type="submit" loading onClick={onClick}>
          Valider
        </Button>
      </form>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Valider/ }));
    await user.type(screen.getByLabelText('Email'), 'a{Enter}');
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('transmet le clic hors chargement', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Valider</Button>);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Valider' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
  it('reste nativement désactivé avec disabled', () => {
    render(<Button disabled>Valider</Button>);
    expect(screen.getByRole('button', { name: 'Valider' })).toBeDisabled();
  });
  it('la variante danger utilise la teinte destructive lisible', () => {
    render(<Button variant="danger">Supprimer</Button>);
    expect(screen.getByRole('button', { name: 'Supprimer' })).toHaveClass('bg-status-bad-ink');
  });
});

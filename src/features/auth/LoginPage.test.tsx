import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { LoginPage } from './LoginPage';

const auth = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

function renderPage() {
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
}

beforeEach(() => auth.signIn.mockReset().mockResolvedValue(undefined));

describe('LoginPage', () => {
  it('valide les champs avant d’appeler Supabase', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByText('Saisis ton email.')).toBeInTheDocument();
    expect(screen.getByText('Saisis ton mot de passe.')).toBeInTheDocument();
    expect(auth.signIn).not.toHaveBeenCalled();
  });
  it('se connecte avec les identifiants saisis', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(auth.signIn).toHaveBeenCalledWith({ email: 'theo@exemple.fr', password: 'secret123' });
  });
  it('affiche l’erreur traduite', async () => {
    auth.signIn.mockRejectedValueOnce(new DataError('Email ou mot de passe incorrect.'));
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'faux');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou mot de passe incorrect.');
  });
  it('propose l’inscription et le mot de passe oublié', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
    expect(screen.getByRole('link', { name: 'Mot de passe oublié ?' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
  });
});

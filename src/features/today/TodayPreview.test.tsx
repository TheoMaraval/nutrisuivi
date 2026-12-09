import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TodayPreview } from './TodayPreview';

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  profile: { data: { displayName: 'Théo' } as { displayName: string | null } | undefined },
}));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth: { signOut: mocks.signOut } }) }));
vi.mock('../../data/queries', () => ({ useProfile: () => mocks.profile }));

beforeEach(() => {
  mocks.signOut.mockReset().mockResolvedValue(undefined);
  mocks.profile = { data: { displayName: 'Théo' } };
});

describe('TodayPreview', () => {
  it('affiche l’écran Aujourd’hui avec les anneaux calculés par le domaine', () => {
    render(<TodayPreview />);
    expect(screen.getByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    // 60 g de flocons (220 kcal) + déjeuner (618 kcal) = 838 kcal
    expect(screen.getByRole('img', { name: /^Énergie : 838 sur 1\s650 kcal/ })).toBeInTheDocument();
    expect(screen.getByText('812')).toBeInTheDocument(); // kcal restantes
    expect(screen.getByText(/En cours/)).toBeInTheDocument();
  });
  it('affiche une tuile par macro', () => {
    render(<TodayPreview />);
    for (const label of ['Protéines', 'Lipides', 'Glucides']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
  it('salue par le prénom, ou sobrement sans prénom', () => {
    const { unmount } = render(<TodayPreview />);
    expect(screen.getByText('Bonjour Théo')).toBeInTheDocument();
    unmount();
    mocks.profile = { data: { displayName: null } };
    render(<TodayPreview />);
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
  });
  it('déconnecte au clic', async () => {
    render(<TodayPreview />);
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalled();
  });
  it('affiche un message d’erreur si la déconnexion échoue', async () => {
    mocks.signOut.mockRejectedValue(new Error('boom'));
    render(<TodayPreview />);
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
  });
  it('ne déconnecte qu’une fois en cas de double clic', async () => {
    mocks.signOut.mockReturnValue(new Promise(() => {}));
    render(<TodayPreview />);
    const button = screen.getByRole('button', { name: 'Se déconnecter' });
    await userEvent.dblClick(button);
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SettingsSubpage } from './SettingsSubpage';

function Where() {
  const { pathname } = useLocation();
  return <p data-testid="where">{pathname}</p>;
}

function Moves() {
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => void navigate(-1)}>
        Reculer
      </button>
      <button type="button" onClick={() => void navigate(1)}>
        Avancer
      </button>
    </>
  );
}

type Entry = string | { pathname: string; state: unknown };

function renderAt(entries: Entry[]) {
  render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        <Route path="/" element={<p>Accueil</p>} />
        <Route path="/reglages" element={<p>Sommaire</p>} />
        <Route
          path="/reglages/objectifs"
          element={<SettingsSubpage title="Objectifs">contenu</SettingsSubpage>}
        />
      </Routes>
      <Where />
      <Moves />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;

describe('SettingsSubpage', () => {
  it('revient en arrière quand on vient du sommaire des Réglages', async () => {
    renderAt(['/reglages', { pathname: '/reglages/objectifs', state: { backTo: '/reglages' } }]);
    await userEvent.click(screen.getByRole('link', { name: 'Réglages' }));
    expect(where()).toBe('/reglages');
    // La sous-page est restée devant : c'était bien un retour arrière.
    await userEvent.click(screen.getByRole('button', { name: 'Avancer' }));
    expect(where()).toBe('/reglages/objectifs');
  });
  it('ne recule pas sur un clic avec une touche de modification', async () => {
    renderAt(['/reglages', { pathname: '/reglages/objectifs', state: { backTo: '/reglages' } }]);
    const link = screen.getByRole('link', { name: 'Réglages' });
    // Une instance partagée garde la touche enfoncée entre les appels.
    const user = userEvent.setup();
    await user.keyboard('{Control>}');
    await user.click(link);
    await user.keyboard('{/Control}');
    // Le lien suit son comportement normal (le routeur ne navigue pas) : pas de retour arrière.
    expect(where()).toBe('/reglages/objectifs');
  });
  it('remplace la sous-page quand on y arrive directement', async () => {
    renderAt(['/', '/reglages/objectifs']);
    await userEvent.click(screen.getByRole('link', { name: 'Réglages' }));
    expect(where()).toBe('/reglages');
    await userEvent.click(screen.getByRole('button', { name: 'Reculer' }));
    expect(where()).toBe('/');
  });
});

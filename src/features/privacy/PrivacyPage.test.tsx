import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PrivacyPage } from './PrivacyPage';

function renderFrom(initialEntries: string[]) {
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route path="/confidentialite" element={<PrivacyPage />} />
        <Route
          path="/inscription"
          element={
            <>
              <p>page inscription</p>
              <Link to="/confidentialite">voir</Link>
            </>
          }
        />
        <Route path="/" element={<p>page accueil</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PrivacyPage', () => {
  it('décrit les données, l’hébergement, la conservation et les droits', () => {
    renderFrom(['/confidentialite']);
    expect(screen.getByRole('heading', { name: 'Confidentialité' })).toBeInTheDocument();
    for (const section of [
      'Données conservées',
      'Pourquoi',
      'Où',
      'Combien de temps',
      'Tes droits',
    ]) {
      expect(screen.getByRole('heading', { name: section })).toBeInTheDocument();
    }
    const where = screen.getByRole('heading', { name: 'Où' }).parentElement!;
    expect(where).toHaveTextContent(/Supabase/);
    expect(where).toHaveTextContent(/Union européenne/);
    expect(where).toHaveTextContent(/GitHub Pages/);
    expect(where).toHaveTextContent(/adresse IP/);
    expect(where).toHaveTextContent(/Brevo/);
    const retention = screen.getByRole('heading', { name: 'Combien de temps' }).parentElement!;
    expect(retention).toHaveTextContent(/suppression de ton compte/);
    expect(retention).toHaveTextContent(
      'Les journaux techniques de Supabase et de Brevo (connexions, envois d’emails) sont conservés un temps limité par ces services.',
    );
  });
  it('liste exactement ce qui est stocké et les journaux de connexion', () => {
    renderFrom(['/confidentialite']);
    const stored = screen.getByRole('heading', { name: 'Données conservées' }).parentElement!;
    for (const item of [
      /prénom/,
      /tolérances/,
      /nutriments/,
      /date de ton consentement/,
      /objectifs/,
      /aliments personnels/,
      /repas/,
      /favoris/,
      /vérifié à l’inscription/,
      /adresse IP/,
    ]) {
      expect(stored).toHaveTextContent(item);
    }
  });
  it('indique où exporter ses données et supprimer son compte', () => {
    renderFrom(['/confidentialite']);
    const rights = screen.getByRole('heading', { name: 'Tes droits' }).parentElement!;
    expect(rights).toHaveTextContent(/Réglages › Compte/);
    expect(rights).toHaveTextContent(/exporter/);
    expect(rights).toHaveTextContent(/JSON ou CSV/);
    expect(rights).toHaveTextContent(/supprimer ton compte/);
    expect(rights).toHaveTextContent(/propriétaire de l’app/);
    expect(rights).not.toHaveTextContent(/seront disponibles/);
  });
  it('« Retour » revient à la page précédente de l’app', async () => {
    renderFrom(['/inscription']);
    await userEvent.click(screen.getByRole('link', { name: 'voir' }));
    await userEvent.click(screen.getByRole('link', { name: 'Retour' }));
    expect(screen.getByText('page inscription')).toBeInTheDocument();
  });
  it('« Retour » laisse le comportement normal pour un clic modifié', async () => {
    const user = userEvent.setup();
    renderFrom(['/inscription']);
    await user.click(screen.getByRole('link', { name: 'voir' }));
    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('link', { name: 'Retour' }));
    await user.keyboard('{/Control}');
    expect(screen.queryByText('page inscription')).not.toBeInTheDocument();
  });
  it('« Retour » mène à l’accueil quand la page est ouverte directement', async () => {
    renderFrom(['/confidentialite']);
    const back = screen.getByRole('link', { name: 'Retour' });
    expect(back).toHaveAttribute('href', '/');
    await userEvent.click(back);
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
});

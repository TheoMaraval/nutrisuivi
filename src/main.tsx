import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/manrope';
import './styles/tokens.css';
import { App } from './app/App';
import { consumeAuthLinkError } from './features/auth/authLinkError';

// Avant tout rendu : HashRouter lirait `#error=…` comme un chemin, et le client Supabase (créé
// plus tard, dans l'effet d'AuthProvider) n'a rien à faire de ces paramètres d'erreur.
const linkError = consumeAuthLinkError(window.location, window.history);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App linkError={linkError} />
  </StrictMode>,
);

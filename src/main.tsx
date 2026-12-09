import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/manrope';
import './styles/tokens.css';
import { App } from './app/App';
import { moveEmailLinkToRoute } from './features/auth/emailLink';
import { consumeAuthLinkError } from './features/auth/authLinkError';

// Avant tout rendu : un lien d'email (`?token_hash=…`) devient la route `#/lien`, et HashRouter
// lirait `#error=…` comme un chemin. Le client Supabase (créé plus tard, dans AuthProvider) n'a
// rien à faire de ces paramètres.
moveEmailLinkToRoute(window.location, window.history);
const linkError = consumeAuthLinkError(window.location, window.history);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App linkError={linkError} />
  </StrictMode>,
);

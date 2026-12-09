import { Outlet, useLocation } from 'react-router';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { logError } from '../ui/logError';

/**
 * Une limite d'erreur par écran (spec §9), remise à zéro à chaque changement d'adresse. `resetKey`
 * plutôt qu'une `key` : passer d'un jour à l'autre ne remonte pas l'écran (focus conservé).
 */
export function ScreenBoundary() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary resetKey={pathname} onError={(error) => logError(error, `Écran ${pathname}`)}>
      <Outlet />
    </ErrorBoundary>
  );
}

import { Navigate, Outlet, useLocation, type Location } from 'react-router';
import { userMessage } from '../data/errors';
import { useGoals } from '../data/queries';
import { useAuth } from '../features/auth/AuthProvider';
import { Button } from '../ui/Button';
import { Splash } from '../ui/Splash';

const NEW_PASSWORD_PATH = '/nouveau-mot-de-passe';
/** Pages où l'on ne revient pas après la connexion : mot de passe en cours de changement, pages invités. */
const NO_RETURN_PATHS = new Set([
  NEW_PASSWORD_PATH,
  '/connexion',
  '/inscription',
  '/mot-de-passe-oublie',
]);

/** Après un lien « mot de passe oublié », toute navigation mène au choix du nouveau mot de passe. */
export function RecoveryRedirect() {
  const { recovering } = useAuth();
  const { pathname } = useLocation();
  if (recovering && pathname !== NEW_PASSWORD_PATH) {
    return <Navigate to={NEW_PASSWORD_PATH} replace />;
  }
  return <Outlet />;
}

/**
 * Le choix d'un nouveau mot de passe n'est ouvert qu'après un lien de récupération :
 * sans lui, un appareil resté connecté suffirait à changer le mot de passe.
 * À placer sous RequireAuth (qui renvoie un visiteur déconnecté vers la connexion).
 */
export function RequireRecovery() {
  const { recovering } = useAuth();
  if (!recovering) return <Navigate to="/" replace />;
  return <Outlet />;
}

/** Pages réservées aux visiteurs non connectés : une fois connecté, retour à la page demandée. */
export function GuestOnly() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (session) {
    const from = (location.state as { from?: Location } | null)?.from;
    const usable = from && !NO_RETURN_PATHS.has(from.pathname);
    return <Navigate to={usable ? from : '/'} replace />;
  }
  return <Outlet />;
}

export function RequireAuth() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (!session) return <Navigate to="/connexion" replace state={{ from: location }} />;
  return <Outlet />;
}

function GoalsError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div role="alert" className="grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <p className="font-head text-xl font-bold">Impossible de charger tes objectifs.</p>
        <p className="mt-1 text-mut">{userMessage(error)}</p>
        <Button className="mt-4" onClick={onRetry}>
          Réessayer
        </Button>
      </div>
    </div>
  );
}

/**
 * L'app n'a de sens qu'avec des objectifs : sans objectif, on passe par le premier lancement.
 * Un rafraîchissement raté garde les données en cache : on ne montre l'erreur que sans données.
 */
export function RequireGoals() {
  const goals = useGoals();
  if (goals.data) {
    return goals.data.length === 0 ? <Navigate to="/bienvenue" replace /> : <Outlet />;
  }
  if (goals.isError) return <GoalsError error={goals.error} onRetry={() => void goals.refetch()} />;
  return <Splash />;
}

/** Le premier lancement n'est réservé qu'aux comptes sans objectif. */
export function RequireNoGoals() {
  const goals = useGoals();
  if (goals.data) {
    return goals.data.length === 0 ? <Outlet /> : <Navigate to="/" replace />;
  }
  if (goals.isError) return <GoalsError error={goals.error} onRetry={() => void goals.refetch()} />;
  return <Splash />;
}

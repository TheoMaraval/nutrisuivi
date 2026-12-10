import { Navigate, Outlet, useLocation, type Location } from 'react-router';
import { userMessage } from '../data/errors';
import { useGoals } from '../data/queries';
import { useAuth } from '../features/auth/AuthProvider';
import { Button } from '../ui/Button';
import { Splash } from '../ui/Splash';

const NEW_PASSWORD_PATH = '/nouveau-mot-de-passe';
/** Pages où l'on ne revient pas après la connexion : mot de passe en cours de changement, pages invités, page Compte. */
const NO_RETURN_PATHS = new Set([
  NEW_PASSWORD_PATH,
  '/connexion',
  '/inscription',
  '/mot-de-passe-oublie',
  // Après une suppression de compte, le prochain compte du même appareil ne doit pas y atterrir.
  '/reglages/compte',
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
 * Garde d'objectifs. `need="goals"` : l'app n'a de sens qu'avec des objectifs, sans eux on passe
 * par le premier lancement. `need="no-goals"` : le premier lancement est réservé aux comptes sans
 * objectif. Un rafraîchissement raté garde les données en cache : l'erreur ne s'affiche que sans données.
 */
export function GoalsGate({ need }: { need: 'goals' | 'no-goals' }) {
  const goals = useGoals();
  if (goals.data) {
    const hasGoals = goals.data.length > 0;
    if (need === 'goals') return hasGoals ? <Outlet /> : <Navigate to="/bienvenue" replace />;
    return hasGoals ? <Navigate to="/" replace /> : <Outlet />;
  }
  if (goals.isError) return <GoalsError error={goals.error} onRetry={() => void goals.refetch()} />;
  return <Splash />;
}

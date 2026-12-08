import { Navigate, Outlet, useLocation, type Location } from 'react-router';
import { userMessage } from '../data/errors';
import { useGoals } from '../data/queries';
import { useAuth } from '../features/auth/AuthProvider';
import { Button } from '../ui/Button';
import { Splash } from '../ui/Splash';

const NEW_PASSWORD_PATH = '/nouveau-mot-de-passe';

/** Après un lien « mot de passe oublié », toute navigation mène au choix du nouveau mot de passe. */
export function RecoveryRedirect() {
  const { recovering } = useAuth();
  const { pathname } = useLocation();
  if (recovering && pathname !== NEW_PASSWORD_PATH) {
    return <Navigate to={NEW_PASSWORD_PATH} replace />;
  }
  return <Outlet />;
}

/** Pages réservées aux visiteurs non connectés : une fois connecté, retour à la page demandée. */
export function GuestOnly() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (session) {
    const from = (location.state as { from?: Location } | null)?.from;
    return <Navigate to={from ?? '/'} replace />;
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

/** L'app n'a de sens qu'avec des objectifs : sans objectif, on passe par le premier lancement. */
export function RequireGoals() {
  const goals = useGoals();
  if (goals.isPending) return <Splash />;
  if (goals.isError) {
    return (
      <div role="alert" className="grid min-h-dvh place-items-center px-5 text-center">
        <div>
          <p className="font-head text-xl font-bold">Impossible de charger tes objectifs.</p>
          <p className="mt-1 text-mut">{userMessage(goals.error)}</p>
          <Button className="mt-4" onClick={() => void goals.refetch()}>
            Réessayer
          </Button>
        </div>
      </div>
    );
  }
  if (goals.data.length === 0) return <Navigate to="/bienvenue" replace />;
  return <Outlet />;
}

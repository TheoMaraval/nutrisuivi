import { ChevronRight, LogOut, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { logError } from '../../ui/logError';

/** Réglages minimaux du plan 3 ; objectifs, aliments, favoris et compte arrivent au plan 5. */
export function SettingsPage() {
  const accountId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      await getRepos().auth.signOut();
    } catch (cause) {
      logError(cause, 'Déconnexion');
      setError(userMessage(cause));
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Réglages</h1>
      <p className="text-sm text-mut">
        Objectifs, tolérances, aliments et favoris seront réglables dans une prochaine version.
      </p>

      <section
        aria-labelledby={accountId}
        className="flex flex-col gap-3 rounded-card bg-card p-4 shadow-card"
      >
        <h2 id={accountId} className="font-head text-lg font-bold">
          Compte
        </h2>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <Button variant="ghost" loading={pending} onClick={() => void signOut()}>
          <LogOut aria-hidden className="size-5" />
          Se déconnecter
        </Button>
      </section>

      <Link
        to="/confidentialite"
        className="flex min-h-14 items-center gap-3 rounded-card bg-card px-4 font-semibold shadow-card transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
        <ShieldCheck aria-hidden className="size-5 text-brand-to" />
        <span className="flex-1">Confidentialité</span>
        <ChevronRight aria-hidden className="size-5 text-mut" />
      </Link>
    </main>
  );
}

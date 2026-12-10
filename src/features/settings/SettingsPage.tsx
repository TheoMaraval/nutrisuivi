import {
  Apple,
  ChevronRight,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { useGoals } from '../../data/queries';
import { getRepos } from '../../data/repos';
import { goalForDate } from '../../domain/goals';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { formatNutrient, formatNumber } from '../../ui/format';
import { logError } from '../../ui/logError';
import { useToday } from '../shared/useToday';

const ROW_CLASS =
  'flex min-h-14 items-center gap-3 rounded-card bg-card px-4 py-3 shadow-card transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to';

function SettingsLink({
  to,
  icon: Icon,
  label,
  detail,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
}) {
  return (
    <Link to={to} className={ROW_CLASS}>
      <Icon aria-hidden className="size-5 shrink-0 text-brand-to" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {detail && <span className="block text-sm text-mut">{detail}</span>}
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
    </Link>
  );
}

/** Sommaire des Réglages : objectif en vigueur, liens vers les sous-pages, compte. */
export function SettingsPage() {
  const accountId = useId();
  const today = useToday();
  const goals = useGoals();
  const current = goals.data ? goalForDate(goals.data, today) : null;
  const goalDetail = current
    ? `${formatNumber(current.values.kcal)} kcal · P ${formatNutrient('protein', current.values.protein)} g · L ${formatNutrient('fat', current.values.fat)} g · G ${formatNutrient('carbs', current.values.carbs)} g`
    : undefined;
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
      <nav aria-label="Réglages" className="flex flex-col gap-2">
        <SettingsLink
          to="/reglages/objectifs"
          icon={Target}
          label="Objectifs"
          detail={goalDetail}
        />
        <SettingsLink
          to="/reglages/suivi"
          icon={SlidersHorizontal}
          label="Suivi"
          detail="Tolérances et nutriments suivis"
        />
        <SettingsLink
          to="/reglages/aliments"
          icon={Apple}
          label="Mes aliments"
          detail="Valeurs pour 100 g, portions"
        />
        <SettingsLink
          to="/reglages/favoris"
          icon={Star}
          label="Mes favoris"
          detail="Renommer, supprimer"
        />
        <SettingsLink to="/confidentialite" icon={ShieldCheck} label="Confidentialité" />
      </nav>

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
    </main>
  );
}

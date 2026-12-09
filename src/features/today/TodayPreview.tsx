import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { userMessage } from '../../data/errors';
import { useProfile } from '../../data/queries';
import { getRepos } from '../../data/repos';
import { dayStatus } from '../../domain/dayStatus';
import { NUTRIENT_LABELS, sumNutrients, type Nutrients } from '../../domain/nutrients';
import { computePortion } from '../../domain/portion';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { formatNumber, formatNutrient } from '../../ui/format';
import { logError } from '../../ui/logError';
import { NUTRIENT_COLORS } from '../../ui/nutrientColors';
import { Rings, type RingDatum } from '../../ui/Rings';
import { STATUS_STYLE } from '../../ui/status';

// Données de démonstration : remplacées par les vraies saisies au plan 3.
const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const OATS_PER_100G: Nutrients = { kcal: 367, protein: 13.5, fat: 7, carbs: 59 };
const LUNCH: Nutrients = { kcal: 618, protein: 52, fat: 14, carbs: 60 };
const MACROS = ['protein', 'fat', 'carbs'] as const;

export function TodayPreview() {
  const displayName = useProfile().data?.displayName;
  const [pending, setPending] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function signOut() {
    setPending(true);
    setSignOutError(null);
    try {
      await getRepos().auth.signOut();
    } catch (error) {
      logError(error, 'Déconnexion');
      setSignOutError(userMessage(error));
      setPending(false);
    }
  }

  const totals = sumNutrients([computePortion(OATS_PER_100G, 60), LUNCH]);
  const status = STATUS_STYLE[dayStatus(totals, GOAL, 2)];
  const remaining = Math.max(GOAL.kcal - totals.kcal, 0);
  const rings: RingDatum[] = [
    {
      key: 'kcal',
      label: NUTRIENT_LABELS.kcal,
      unit: 'kcal',
      value: totals.kcal,
      target: GOAL.kcal,
      ...NUTRIENT_COLORS.kcal,
    },
    ...MACROS.map((key) => ({
      key,
      label: NUTRIENT_LABELS[key],
      unit: 'g',
      value: totals[key],
      target: GOAL[key],
      ...NUTRIENT_COLORS[key],
    })),
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-10 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-mut">
            {displayName ? `Bonjour ${displayName}` : 'Bonjour'}
          </p>
          <h1 className="font-head text-3xl font-extrabold tracking-tight">Aujourd’hui</h1>
        </div>
        <Button
          variant="ghost"
          aria-label="Se déconnecter"
          loading={pending}
          onClick={() => void signOut()}
          className="size-11 min-h-0! shrink-0 px-0! text-mut hover:text-ink"
        >
          <LogOut aria-hidden className="size-5" />
        </Button>
      </header>

      {signOutError && <FormAlert tone="error">{signOutError}</FormAlert>}

      <section className="flex items-center gap-4 rounded-card bg-card p-4 shadow-card">
        <Rings data={rings} size={150} />
        <div>
          <p className="text-xs font-semibold text-mut">Restant</p>
          <p className="font-head text-4xl font-bold leading-none tabular-nums">
            {formatNumber(remaining)}
          </p>
          <p className="text-xs font-semibold text-mut">sur {formatNumber(GOAL.kcal)} kcal</p>
          <p
            className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${status.badge}`}
          >
            En cours · {status.label}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2.5">
        {MACROS.map((key) => {
          const { from, to } = NUTRIENT_COLORS[key];
          const pct = Math.min((totals[key] / GOAL[key]) * 100, 100);
          return (
            <div key={key} className="rounded-tile bg-card p-3 shadow-card">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-mut">
                <span
                  className="size-2 rounded-full"
                  style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
                />
                {NUTRIENT_LABELS[key]}
              </p>
              <p className="mt-1.5 font-head text-xl font-bold tabular-nums">
                {formatNutrient(key, totals[key])}
                <span className="block whitespace-nowrap font-body text-xs font-semibold text-mut">
                  / {formatNumber(GOAL[key])} g
                </span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-track">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${from}, ${to})` }}
                />
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}

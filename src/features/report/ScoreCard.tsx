import { Flame } from 'lucide-react';
import { useId } from 'react';
import { STREAK_WINDOW_DAYS, type PeriodStats } from '../../domain/stats';
import { formatNumber } from '../../ui/format';

/** « 3 j », ou « 90 j et plus » quand la série remplit toute la fenêtre chargée. */
function streakText(days: number): string {
  return days >= STREAK_WINDOW_DAYS ? `${STREAK_WINDOW_DAYS} j et plus` : `${days} j`;
}

/** Série en cours : prête, en cours de lecture, ou en échec (le reste du bilan reste affiché). */
export type StreakState =
  | { status: 'ready'; days: number }
  | { status: 'loading' }
  | { status: 'error'; onRetry: () => void };

function streakLine(streak: StreakState): string {
  if (streak.status === 'ready') return `Série en cours : ${streakText(streak.days)}`;
  return streak.status === 'loading'
    ? 'Série en cours : chargement…'
    : 'Série en cours : indisponible';
}

interface ScoreCardProps {
  stats: PeriodStats;
  /** Série en cours, comptée jusqu'à hier quelle que soit la période affichée. */
  streak: StreakState;
}

const PILL = 'inline-flex items-center gap-1.5 rounded-full bg-white/40 px-3 py-1.5';

/**
 * Jours dans l'objectif sur les jours terminés saisis de la période (spec §5.8), série en cours
 * et meilleure série. Fond émeraude du bouton principal, texte foncé (contraste ≥ 5,6:1).
 */
export function ScoreCard({ stats, streak }: ScoreCardProps) {
  const titleId = useId();
  const { onTargetDays, loggedDays, rate, bestStreak } = stats;
  return (
    <section
      aria-labelledby={titleId}
      className="rounded-card bg-linear-to-br from-cta-from to-cta-to p-5 text-on-cta shadow-card"
    >
      <h2 id={titleId} className="text-sm font-bold">
        Jours dans l’objectif
      </h2>
      {rate !== null ? (
        <>
          <p className="mt-1 flex items-end gap-2 font-head font-bold tabular-nums">
            <span aria-hidden className="text-5xl leading-none">
              {onTargetDays}
            </span>
            <span aria-hidden className="pb-1 text-2xl">
              {`/ ${loggedDays}`}
            </span>
            <span className="sr-only">{`${onTargetDays} sur ${loggedDays} ${loggedDays > 1 ? 'jours saisis' : 'jour saisi'}`}</span>
          </p>
          <p className="mt-1 text-sm font-semibold">
            {`${formatNumber(rate * 100)} % des jours terminés saisis`}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm font-semibold">
          Aucune journée terminée n’est saisie sur cette période. Ajoute tes repas : ton score se
          remplit jour après jour.
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-bold">
        {/* Seul le texte de la série est annoncé ; le bouton de relance reste hors de la zone. */}
        <span role="status" className={PILL}>
          <Flame aria-hidden className="size-4" />
          {streakLine(streak)}
        </span>
        <span className={PILL}>{`Meilleure série : ${bestStreak} j`}</span>
        {streak.status === 'error' && (
          <button
            type="button"
            onClick={streak.onRetry}
            className="min-h-11 cursor-pointer rounded-full px-3 font-bold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-cta"
          >
            Réessayer la série
          </button>
        )}
      </div>
    </section>
  );
}

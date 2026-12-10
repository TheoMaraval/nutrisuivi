import { useSearchParams } from 'react-router';
import { userMessage } from '../../data/errors';
import { useProfile } from '../../data/queries';
import { daysOf, periodOf, shiftPeriod, type Period, type PeriodKind } from '../../domain/period';
import { kcalBars } from '../../domain/report';
import { currentStreak, streakWindow, summarizePeriod } from '../../domain/stats';
import { LoadError } from '../../ui/LoadError';
import { PeriodNav } from '../../ui/PeriodNav';
import { panelId, Segmented, tabId } from '../../ui/Segmented';
import { periodLabel } from '../shared/dayLabels';
import { periodSearch, readPeriod, switchPeriodKind } from '../shared/periodParams';
import { useDayEvaluations } from '../shared/useDayEvaluations';
import { useToday } from '../shared/useToday';
import { EnergySplitCard } from './EnergySplitCard';
import { KcalChart } from './KcalChart';
import { MacroAverages } from './MacroAverages';
import { ScoreCard, type StreakState } from './ScoreCard';

const KINDS: readonly { value: PeriodKind; label: string }[] = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
];

const NAV_LABELS: Record<PeriodKind, { previous: string; next: string }> = {
  week: { previous: 'Semaine précédente', next: 'Semaine suivante' },
  month: { previous: 'Mois précédent', next: 'Mois suivant' },
};

function ReportSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="h-40 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
      <div className="h-56 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
      <div className="h-44 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
    </div>
  );
}

/** `/bilan` : Semaine ou Mois (`?vue=mois&du=…`), score, série, calories, moyennes, répartition. */
export function ReportPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const period = readPeriod(params, today);
  const periodData = useDayEvaluations(daysOf(period), today);
  const streakData = useDayEvaluations(streakWindow(today), today);
  const extras = useProfile().data?.extraNutrients ?? [];

  // Changer de période ou de vue remplace l'entrée : le retour arrière ramène à l'écran précédent, pas à la période précédente.
  const show = (next: Period) => setParams(periodSearch(next, today), { replace: true });
  const switchKind = (kind: PeriodKind) => show(switchPeriodKind(period, kind, today));

  const evaluations = periodData.evaluations;
  const stats = evaluations ? summarizePeriod(evaluations) : null;
  const bars = evaluations ? kcalBars(evaluations, periodData.goals) : null;
  // La série (90 jours) peut échouer seule : le reste du bilan s'affiche quand même.
  const streak: StreakState = streakData.evaluations
    ? { status: 'ready', days: currentStreak(streakData.evaluations, today) }
    : streakData.error != null
      ? { status: 'error', onRetry: streakData.retry }
      : { status: 'loading' };
  const error = periodData.error;
  const nav = NAV_LABELS[period.kind];

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Bilan</h1>
      <Segmented
        label="Période du bilan"
        idPrefix="bilan"
        options={KINDS}
        value={period.kind}
        onChange={switchKind}
      />
      <div
        role="tabpanel"
        id={panelId('bilan', period.kind)}
        aria-labelledby={tabId('bilan', period.kind)}
        className="flex flex-col gap-4"
      >
        <PeriodNav
          label={periodLabel(period, today)}
          previousLabel={nav.previous}
          nextLabel={nav.next}
          onPrevious={() => show(shiftPeriod(period, -1))}
          onNext={() => show(shiftPeriod(period, 1))}
          nextDisabled={period.start >= periodOf(period.kind, today).start}
        />
        <p role="status" className="sr-only">
          {error == null && !(stats && bars) ? 'Chargement du bilan…' : ''}
        </p>
        {error != null ? (
          <LoadError
            title="Impossible de charger ton bilan."
            message={userMessage(error)}
            onRetry={() => {
              periodData.retry();
              // Si la série a aussi échoué, un seul clic relance les deux lectures.
              if (streakData.error != null) streakData.retry();
            }}
          />
        ) : stats && bars ? (
          <>
            <ScoreCard stats={stats} streak={streak} />
            <KcalChart
              bars={bars}
              kind={period.kind}
              today={today}
              average={stats.averages?.kcal ?? null}
            />
            <MacroAverages averages={stats.averages} goal={stats.averageGoal} extras={extras} />
            <EnergySplitCard real={stats.realSplit} target={stats.targetSplit} />
          </>
        ) : (
          <ReportSkeleton />
        )}
      </div>
    </main>
  );
}

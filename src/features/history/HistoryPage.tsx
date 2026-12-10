import { useSearchParams } from 'react-router';
import { userMessage } from '../../data/errors';
import { daysOf, monthOf, shiftPeriod } from '../../domain/period';
import { summarizePeriod } from '../../domain/stats';
import { formatNumber } from '../../ui/format';
import { LoadError } from '../../ui/LoadError';
import { PeriodNav } from '../../ui/PeriodNav';
import { StatTile } from '../../ui/StatTile';
import { StatusLegend } from '../../ui/StatusLegend';
import { monthTitle } from '../shared/dayLabels';
import { periodSearch, readPeriod } from '../shared/periodParams';
import { useDayEvaluations } from '../shared/useDayEvaluations';
import { useToday } from '../shared/useToday';
import { MonthCalendar } from './MonthCalendar';

/** `/historique` : calendrier du mois (`?du=2026-11-01` pour un mois passé) et ses tuiles. */
export function HistoryPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const month = readPeriod(params, today, 'month');
  const { evaluations, error, retry } = useDayEvaluations(daysOf(month), today);
  const stats = evaluations ? summarizePeriod(evaluations) : null;
  const rate = stats?.rate ?? null;
  const averageKcal = stats?.averages?.kcal ?? null;
  const logged = stats !== null && stats.loggedDays > 0;
  const isCurrentMonth = month.start === monthOf(today).start;
  // Changer de mois remplace l'entrée : le retour arrière ramène à l'écran précédent.
  const show = (delta: number) =>
    setParams(periodSearch(shiftPeriod(month, delta), today, false), { replace: true });

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Historique</h1>
      <PeriodNav
        label={monthTitle(month.start)}
        previousLabel="Mois précédent"
        nextLabel="Mois suivant"
        onPrevious={() => show(-1)}
        onNext={() => show(1)}
        nextDisabled={month.start >= monthOf(today).start}
      />
      {error ? (
        <LoadError
          title="Impossible de charger ton historique."
          message={userMessage(error)}
          onRetry={retry}
        />
      ) : (
        <>
          {!evaluations && (
            <p role="status" className="sr-only">
              Chargement de l’historique…
            </p>
          )}
          <section aria-label="Calendrier" className="rounded-card bg-card px-1.5 py-4 shadow-card">
            <MonthCalendar month={month} evaluations={evaluations} today={today} />
            <StatusLegend className="mt-3 px-2" />
          </section>
          <div className="grid grid-cols-3 gap-2.5">
            <StatTile
              label="Taux"
              value={rate === null ? '–' : formatNumber(rate * 100)}
              unit={rate === null ? undefined : '%'}
            />
            <StatTile
              label="Moy. kcal"
              value={averageKcal === null ? '–' : formatNumber(averageKcal)}
            />
            <StatTile
              label="Meilleure série"
              value={logged ? String(stats.bestStreak) : '–'}
              unit={logged ? 'j' : undefined}
            />
          </div>
          {stats?.loggedDays === 0 && (
            <p className="rounded-card bg-card p-4 text-sm text-mut shadow-card">
              {isCurrentMonth
                ? 'Aucune journée terminée n’est saisie ce mois-ci. Ajoute tes repas avec le bouton + : le calendrier se colore jour après jour.'
                : 'Aucune journée n’est saisie ce mois-là. Touche un jour du calendrier pour y ajouter des repas.'}
            </p>
          )}
        </>
      )}
    </main>
  );
}

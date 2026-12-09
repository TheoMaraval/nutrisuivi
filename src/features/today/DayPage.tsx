import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { userMessage } from '../../data/errors';
import { useGoals, useMealsBetween, useProfile } from '../../data/queries';
import { DEFAULT_TOLERANCES } from '../../domain/dayStatus';
import { goalForDate } from '../../domain/goals';
import { mealsTotals, summarizeDays } from '../../domain/meals';
import { addDaysIso, daysOf, isIsoDate, weekOf, type IsoDate } from '../../domain/period';
import { evaluateDays } from '../../domain/stats';
import { Button } from '../../ui/Button';
import { useEntry } from '../entry/EntryProvider';
import { DaySummaryCard } from './DaySummaryCard';
import { dayPath, dayTitle, longDate, weekLabel } from '../shared/dayLabels';
import { MealList } from './MealList';
import { NutrientTiles } from './NutrientTiles';
import { useToday } from '../shared/useToday';
import { WeekStrip } from './WeekStrip';

/** `/` : aujourd'hui. `/jour/:date` : un jour passé ; une date invalide, future ou d'aujourd'hui ramène à `/`. */
export function DayPage() {
  const { date } = useParams();
  const today = useToday();
  if (date !== undefined && (!isIsoDate(date) || date >= today)) {
    return <Navigate to="/" replace />;
  }
  return <DayView date={date ?? today} today={today} />;
}

const NAV_BUTTON =
  'grid size-11 cursor-pointer place-items-center rounded-full text-ink transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-30';

function DaySkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Chargement des repas…</span>
      <div className="h-[182px] animate-pulse rounded-card bg-card motion-reduce:animate-none" />
      <div className="grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-tile bg-card motion-reduce:animate-none"
          />
        ))}
      </div>
      <div className="h-32 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
    </div>
  );
}

function DayView({ date, today }: { date: IsoDate; today: IsoDate }) {
  const navigate = useNavigate();
  const week = weekOf(date);
  const meals = useMealsBetween(week.start, week.end);
  const goals = useGoals().data ?? [];
  const profile = useProfile().data;
  const { openAdd, openEdit, deleteMeal } = useEntry();

  const weekMeals = meals.data ?? [];
  const evaluations = evaluateDays(
    daysOf(week),
    summarizeDays(weekMeals, goals),
    today,
    profile?.tolerances ?? DEFAULT_TOLERANCES,
  );
  const evaluation = evaluations.find((e) => e.day === date);
  const noGoalDays = new Set(
    weekMeals.filter((m) => goalForDate(goals, m.eatenOn) === null).map((m) => m.eatenOn),
  );
  const titleRef = useRef<HTMLHeadingElement>(null);
  const focusTitle = useRef(false);
  useEffect(() => {
    if (focusTitle.current) {
      focusTitle.current = false;
      titleRef.current?.focus();
    }
  }, [date]);
  const goToWeek = (target: IsoDate) => {
    focusTitle.current = true;
    navigate(dayPath(target, today));
  };
  const dayMeals = weekMeals.filter((m) => m.eatenOn === date);
  const isToday = date === today;
  const title = dayTitle(date, today);
  const nextWeek = addDaysIso(date, 7);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <header className="flex items-start justify-between gap-3">
        <div>
          {isToday && (
            <p className="text-sm font-semibold text-mut">
              {profile?.displayName ? `Bonjour ${profile.displayName}` : 'Bonjour'}
            </p>
          )}
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="font-head text-3xl font-extrabold tracking-tight focus:outline-none"
          >
            {title}
          </h1>
          {title !== longDate(date, today) && (
            <p className="text-sm font-semibold text-mut">{longDate(date, today)}</p>
          )}
        </div>
        {!isToday && (
          <Link
            to="/"
            className="mt-1 inline-flex min-h-11 shrink-0 items-center rounded-full bg-track px-4 text-sm font-bold text-ink transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
          >
            Aujourd’hui
          </Link>
        )}
      </header>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-mut">{weekLabel(week.start, today)}</p>
          <div className="flex gap-1">
            <button
              type="button"
              aria-label="Semaine précédente"
              onClick={() => goToWeek(addDaysIso(date, -7))}
              className={NAV_BUTTON}
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Semaine suivante"
              disabled={week.end >= today}
              onClick={() => goToWeek(nextWeek > today ? today : nextWeek)}
              className={NAV_BUTTON}
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
        </div>
        <WeekStrip
          days={evaluations}
          selected={date}
          today={today}
          noGoalDays={noGoalDays}
          loading={!meals.data}
        />
      </div>

      {meals.data ? (
        <>
          <DaySummaryCard
            totals={mealsTotals(dayMeals)}
            goal={goalForDate(goals, date)?.values ?? null}
            status={evaluation?.status ?? 'empty'}
            inProgress={isToday}
          />
          <NutrientTiles
            totals={mealsTotals(dayMeals)}
            goal={goalForDate(goals, date)?.values ?? null}
            extras={profile?.extraNutrients ?? []}
          />
          <MealList
            meals={dayMeals}
            isToday={isToday}
            onEdit={openEdit}
            onDelete={deleteMeal}
            onAdd={() => openAdd(date)}
          />
        </>
      ) : meals.isError ? (
        <div role="alert" className="rounded-card bg-card p-5 text-center shadow-card">
          <p className="font-head text-lg font-bold">Impossible de charger tes repas.</p>
          <p className="mt-1 text-sm text-mut">{userMessage(meals.error)}</p>
          <Button className="mt-3" onClick={() => void meals.refetch()}>
            Réessayer
          </Button>
        </div>
      ) : (
        <DaySkeleton />
      )}
    </main>
  );
}

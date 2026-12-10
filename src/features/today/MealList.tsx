import { Plus } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { groupBySlot, itemsTotals, mealDescription, type Meal } from '../../domain/meals';
import { SLOT_LABELS } from '../../domain/slots';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';
import { SwipeRow } from '../../ui/SwipeRow';
import { SLOT_STYLE } from '../shared/slotStyle';

interface MealListProps {
  meals: readonly Meal[];
  isToday: boolean;
  onEdit: (meal: Meal) => void;
  onDelete: (meal: Meal) => void;
  onAdd: () => void;
}

/**
 * Ligne de repas. Si elle disparaît (suppression) alors qu'elle a le focus, `onFocusLost` est appelé
 * avant le retrait du DOM : nettoyage d'effet de mise en page, l'élément est encore là et focalisé.
 */
function MealRow({ children, onFocusLost }: { children: ReactNode; onFocusLost: () => void }) {
  const row = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const element = row.current;
    return () => {
      if (element?.contains(document.activeElement)) onFocusLost();
    };
  }, [onFocusLost]);
  return <li ref={row}>{children}</li>;
}

/** Repas du jour par moment. Supprimer : glisser vers la gauche, ou « Supprimer ce repas » dans l'édition. */
export function MealList({ meals, isToday, onEdit, onDelete, onAdd }: MealListProps) {
  const id = useId();
  const groups = groupBySlot(meals);
  const count = meals.reduce((total, m) => total + m.items.length, 0);

  // Repas supprimé alors qu'il avait le focus (glissé, ou « Supprimer ce repas » : le panneau rend
  // le focus à la ligne, puis la suppression optimiste la retire) : le focus passe au titre
  // « Repas », toujours présent, plutôt que de tomber sur <body>.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const focusTitle = useRef(false);
  const onFocusLost = useCallback(() => {
    focusTitle.current = true;
  }, []);
  useEffect(() => {
    if (!focusTitle.current) return;
    focusTitle.current = false;
    titleRef.current?.focus();
  });

  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2
          ref={titleRef}
          id={`${id}-title`}
          tabIndex={-1}
          className="font-head text-lg font-bold focus:outline-none"
        >
          Repas
        </h2>
        {count > 0 && (
          <p className="text-xs font-semibold text-mut">
            {count} saisie{count > 1 ? 's' : ''}
          </p>
        )}
      </div>

      {groups.length === 0 ? (
        <div className="mt-2 rounded-card border border-dashed border-field-line p-5 text-center">
          <p className="font-head text-base font-bold">
            {isToday ? 'Ajoute ton premier repas' : 'Rien de saisi ce jour-là'}
          </p>
          <p className="mt-1 text-sm text-mut">
            {isToday
              ? 'Les anneaux se remplissent au fil de tes saisies.'
              : 'Tu peux encore l’ajouter.'}
          </p>
          <Button variant="ghost" className="mt-3" onClick={onAdd}>
            <Plus aria-hidden className="size-5" />
            Saisir un repas
          </Button>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-4">
          {groups.map((group) => {
            const style = SLOT_STYLE[group.slot];
            const Icon = style.icon;
            const headingId = `${id}-${group.slot}`;
            return (
              <section key={group.slot} aria-labelledby={headingId}>
                <div className="mb-2 flex items-center gap-2">
                  <span
                    aria-hidden
                    className={`grid size-8 place-items-center rounded-full ${style.tint}`}
                  >
                    <Icon className="size-4" />
                  </span>
                  <h3 id={headingId} className="font-semibold">
                    {SLOT_LABELS[group.slot]}
                  </h3>
                  <p className="ml-auto text-sm font-bold tabular-nums">
                    {formatNumber(group.totals.kcal)} kcal
                  </p>
                </div>
                <ul role="list" className="flex flex-col gap-2">
                  {group.meals.map((item) => {
                    const description = item.name ?? mealDescription(item);
                    const kcal = formatNumber(itemsTotals(item.items).kcal);
                    return (
                      <MealRow key={item.id} onFocusLost={onFocusLost}>
                        <SwipeRow onSwipe={() => onDelete(item)} actionLabel="Supprimer">
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            aria-label={`Modifier : ${description}, ${kcal} kcal`}
                            className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-to"
                          >
                            <span className="min-w-0 flex-1 truncate font-semibold">
                              {description}
                            </span>
                            <span className="shrink-0 text-sm font-bold tabular-nums text-mut">
                              {kcal} kcal
                            </span>
                          </button>
                        </SwipeRow>
                      </MealRow>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}

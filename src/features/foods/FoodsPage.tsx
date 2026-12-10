import { Plus } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { userMessage } from '../../data/errors';
import { useFoods } from '../../data/queries';
import {
  CATEGORY_LABELS,
  FOOD_CATEGORIES,
  filterFoods,
  isFoodCategory,
  type Food,
  type FoodFilter,
} from '../../domain/foods';
import { Button } from '../../ui/Button';
import { LoadError } from '../../ui/LoadError';
import { SelectField } from '../../ui/SelectField';
import { TextField } from '../../ui/TextField';
import { formatNumber, formatNutrient } from '../../ui/format';
import { SettingsSubpage } from '../settings/SettingsSubpage';
import { FoodSheet } from './FoodSheet';

const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'Toutes les catégories' },
  ...FOOD_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] })),
];

function countLabel(count: number): string {
  if (count === 0) return 'Aucun aliment ne correspond.';
  return count === 1 ? '1 aliment' : `${count} aliments`;
}

function foodDetail(food: Food): string {
  const { kcal, protein, fat, carbs } = food.per100g;
  return `${formatNumber(kcal)} kcal · P ${formatNutrient('protein', protein)} g · L ${formatNutrient('fat', fat)} g · G ${formatNutrient('carbs', carbs)} g pour 100 g`;
}

interface SheetState {
  food: Food | null;
  key: number;
  open: boolean;
}

/** Mes aliments : liste filtrable, fiche de création et de modification. */
export function FoodsPage() {
  const foods = useFoods();
  const idPrefix = useId();
  const status = useRef<HTMLParagraphElement>(null);
  const [filter, setFilter] = useState<FoodFilter>({
    query: '',
    category: 'all',
    showArchived: false,
  });
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [openCount, setOpenCount] = useState(0);

  function openSheet(food: Food | null) {
    const key = openCount + 1;
    setOpenCount(key);
    setSheet({ food, key, open: true });
  }

  if (!foods.data) {
    return (
      <SettingsSubpage title="Mes aliments">
        {foods.isError ? (
          <LoadError
            title="Impossible de charger tes aliments."
            message={userMessage(foods.error)}
            onRetry={() => void foods.refetch()}
          />
        ) : (
          <p role="status" className="text-sm text-mut">
            Chargement de tes aliments…
          </p>
        )}
      </SettingsSubpage>
    );
  }

  const visible = filterFoods(foods.data, filter);
  const allArchived =
    foods.data.length > 0 &&
    foods.data.every((food) => food.archived) &&
    filter.query.trim() === '' &&
    filter.category === 'all' &&
    !filter.showArchived;
  const statusText =
    foods.data.length === 0
      ? 'Ajoute ton premier aliment.'
      : allArchived
        ? 'Tous tes aliments sont archivés.'
        : countLabel(visible.length);

  function closeSheet() {
    flushSync(() => setSheet((current) => (current ? { ...current, open: false } : current)));
    // L'aliment ouvert a pu quitter la liste (archivé, supprimé, renommé hors recherche) : le focus
    // rendu par la fiche est alors perdu ; il va sur le compteur.
    const active = document.activeElement;
    if (!active || active === document.body || !document.contains(active)) {
      status.current?.focus();
    }
  }

  return (
    <SettingsSubpage title="Mes aliments">
      <Button onClick={() => openSheet(null)}>
        <Plus aria-hidden className="size-5" />
        Nouvel aliment
      </Button>

      <div className="flex flex-col gap-3">
        <TextField
          type="search"
          label="Rechercher un aliment"
          autoComplete="off"
          value={filter.query}
          onChange={(event) => setFilter({ ...filter, query: event.target.value })}
        />
        <SelectField
          label="Catégorie"
          options={CATEGORY_FILTER_OPTIONS}
          value={filter.category}
          onChange={(event) => {
            const value = event.target.value;
            setFilter({ ...filter, category: isFoodCategory(value) ? value : 'all' });
          }}
        />
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-brand-to"
            checked={filter.showArchived}
            onChange={(event) => setFilter({ ...filter, showArchived: event.target.checked })}
          />
          Afficher les aliments archivés
        </label>
      </div>

      <p ref={status} role="status" tabIndex={-1} className="text-sm text-mut outline-none">
        {statusText}
      </p>

      {visible.length > 0 && (
        <ul role="list" className="flex flex-col gap-2">
          {visible.map((food) => (
            <li key={food.id}>
              <button
                type="button"
                aria-label={food.archived ? `${food.name}, archivé` : food.name}
                aria-describedby={`${idPrefix}-${food.id}`}
                onClick={() => openSheet(food)}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-card bg-card px-4 py-3 text-left shadow-card transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-semibold">{food.name}</span>
                  <span id={`${idPrefix}-${food.id}`} className="block text-sm text-mut">
                    {foodDetail(food)}
                  </span>
                </span>
                {food.archived && (
                  <span className="shrink-0 rounded-control border border-line px-2 py-0.5 text-xs font-semibold text-mut">
                    Archivé
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {sheet && (
        <FoodSheet
          key={sheet.key}
          open={sheet.open}
          food={sheet.food}
          defaultCategory={filter.category === 'all' ? 'divers' : filter.category}
          onClose={closeSheet}
        />
      )}
    </SettingsSubpage>
  );
}

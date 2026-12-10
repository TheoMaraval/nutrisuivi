import { Plus, Search } from 'lucide-react';
import { useId, useMemo, useState, type Ref } from 'react';
import { CATEGORY_LABELS, searchFoods, type Food } from '../../domain/foods';
import { formatNumber } from '../../ui/format';

interface FoodPickerProps {
  foods: readonly Food[];
  onPick: (food: Food) => void;
  /** Pour rendre le focus au champ de recherche depuis le panneau. */
  inputRef?: Ref<HTMLInputElement>;
}

/** Recherche dans les aliments de l'utilisateur ; un toucher ajoute l'aliment au repas. */
export function FoodPicker({ foods, onPick, inputRef }: FoodPickerProps) {
  const id = useId();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchFoods(foods, query), [foods, query]);
  const searching = query.trim() !== '';

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        Rechercher un aliment
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-mut"
        />
        <input
          id={id}
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un aliment"
          autoComplete="off"
          enterKeyHint="search"
          className="h-12 w-full rounded-control border border-field-line bg-bg pl-11 pr-3.5 text-base text-ink outline-hidden transition-colors duration-200 placeholder:text-mut focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40"
        />
      </div>
      {!searching && <p className="mt-2 text-sm text-mut">Ex. « flocons », « oeuf », « riz ».</p>}
      {/* Zone d'annonce toujours montée : seul son texte change ; visible quand rien ne correspond. */}
      <p
        role="status"
        className={searching && results.length === 0 ? 'mt-3 text-sm text-mut' : 'sr-only'}
      >
        {!searching
          ? ''
          : results.length === 0
            ? `Aucun aliment ne correspond à « ${query.trim()} ».`
            : `${results.length} aliment${results.length > 1 ? 's' : ''}`}
      </p>
      {results.length > 0 && (
        <ul role="list" className="mt-2 flex flex-col">
          {results.map((food) => {
            const detail = `${CATEGORY_LABELS[food.category]}, ${formatNumber(food.per100g.kcal)} kcal pour 100 g`;
            return (
              <li key={food.id}>
                <button
                  type="button"
                  aria-label={`Ajouter ${food.name}, ${detail}`}
                  onClick={() => {
                    onPick(food);
                    setQuery('');
                  }}
                  className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-tile px-2 py-2 text-left transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{food.name}</span>
                    <span className="block text-xs text-mut">{detail}</span>
                  </span>
                  <Plus aria-hidden className="size-5 shrink-0 text-brand-to" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

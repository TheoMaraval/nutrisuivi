import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Favorite, FavoriteInput } from '../../data/favoritesRepo';
import {
  defaultFavoriteName,
  draftError,
  draftToItems,
  draftTotals,
  foodLine,
  lineFromItem,
  quickLine,
  type DraftLine,
} from '../../domain/draft';
import type { Food } from '../../domain/foods';
import { MAX_NAME_LENGTH } from '../../domain/limits';
import type { Meal, MealInput } from '../../domain/meals';
import type { ExtraNutrient } from '../../domain/nutrients';
import type { IsoDate } from '../../domain/period';
import { DAY_SLOTS, defaultSlotForTime, SLOT_LABELS, type MealSlot } from '../../domain/slots';
import { Button } from '../../ui/Button';
import { ChipGroup } from '../../ui/Chip';
import { FormAlert } from '../../ui/FormAlert';
import { formatNumber, formatNutrient } from '../../ui/format';
import { panelId, Segmented, tabId } from '../../ui/Segmented';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';
import { dayTitle } from '../shared/dayLabels';
import { FavoritePicker } from './FavoritePicker';
import { FoodPicker } from './FoodPicker';
import { LineEditor, LineSummary } from './LineEditor';
import { QuickEntryForm } from './QuickEntryForm';
import { SLOT_STYLE } from '../shared/slotStyle';

/** Ouverture du panneau : ajout à une date (moment présélectionné ou non), ou édition d'un repas. */
export type EntryRequest =
  { mode: 'add'; date: IsoDate; slot?: MealSlot } | { mode: 'edit'; meal: Meal };

export interface EntrySubmission {
  meal: MealInput;
  /** Favori à créer avec les mêmes lignes, ou `null`. */
  favorite: FavoriteInput | null;
}

type Tab = 'foods' | 'quick' | 'favorites';

/** Où remettre le focus quand une ligne se referme ou disparaît. */
type FocusTarget = { line: string } | 'search';

const TABS = [
  { value: 'foods', label: 'Aliments' },
  { value: 'quick', label: 'Saisie rapide' },
  { value: 'favorites', label: 'Favoris' },
] as const;

const SLOT_OPTIONS = DAY_SLOTS.map((slot) => ({
  value: slot,
  label: SLOT_STYLE[slot].short,
  icon: SLOT_STYLE[slot].icon,
}));

export function entryTitle(request: EntryRequest): string {
  return request.mode === 'add' ? 'Ajouter' : 'Modifier le repas';
}

const QUICK_PENDING = 'Ajoute ou efface la saisie rapide en cours.';
const LINE_INVALID = 'Corrige les valeurs en rouge.';

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

interface EntryFormProps {
  request: EntryRequest;
  today: IsoDate;
  foods: readonly Food[];
  extras: readonly ExtraNutrient[];
  /** Identifiants du repas et des lignes (UUID ; injecté pour les tests). */
  newId: () => string;
  onClose: () => void;
  onSubmit: (submission: EntrySubmission) => void;
  onDelete: (meal: Meal) => void;
}

/**
 * Panneau d'ajout ou d'édition : moment, onglets Aliments / Saisie rapide / Favoris qui ajoutent
 * des lignes au brouillon, lignes du repas, total, option favori. Rien n'est enregistré avant
 * le bouton principal.
 */
export function EntryForm({
  request,
  today,
  foods,
  extras,
  newId,
  onClose,
  onSubmit,
  onDelete,
}: EntryFormProps) {
  const editing = request.mode === 'edit' ? request.meal : null;
  const date = request.mode === 'edit' ? request.meal.eatenOn : request.date;
  const foodsById = useMemo(() => new Map(foods.map((food) => [food.id, food])), [foods]);
  const idPrefix = useId();

  const [mealId] = useState(() => editing?.id ?? newId());
  const [slot, setSlot] = useState<MealSlot>(() => {
    if (request.mode === 'edit') return request.meal.slot;
    return request.slot ?? defaultSlotForTime(new Date());
  });
  const [lines, setLines] = useState<DraftLine[]>(
    () => editing?.items.map((item) => lineFromItem(newId(), item, foodsById)) ?? [],
  );
  const [tab, setTab] = useState<Tab>('foods');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [asFavorite, setAsFavorite] = useState(false);
  const [favoriteName, setFavoriteName] = useState('');
  // Tentatives d'enregistrement refusées : la clé de l'alerte change, pour qu'elle soit ré-annoncée.
  const [attempts, setAttempts] = useState(0);
  const [quickPending, setQuickPending] = useState(false);
  // Un champ de la ligne ouverte (une seule à la fois) est en erreur : sa valeur gardée est l'ancienne.
  const [lineInvalid, setLineInvalid] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Focus à rendre après le prochain rendu : boutons « Modifier » des lignes refermées, champ de recherche.
  const summaryButtons = useRef(new Map<string, HTMLButtonElement>());
  const searchField = useRef<HTMLInputElement>(null);
  const pendingFocus = useRef<FocusTarget | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const element =
      target === 'search' ? searchField.current : (summaryButtons.current.get(target.line) ?? null);
    // Repli (champ de recherche absent de l'onglet affiché) : l'onglet courant, jamais <body>.
    (element ?? document.getElementById(tabId(idPrefix, tab)))?.focus();
  });

  const problem =
    attempts === 0
      ? null
      : lineInvalid
        ? LINE_INVALID
        : quickPending
          ? QUICK_PENDING
          : draftError(lines);
  const totals = draftTotals(lines);

  function addLines(added: DraftLine[], open: string | null = null, slotNote = '') {
    setLines((current) => [...current, ...added]);
    setOpenKey(open);
    // Sans ligne ouverte (saisie rapide, favori), le focus reste dans l'onglet : on annonce l'ajout.
    if (open === null) {
      const text = `${added.length > 1 ? 'Lignes ajoutées' : 'Ligne ajoutée'} au repas${slotNote}.`;
      // Espace insécable en alternance : un même message répété est annoncé de nouveau.
      setAnnouncement((previous) => (previous === text ? text + String.fromCharCode(160) : text));
    }
  }

  function pickFood(food: Food) {
    const line = foodLine(newId(), food);
    addLines([line], line.key);
  }

  function pickFavorite(favorite: Favorite) {
    let slotNote = '';
    if (lines.length === 0 && favorite.defaultSlot) {
      setSlot(favorite.defaultSlot);
      // Le moment change sans que le focus bouge : l'annonce le dit.
      if (favorite.defaultSlot !== slot)
        slotNote = `, moment : ${SLOT_LABELS[favorite.defaultSlot]}`;
    }
    addLines(
      favorite.items.map((item) => lineFromItem(newId(), item, foodsById)),
      null,
      slotNote,
    );
  }

  function updateLine(next: DraftLine) {
    setLines((current) => current.map((line) => (line.key === next.key ? next : line)));
  }

  function closeLine(key: string) {
    pendingFocus.current = { line: key };
    setOpenKey(null);
  }

  function removeLine(key: string) {
    const index = lines.findIndex((line) => line.key === key);
    // Voisine fermée la plus proche (la ligne ouverte n'a pas de bouton « Modifier »).
    const openAfter = openKey === key ? null : openKey;
    const isClosed = (line: DraftLine) => line.key !== openAfter;
    const neighbour =
      lines.slice(index + 1).find(isClosed) ?? lines.slice(0, index).reverse().find(isClosed);
    pendingFocus.current = neighbour ? { line: neighbour.key } : 'search';
    setLines((current) => current.filter((line) => line.key !== key));
    if (openKey === key) setOpenKey(null);
  }

  function submit() {
    if (lineInvalid || quickPending || draftError(lines)) {
      setAttempts((count) => count + 1);
      return;
    }
    const items = draftToItems(lines);
    onSubmit({
      meal: { id: mealId, eatenOn: date, slot, name: editing?.name ?? null, items },
      favorite: asFavorite
        ? { name: favoriteName.trim() || defaultFavoriteName(lines), defaultSlot: slot, items }
        : null,
    });
  }

  const footer = (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-mut">Total du repas</p>
        <p className="font-head text-xl font-bold tabular-nums">{formatNumber(totals.kcal)} kcal</p>
      </div>
      <p className="-mt-2 text-right text-xs font-semibold text-mut tabular-nums">
        <span aria-hidden>P</span>
        <span className="sr-only">Protéines</span> {formatNutrient('protein', totals.protein)} g ·{' '}
        <span aria-hidden>L</span>
        <span className="sr-only">Lipides</span> {formatNutrient('fat', totals.fat)} g ·{' '}
        <span aria-hidden>G</span>
        <span className="sr-only">Glucides</span> {formatNutrient('carbs', totals.carbs)} g
      </p>
      {problem && (
        <FormAlert key={attempts} tone="error">
          {problem}
        </FormAlert>
      )}
      <Button onClick={submit}>
        {editing ? 'Enregistrer' : `Ajouter ${SLOT_STYLE[slot].target}`}
      </Button>
      {editing && (
        <Button variant="ghost" onClick={() => onDelete(editing)} className="text-status-bad-ink">
          Supprimer ce repas
        </Button>
      )}
    </div>
  );

  return (
    <Sheet open title={entryTitle(request)} onClose={onClose} footer={footer}>
      <div className="flex flex-col gap-4">
        {date !== today && (
          <p className="-mt-1 text-sm font-semibold text-mut">
            Pour {lowerFirst(dayTitle(date, today))}
          </p>
        )}
        <ChipGroup label="Moment du repas" options={SLOT_OPTIONS} value={slot} onChange={setSlot} />
        <Segmented
          label="Mode de saisie"
          idPrefix={idPrefix}
          options={TABS}
          value={tab}
          onChange={setTab}
        />
        <div role="tabpanel" id={panelId(idPrefix, tab)} aria-labelledby={tabId(idPrefix, tab)}>
          {tab === 'foods' && <FoodPicker foods={foods} onPick={pickFood} inputRef={searchField} />}
          {tab === 'quick' && (
            <QuickEntryForm
              onAdd={(label, values) => addLines([quickLine(newId(), label, values)])}
              onPendingChange={setQuickPending}
              extras={extras}
            />
          )}
          {tab === 'favorites' && <FavoritePicker onPick={pickFavorite} />}
        </div>

        <p role="status" className="sr-only">
          {announcement}
        </p>

        <section aria-labelledby={`${idPrefix}-lines`}>
          <h3 id={`${idPrefix}-lines`} className="font-head text-lg font-bold">
            Ce repas
          </h3>
          {lines.length === 0 ? (
            <p className="mt-1 text-sm text-mut">Aucune ligne pour l’instant.</p>
          ) : (
            <ul role="list" className="mt-2 flex flex-col gap-2">
              {lines.map((line) => (
                <li key={line.key}>
                  {line.key === openKey ? (
                    <LineEditor
                      line={line}
                      extras={extras}
                      onChange={updateLine}
                      onRemove={() => removeLine(line.key)}
                      onDone={() => closeLine(line.key)}
                      onInvalidChange={setLineInvalid}
                    />
                  ) : (
                    <LineSummary
                      line={line}
                      onEdit={() => setOpenKey(line.key)}
                      onRemove={() => removeLine(line.key)}
                      editRef={(element) => {
                        if (element) summaryButtons.current.set(line.key, element);
                        else summaryButtons.current.delete(line.key);
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={asFavorite}
              onChange={(event) => setAsFavorite(event.target.checked)}
              className="size-5 cursor-pointer accent-brand-to"
            />
            Enregistrer comme favori
          </label>
          {asFavorite && (
            <TextField
              className="mt-2"
              label="Nom du favori"
              value={favoriteName}
              placeholder={defaultFavoriteName(lines) || 'Ex. Petit-déj habituel'}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="off"
              hint="Laissé vide : le nom des aliments."
              onChange={(event) => setFavoriteName(event.target.value)}
            />
          )}
        </div>
      </div>
    </Sheet>
  );
}

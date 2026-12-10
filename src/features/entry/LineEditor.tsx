import { Check, RotateCcw, Trash2, X } from 'lucide-react';
import { useEffect, useRef, type Ref } from 'react';
import {
  clearLineValue,
  resetLineValue,
  setLineQuantity,
  setLineValue,
  type DraftLine,
} from '../../domain/draft';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE } from '../../domain/limits';
import {
  BASE_NUTRIENTS,
  isExtraNutrient,
  NUTRIENT_LABELS,
  type ExtraNutrient,
  type NutrientKey,
} from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';
import { NumberField } from '../../ui/NumberField';
import { QuantityStepper } from '../../ui/QuantityStepper';
import { TextField } from '../../ui/TextField';

/** Libellés visibles des champs, trop étroits pour le nom complet (qui reste annoncé). */
const SHORT_LABELS: Readonly<Record<NutrientKey, string>> = {
  kcal: 'kcal',
  protein: 'Prot.',
  fat: 'Lip.',
  carbs: 'Gluc.',
  fiber: 'Fibres',
  sugars: 'Sucres',
  salt: 'Sel',
  sat_fat: 'AG sat.',
};

function unitOf(key: NutrientKey): string {
  return key === 'kcal' ? 'kcal' : 'g';
}

function lineName(line: DraftLine): string {
  return line.label.trim() || 'Sans nom';
}

interface LineEditorProps {
  line: DraftLine;
  /** Nutriments supplémentaires activés : proposés pour les lignes d'aliment. */
  extras: readonly ExtraNutrient[];
  onChange: (line: DraftLine) => void;
  onRemove: () => void;
  onDone: () => void;
  /**
   * Un champ de la ligne affiche une erreur (`true`) ou plus aucun (`false`, y compris quand
   * l'éditeur se referme : le texte invalide est alors abandonné, la valeur gardée reste).
   */
  onInvalidChange?: (invalid: boolean) => void;
}

/**
 * Ligne ouverte. Aliment : quantité −/+, raccourcis, valeurs recalculées sauf celles corrigées
 * (badge « corrigé » pour rétablir). Saisie rapide : nom et valeurs directes.
 */
export function LineEditor({
  line,
  extras,
  onChange,
  onRemove,
  onDone,
  onInvalidChange,
}: LineEditorProps) {
  const isFood = line.foodId !== null;
  const container = useRef<HTMLDivElement>(null);
  // Champs en erreur (« quantity » ou un nutriment) : la ligne est invalide tant qu'il en reste un.
  const invalidFields = useRef(new Set<string>());
  const recalculable = line.per100g !== null;
  const keys: NutrientKey[] = [...BASE_NUTRIENTS, ...(isFood ? extras : [])];

  // Le focus passe à la ligne ouverte (et non à un champ : pas de clavier qui surgit sur mobile).
  useEffect(() => {
    container.current?.focus();
  }, []);

  function fieldValidity(field: string) {
    return (valid: boolean) => {
      const fields = invalidFields.current;
      const before = fields.size > 0;
      if (valid) fields.delete(field);
      else fields.add(field);
      const after = fields.size > 0;
      if (after !== before) onInvalidChange?.(after);
    };
  }

  function changeValue(key: NutrientKey, value: number | null) {
    // Seul un supplément peut être vidé (les champs de base sont requis) : il redevient inconnu,
    // et reste inconnu si la quantité change (correction manuelle, badge « corrigé »).
    if (value === null) onChange(clearLineValue(line, key));
    else onChange(setLineValue(line, key, value));
  }

  return (
    <div
      ref={container}
      role="group"
      aria-label={`Modifier : ${lineName(line)}`}
      tabIndex={-1}
      className="rounded-tile bg-card p-4 shadow-card outline-none ring-2 ring-brand-from/50"
    >
      {isFood ? (
        <p className="font-head text-lg font-bold">{line.label}</p>
      ) : (
        <TextField
          label="Nom"
          value={line.label}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          error={line.label.trim() === '' ? 'Donne un nom à cette saisie.' : undefined}
          onChange={(event) => onChange({ ...line, label: event.target.value })}
        />
      )}

      {recalculable && line.quantityG !== null && (
        <div className="mt-3">
          <QuantityStepper
            value={line.quantityG}
            portionG={line.portionG}
            onChange={(quantity) => onChange(setLineQuantity(line, quantity))}
            onValidityChange={fieldValidity('quantity')}
          />
        </div>
      )}
      {isFood && !recalculable && (
        <p className="mt-1 text-sm text-mut">
          {line.quantityG !== null ? `${formatNumber(line.quantityG, 1)} g · ` : ''}
          Aliment introuvable : valeurs figées.
        </p>
      )}

      <div className="mt-4 grid grid-cols-4 gap-2">
        {keys.map((key) => (
          <div key={key}>
            <NumberField
              label={`${NUTRIENT_LABELS[key]} (${unitOf(key)})`}
              shortLabel={SHORT_LABELS[key]}
              decimals={key === 'kcal' ? 0 : 1}
              max={MAX_NUTRIENT_VALUE}
              required={!isExtraNutrient(key)}
              value={line.values[key] ?? null}
              onValueChange={(value) => changeValue(key, value)}
              onValidityChange={fieldValidity(key)}
              inputClassName="px-2 text-center"
            />
            {recalculable && line.overridden.includes(key) && (
              <button
                type="button"
                aria-label={`${NUTRIENT_LABELS[key]} : valeur corrigée, rétablir le calcul automatique`}
                onClick={() => onChange(resetLineValue(line, key))}
                className="mt-1 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-full bg-status-mid-bg px-2 text-[11px] font-bold text-status-mid-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
              >
                <RotateCcw aria-hidden className="size-3" />
                corrigé
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          variant="ghost"
          aria-label={`Retirer ${lineName(line)}`}
          onClick={onRemove}
          className="flex-1 text-status-bad-ink"
        >
          <Trash2 aria-hidden className="size-4" />
          Retirer
        </Button>
        <Button variant="ghost" onClick={onDone} className="flex-1">
          <Check aria-hidden className="size-4" />
          Terminé
        </Button>
      </div>
    </div>
  );
}

interface LineSummaryProps {
  line: DraftLine;
  onEdit: () => void;
  onRemove: () => void;
  /** Pour rendre le focus au bouton de modification quand la ligne se referme. */
  editRef?: Ref<HTMLButtonElement>;
}

/** Ligne refermée : nom, quantité (ou « Saisie rapide »), kcal. */
export function LineSummary({ line, onEdit, onRemove, editRef }: LineSummaryProps) {
  const name = lineName(line);
  const detail = line.quantityG !== null ? `${formatNumber(line.quantityG, 1)} g` : 'Saisie rapide';
  const kcal = formatNumber(line.values.kcal);
  return (
    <div className="flex items-center rounded-tile bg-card shadow-card">
      <button
        type="button"
        ref={editRef}
        onClick={onEdit}
        aria-label={`Modifier ${name}, ${detail}, ${kcal} kcal`}
        className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-tile px-4 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-to"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{name}</span>
          <span className="block text-xs text-mut">
            {detail}
            {line.overridden.length > 0 ? ' · corrigé' : ''}
          </span>
        </span>
        <span className="shrink-0 text-sm font-bold tabular-nums">{kcal} kcal</span>
      </button>
      <button
        type="button"
        aria-label={`Retirer ${name}`}
        onClick={onRemove}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-mut transition-colors duration-200 hover:text-status-bad-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}

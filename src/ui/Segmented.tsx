import { rovingKeyDown } from './roving';

export function tabId(prefix: string, value: string): string {
  return `${prefix}-tab-${value}`;
}

export function panelId(prefix: string, value: string): string {
  return `${prefix}-panel-${value}`;
}

interface SegmentedProps<T extends string> {
  label: string;
  /** Préfixe des identifiants des onglets et des panneaux (`tabId`, `panelId`). */
  idPrefix: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Sélecteur segmenté à sémantique d'onglets ; le panneau porte `id={panelId(…)}`. */
export function Segmented<T extends string>({
  label,
  idPrefix,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  const values = options.map((option) => option.value);
  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={(event) => rovingKeyDown(event, values, value, onChange)}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-track p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            id={tabId(idPrefix, option.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId(idPrefix, option.value)}
            tabIndex={selected ? 0 : -1}
            data-value={option.value}
            onClick={() => onChange(option.value)}
            className={`min-h-11 cursor-pointer rounded-[10px] px-2 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to ${selected ? 'bg-card text-ink shadow-card' : 'text-mut hover:text-ink'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

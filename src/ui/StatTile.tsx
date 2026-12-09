interface StatTileProps {
  label: string;
  /** Valeur déjà formatée (« 71 », « 1 632 », « – »). */
  value: string;
  unit?: string;
}

/** Tuile de statistique : libellé, puis valeur en chiffres tabulaires. */
export function StatTile({ label, value, unit }: StatTileProps) {
  return (
    <div className="rounded-tile bg-card p-3 shadow-card">
      <p className="text-xs font-semibold text-mut">{label}</p>
      <p className="mt-1.5 font-head text-2xl font-bold tabular-nums">
        {value}
        {unit && <span className="font-body text-sm font-semibold text-mut">{` ${unit}`}</span>}
      </p>
    </div>
  );
}

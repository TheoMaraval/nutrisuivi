import { RefreshCw } from 'lucide-react';

interface UpdateBannerProps {
  onUpdate: () => void;
  onDismiss: () => void;
}

const ACTION =
  'min-h-11 shrink-0 cursor-pointer rounded-[10px] px-3 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to';

/** Une nouvelle version de l'app est prête : la charger maintenant ou plus tard. */
export function UpdateBanner({ onUpdate, onDismiss }: UpdateBannerProps) {
  return (
    <div className="mx-auto flex max-w-md flex-wrap items-center gap-x-2 rounded-control bg-card px-4 py-1.5 text-sm font-semibold shadow-card ring-1 ring-line">
      <RefreshCw aria-hidden className="size-4 shrink-0 text-brand-to" />
      <span className="min-w-0 flex-1 py-1.5">Nouvelle version disponible.</span>
      <div className="flex basis-full items-center justify-end gap-2">
        <button type="button" onClick={onDismiss} className={`${ACTION} text-mut hover:text-ink`}>
          Plus tard
        </button>
        <button
          type="button"
          onClick={onUpdate}
          className={`${ACTION} bg-linear-to-br from-cta-from to-cta-to text-on-cta`}
        >
          Mettre à jour
        </button>
      </div>
    </div>
  );
}

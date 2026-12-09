import { WifiOff } from 'lucide-react';

export const OFFLINE_MESSAGE = 'Hors ligne : consultation seule, saisie indisponible';

/** Bandeau hors ligne (spec §9). Le texte porte le sens, l'icône est décorative. */
export function OfflineBanner() {
  return (
    <p className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-control bg-status-mid-bg px-4 py-2 text-sm font-semibold text-status-mid-ink">
      <WifiOff aria-hidden className="size-4 shrink-0" />
      <span>{OFFLINE_MESSAGE}</span>
    </p>
  );
}

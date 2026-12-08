import { Loader2 } from 'lucide-react';

/** Écran d'attente plein écran, annoncé aux lecteurs d'écran. */
export function Splash({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-3 text-mut">
        <Loader2
          aria-hidden
          className="size-8 animate-spin text-brand-to motion-reduce:animate-none"
        />
        <span className="text-sm font-semibold">{label}</span>
      </div>
    </div>
  );
}

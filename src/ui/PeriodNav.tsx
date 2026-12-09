import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';

/** Bouton rond à icône (navigation entre périodes), cible de 44 × 44 px. */
export const ICON_BUTTON =
  'grid size-11 cursor-pointer place-items-center rounded-full text-ink transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-30';

interface PeriodNavProps {
  /** Période affichée (« Décembre 2026 », « 7 – 13 déc. »), en titre de niveau 2. */
  label: string;
  previousLabel: string;
  nextLabel: string;
  onPrevious: () => void;
  onNext: () => void;
  /** La période suivante serait dans le futur. */
  nextDisabled: boolean;
}

/**
 * Titre de la période et boutons précédent / suivant. Le titre est annoncé quand il change. Si
 * « suivant » devient indisponible sous le doigt, le focus passe au titre au lieu d'être perdu.
 */
export function PeriodNav({
  label,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
  nextDisabled,
}: PeriodNavProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedForward = useRef(false);
  useEffect(() => {
    if (!movedForward.current) return;
    movedForward.current = false;
    if (nextDisabled) headingRef.current?.focus();
  }, [label, nextDisabled]);

  return (
    <div className="flex items-center justify-between gap-2">
      <h2
        ref={headingRef}
        tabIndex={-1}
        aria-live="polite"
        className="font-head text-lg font-bold focus:outline-none"
      >
        {label}
      </h2>
      <div className="flex shrink-0 gap-1">
        <button
          type="button"
          aria-label={previousLabel}
          onClick={onPrevious}
          className={ICON_BUTTON}
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          aria-label={nextLabel}
          disabled={nextDisabled}
          onClick={() => {
            movedForward.current = true;
            onNext();
          }}
          className={ICON_BUTTON}
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}

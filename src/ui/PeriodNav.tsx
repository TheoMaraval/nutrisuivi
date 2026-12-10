import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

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
 * Titre de la période et boutons précédent / suivant. Le nouveau libellé est annoncé par une zone
 * `sr-only` ; si « suivant » devient indisponible sous le doigt, le focus passe au titre au lieu
 * d'être perdu, sans seconde annonce.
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
  const shownLabel = useRef(label);
  // Texte de la zone d'annonce : vide au montage, et quand le focus passe au titre (déjà lu).
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    // Montage, et second passage de StrictMode : rien à annoncer.
    if (shownLabel.current === label) return;
    shownLabel.current = label;
    const focusHeading = movedForward.current && nextDisabled;
    movedForward.current = false;
    if (focusHeading) {
      setAnnouncement('');
      headingRef.current?.focus();
    } else {
      setAnnouncement(label);
    }
  }, [label, nextDisabled]);

  return (
    <div className="flex items-center justify-between gap-2">
      <h2 ref={headingRef} tabIndex={-1} className="font-head text-lg font-bold focus:outline-none">
        {label}
      </h2>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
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

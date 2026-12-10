import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** Zone fixe sous le contenu défilant (total, bouton principal). */
  footer?: ReactNode;
  /** Envoi en cours : le panneau ne se ferme pas (bouton désactivé, Échap et fond sans effet). */
  busy?: boolean;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Panneaux ouverts, du plus ancien au plus récent : le premier fige le défilement, le dernier le rend. */
const openSheets: object[] = [];
let savedOverflow = '';

/**
 * Panneau modal qui monte du bas de l'écran : focus pris à l'ouverture et rendu à la fermeture,
 * Tab piégé dans le panneau, Échap et le fond ferment (sauf pendant `busy`), défilement de la page bloqué.
 */
export function Sheet({ open, title, onClose, children, footer, busy = false }: SheetProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  });

  useEffect(() => {
    if (!open) return;
    const token = {};
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (openSheets.length === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openSheets.push(token);
    panel.current?.focus();

    function onKeyDown(event: globalThis.KeyboardEvent) {
      const element = panel.current;
      // Seul le panneau le plus récent réagit.
      if (!element || openSheets[openSheets.length - 1] !== token) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!busyRef.current) onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusables = [...element.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!(active instanceof Node) || !element.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && (active === first || active === element)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openSheets.splice(openSheets.indexOf(token), 1);
      if (openSheets.length === 0) document.body.style.overflow = savedOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <div
        aria-hidden
        data-sheet-backdrop
        className="absolute inset-0 bg-[#0b1b17]/45 backdrop-blur-[2px] motion-safe:animate-fade-in"
        onClick={busy ? undefined : onClose}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-[32px] bg-bg shadow-card outline-none motion-safe:animate-sheet-in"
      >
        <div
          aria-hidden
          className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-status-none"
        />
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-3">
          <h2 id={titleId} className="font-head text-2xl font-extrabold tracking-tight">
            {title}
          </h2>
          {/* `disabled` natif (et non `aria-disabled` comme Button) : le focus ne peut pas être ici quand un envoi démarre. */}
          <button
            type="button"
            aria-label="Fermer"
            disabled={busy}
            onClick={onClose}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-track text-ink transition-opacity duration-200 hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-line px-5 pb-[max(env(safe-area-inset-bottom),1rem)] pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

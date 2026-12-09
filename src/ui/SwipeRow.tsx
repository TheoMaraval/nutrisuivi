import { Trash2 } from 'lucide-react';
import { useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react';

interface SwipeRowProps {
  children: ReactNode;
  /** Appelé quand la ligne est glissée assez loin vers la gauche. */
  onSwipe: () => void;
  /** Texte révélé sous la ligne (décoratif : l'action doit exister ailleurs pour le clavier). */
  actionLabel: string;
}

const THRESHOLD_PX = 96;
const DEAD_ZONE_PX = 8;

/** Ligne qui se glisse vers la gauche pour révéler une action (suppression). */
export function SwipeRow({ children, onSwipe, actionLabel }: SwipeRowProps) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  // Copie du décalage lisible au relâchement, même si React n'a pas encore rendu le dernier mouvement.
  const lastOffset = useRef(0);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    start.current = { x: event.clientX, y: event.clientY };
    moved.current = false;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    if (!moved.current) {
      if (Math.abs(dx) < DEAD_ZONE_PX && Math.abs(dy) < DEAD_ZONE_PX) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        start.current = null; // défilement vertical : on laisse faire la page
        return;
      }
      moved.current = true;
      setDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointeur déjà relâché ou capture non prise en charge : le glissement marche sans.
      }
    }
    lastOffset.current = Math.min(0, dx);
    setOffset(lastOffset.current);
  }

  function onPointerEnd() {
    if (start.current && lastOffset.current <= -THRESHOLD_PX) onSwipe();
    start.current = null;
    lastOffset.current = 0;
    setDragging(false);
    setOffset(0);
    // Le clic éventuel suit tout de suite le relâchement : le drapeau ne doit pas rester levé.
    setTimeout(() => {
      moved.current = false;
    }, 0);
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!moved.current || event.detail === 0) return; // detail 0 : clavier ou lecteur d'écran
    moved.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className="relative overflow-hidden rounded-tile">
      <div
        aria-hidden
        className="absolute inset-0 flex items-center justify-end gap-2 bg-status-bad-bg px-5 text-sm font-bold text-status-bad-ink"
      >
        <Trash2 className="size-5" />
        {actionLabel}
      </div>
      <div
        className={`relative touch-pan-y bg-card ${dragging ? 'select-none' : 'transition-transform duration-200 ease-out motion-reduce:transition-none'}`}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
      >
        {children}
      </div>
    </div>
  );
}

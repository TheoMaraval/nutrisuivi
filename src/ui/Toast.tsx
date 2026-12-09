import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface ToastOptions {
  message: string;
  action?: { label: string; onAction: () => void };
  tone?: 'info' | 'error';
  /** Durée d'affichage ; 5 s par défaut (spec §9). */
  durationMs?: number;
}

type ShowToast = (options: ToastOptions) => void;

const ToastContext = createContext<ShowToast | null>(null);
const DismissContext = createContext<(() => void) | null>(null);

/** Un seul toast à la fois, en bas de l'écran, au-dessus de la barre d'onglets. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nextId = useRef(0);

  const arm = useCallback((id: number, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () => setToast((current) => (current?.id === id ? null : current)),
      delay,
    );
  }, []);

  const show = useCallback<ShowToast>(
    (options) => {
      const id = ++nextId.current;
      setToast({ ...options, id });
      arm(id, options.durationMs ?? 5000);
    },
    [arm],
  );

  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    setToast(null);
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  function act(onAction: () => void) {
    clearTimeout(timer.current);
    setToast(null);
    onAction();
  }

  /** Pause pendant le survol ou le focus ; à la fin, le délai complet repart. */
  function pause() {
    clearTimeout(timer.current);
  }
  function resume() {
    if (toast) arm(toast.id, toast.durationMs ?? 5000);
  }

  const tone =
    toast?.tone === 'error'
      ? 'bg-card text-status-bad-ink ring-1 ring-status-bad/40'
      : 'bg-ink text-bg';

  return (
    <ToastContext value={show}>
      <DismissContext value={dismiss}>{children}</DismissContext>
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-50 flex justify-center px-4"
      >
        {toast && (
          <div
            key={toast.id}
            onPointerEnter={pause}
            onPointerLeave={resume}
            onFocus={pause}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) resume();
            }}
            className={`pointer-events-auto flex min-h-12 max-w-md items-center gap-3 rounded-control px-4 py-2 text-sm font-semibold shadow-card motion-safe:animate-fade-in ${tone}`}
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => act(toast.action!.onAction)}
                className="ml-auto min-h-11 shrink-0 cursor-pointer rounded-[10px] px-2 font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast doit être utilisé dans un ToastProvider.');
  return show;
}

/** Efface le toast affiché et son action (changement de compte : l'action viserait l'ancien). */
export function useDismissToast(): () => void {
  const dismiss = useContext(DismissContext);
  if (!dismiss) throw new Error('useDismissToast doit être utilisé dans un ToastProvider.');
  return dismiss;
}

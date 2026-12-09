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

/** Un seul toast à la fois, en bas de l'écran, au-dessus de la barre d'onglets. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nextId = useRef(0);

  const show = useCallback<ShowToast>((options) => {
    clearTimeout(timer.current);
    const id = ++nextId.current;
    setToast({ ...options, id });
    timer.current = setTimeout(
      () => setToast((current) => (current?.id === id ? null : current)),
      options.durationMs ?? 5000,
    );
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  function act(onAction: () => void) {
    clearTimeout(timer.current);
    setToast(null);
    onAction();
  }

  const tone =
    toast?.tone === 'error'
      ? 'bg-status-bad-bg text-status-bad-ink ring-1 ring-status-bad/30'
      : 'bg-ink text-bg';

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-50 flex justify-center px-4"
      >
        {toast && (
          <div
            key={toast.id}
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

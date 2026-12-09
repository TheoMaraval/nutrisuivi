import { useRegisterSW } from 'virtual:pwa-register/react';
import { logError } from '../ui/logError';
import { OfflineBanner } from '../ui/OfflineBanner';
import { UpdateBanner } from '../ui/UpdateBanner';
import { useOnline } from '../ui/useOnline';

// Une PWA installée reste ouverte des jours sans vraie navigation (HashRouter) : le navigateur ne
// cherche donc pas de nouvelle version. On la cherche à chaque retour dans l'app. L'inscription
// n'arrive qu'une fois par chargement ; un seul écouteur, qui lit la dernière inscription connue.
let registration: ServiceWorkerRegistration | undefined;
let listening = false;

function checkForUpdate(): void {
  if (document.visibilityState !== 'visible' || !navigator.onLine) return;
  registration?.update().catch((error: unknown) => logError(error, 'Service worker'));
}

function watchRegistration(
  _swUrl: string,
  newRegistration: ServiceWorkerRegistration | undefined,
): void {
  registration = newRegistration;
  if (listening) return;
  listening = true;
  document.addEventListener('visibilitychange', checkForUpdate);
}

/**
 * Bandeaux en haut de toutes les pages, écran de chargement compris : hors ligne (spec §9) et
 * nouvelle version disponible. La zone `aria-live` reste montée pour que l'apparition d'un bandeau
 * soit annoncée ; sans rôle `status`, elle ne se confond pas avec le toast.
 */
export function StatusBanners() {
  const online = useOnline();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: watchRegistration,
    onRegisterError: (error) => logError(error, 'Service worker'),
  });
  const visible = !online || needRefresh;

  return (
    <div
      aria-live="polite"
      className={
        visible
          ? 'sticky top-0 z-40 flex flex-col gap-2 bg-bg px-5 pb-2 pt-[max(env(safe-area-inset-top),0.5rem)]'
          : undefined
      }
    >
      {!online && <OfflineBanner />}
      {needRefresh && (
        <UpdateBanner
          onUpdate={() => void updateServiceWorker(true)}
          onDismiss={() => setNeedRefresh(false)}
        />
      )}
    </div>
  );
}

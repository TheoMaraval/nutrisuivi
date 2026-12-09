import { useRegisterSW } from 'virtual:pwa-register/react';
import { logError } from '../ui/logError';
import { OfflineBanner } from '../ui/OfflineBanner';
import { UpdateBanner } from '../ui/UpdateBanner';
import { useOnline } from '../ui/useOnline';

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
  } = useRegisterSW({ onRegisterError: (error) => logError(error, 'Service worker') });
  const visible = !online || needRefresh;

  return (
    <div
      aria-live="polite"
      className={
        visible
          ? 'sticky top-0 z-40 flex flex-col gap-2 bg-bg px-4 pb-2 pt-[max(env(safe-area-inset-top),0.5rem)]'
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

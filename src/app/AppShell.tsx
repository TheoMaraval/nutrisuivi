import { EntryProvider } from '../features/entry/EntryProvider';
import { ScreenBoundary } from './ScreenBoundary';
import { TabBar } from './TabBar';

/**
 * Écrans connectés : panneau d'ajout disponible partout, barre d'onglets toujours utilisable
 * (la limite d'erreur n'entoure que l'écran), marge basse pour ne rien cacher sous la barre.
 */
export function AppShell() {
  return (
    <EntryProvider>
      <div className="pb-[calc(env(safe-area-inset-bottom)+7rem)]">
        <ScreenBoundary />
      </div>
      <TabBar />
    </EntryProvider>
  );
}

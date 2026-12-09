import { useEffect, useState } from 'react';
import { toIsoDate, type IsoDate } from '../../domain/period';

/**
 * Date locale du jour. Vérifiée chaque minute et au retour sur l'app : une app restée ouverte
 * passe au lendemain sans rechargement.
 */
export function useToday(): IsoDate {
  const [today, setToday] = useState(() => toIsoDate(new Date()));
  useEffect(() => {
    const refresh = () => setToday(toIsoDate(new Date()));
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return today;
}

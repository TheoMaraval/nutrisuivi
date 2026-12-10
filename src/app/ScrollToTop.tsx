import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router';

/**
 * Un nouvel écran s'ouvre en haut de page : sans cela, le défilement de l'écran précédent
 * est conservé (passer de Mes aliments, défilé, à l'Historique l'ouvrait en bas).
 */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

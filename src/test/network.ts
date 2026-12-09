/** Simule l'état réseau vu par le navigateur (jsdom se dit toujours en ligne). */
export function setOnline(online: boolean): void {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
}

export function goOffline(): void {
  setOnline(false);
  window.dispatchEvent(new Event('offline'));
}

export function goOnline(): void {
  setOnline(true);
  window.dispatchEvent(new Event('online'));
}

/** Rend la main au `navigator.onLine` de jsdom (à appeler dans `afterEach`). */
export function resetOnline(): void {
  Reflect.deleteProperty(navigator, 'onLine');
}

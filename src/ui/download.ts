/** Propose le téléchargement d'un fichier produit dans le navigateur. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari lit le fichier après le clic : on libère l'URL plus tard.
  setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
}

/**
 * Vrai si le navigateur sait partager des fichiers (feuille de partage). Sur iPhone, un `<a download>`
 * sur un blob n'aboutit pas toujours dans une PWA installée : le partage est alors la voie sûre.
 */
export function canShareFiles(): boolean {
  if (typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files: [new File([''], 'test.txt', { type: 'text/plain' })] });
  } catch {
    return false;
  }
}

/**
 * Ouvre la feuille de partage pour un fichier. À appeler directement dans le geste de l'utilisateur
 * (clic) : après un `await` long, le navigateur refuse le partage. Une annulation n'est pas une erreur.
 */
export async function shareFile(file: File): Promise<'shared' | 'cancelled'> {
  try {
    await navigator.share({ files: [file] });
    return 'shared';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
    throw error;
  }
}

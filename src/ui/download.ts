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

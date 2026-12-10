/** Cellule CSV (RFC 4180) : guillemets si la valeur contient une virgule, un guillemet ou un saut de ligne. */
function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Tableau d'objets → CSV RFC 4180 (virgule, CRLF), colonnes dans l'ordre donné, en-tête compris. */
export function toCsv(
  rows: readonly Record<string, unknown>[],
  columns: readonly string[],
): string {
  const lines = [
    columns.join(','),
    ...rows.map((row) => columns.map((key) => cell(row[key])).join(',')),
  ];
  return `${lines.join('\r\n')}\r\n`;
}

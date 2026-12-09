/**
 * Cherche une clé secrète Supabase dans un dossier de build (dist/ par défaut) : valeur
 * `sb_secret_…` ou JWT `service_role`. N'affiche jamais la valeur, seulement le fichier et le type.
 * Usage : npm run check:secrets
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findSecretKinds } from './secretScan.ts';

const root = process.argv[2] ?? 'dist';
if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
  console.error(`Dossier introuvable : ${root}. Lance d’abord npm run build.`);
  process.exit(1);
}

const TEXT_FILE = /\.(?:html|js|mjs|css|json|webmanifest|txt|map|svg)$/;
let found = 0;
for (const name of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
  const file = join(root, name);
  if (!TEXT_FILE.test(file) || !statSync(file).isFile()) continue;
  for (const kind of findSecretKinds(readFileSync(file, 'utf8'))) {
    console.error(`Clé secrète possible (${kind}) dans ${file}`);
    found += 1;
  }
}
if (found > 0) process.exit(1);
console.log(`Aucune clé secrète dans ${root}/.`);

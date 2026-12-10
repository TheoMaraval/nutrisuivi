import {
  ChevronRight,
  FileArchive,
  FileJson,
  KeyRound,
  LogOut,
  Save,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { toIsoDate } from '../../domain/period';
import { Button } from '../../ui/Button';
import { canShareFile, downloadBlob, shareFile, shouldShareExport } from '../../ui/download';
import { FormAlert } from '../../ui/FormAlert';
import { logError } from '../../ui/logError';
import { useAuth } from '../auth/AuthProvider';
import { SettingsCard, SettingsSubpage, backState } from '../settings/SettingsSubpage';
import { DeleteAccountSheet } from './DeleteAccountSheet';
import { buildCsvZip, buildJsonExport, exportFileName } from './exportFiles';

type ExportKind = 'json' | 'zip';

const EXPORT_BUTTONS: readonly {
  kind: ExportKind;
  icon: LucideIcon;
  download: string;
  share: string;
}[] = [
  { kind: 'json', icon: FileJson, download: 'Exporter en JSON', share: 'Préparer l’export JSON' },
  {
    kind: 'zip',
    icon: FileArchive,
    download: 'Exporter en CSV (zip)',
    share: 'Préparer l’export CSV (zip)',
  },
];

const SAVE_ERROR = 'Impossible d’enregistrer le fichier. Réessaie, ou prépare l’export à nouveau.';

export function AccountPage() {
  const connectionId = useId();
  const dataId = useId();
  const deleteId = useId();
  const email = useAuth().session?.user.email ?? null;

  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<ExportKind | null>(null);
  const [exported, setExported] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  // Sur une PWA installée sur appareil tactile (iPhone), le téléchargement par
  // lien n'aboutit pas toujours. Le partage exige un geste de l'utilisateur, perdu après la
  // préparation (réseau, zip) : on prépare, puis un second bouton partage dans le geste.
  const [shareMode] = useState(shouldShareExport);
  const [prepared, setPrepared] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function signOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await getRepos().auth.signOut();
    } catch (cause) {
      logError(cause, 'Déconnexion');
      setSignOutError(userMessage(cause));
      setSigningOut(false);
    }
  }

  async function runExport(kind: ExportKind) {
    setExporting(kind);
    setExportError(null);
    setExported(null);
    setPrepared(null);
    try {
      const data = await getRepos().account.exportData();
      const now = new Date();
      const fileName = exportFileName(toIsoDate(now), kind);
      const meta = { email, exportedAt: now.toISOString() };
      const blob = kind === 'json' ? buildJsonExport(data, meta) : await buildCsvZip(data, meta);
      // Le mode partage se décide sur le vrai fichier : si le navigateur le refuse (Chrome Android
      // pour le JSON et le zip), le téléchargement direct reste la seule voie.
      const file = shareMode ? new File([blob], fileName, { type: blob.type }) : null;
      if (file && canShareFile(file)) setPrepared(file);
      else downloadBlob(blob, fileName);
      setExported(fileName);
    } catch (cause) {
      logError(cause, 'Export des données');
      setExportError(userMessage(cause));
    } finally {
      setExporting(null);
    }
  }

  // Appelé directement par le clic : aucun `await` avant le partage, sinon le geste est perdu.
  async function saveFile(file: File) {
    setSaving(true);
    setExportError(null);
    try {
      await shareFile(file);
    } catch (cause) {
      logError(cause, 'Partage de l’export');
      setExportError(SAVE_ERROR);
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsSubpage title="Compte">
      <SettingsCard title="Connexion" titleId={connectionId}>
        {signOutError && <FormAlert tone="error">{signOutError}</FormAlert>}
        <p className="text-mut">{email ? `Connecté avec ${email}` : 'Connecté'}</p>
        <Link
          to="/reglages/mot-de-passe"
          state={backState('/reglages/compte')}
          className="flex min-h-12 items-center gap-3 rounded-control border border-line px-4 font-semibold transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
        >
          <KeyRound aria-hidden className="size-5 shrink-0 text-brand-to" />
          <span className="flex-1">Changer le mot de passe</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
        </Link>
        <Button variant="ghost" loading={signingOut} onClick={() => void signOut()}>
          <LogOut aria-hidden className="size-5" />
          Se déconnecter
        </Button>
      </SettingsCard>

      <SettingsCard title="Mes données" titleId={dataId}>
        <p className="leading-relaxed text-mut">
          Télécharge une copie de toutes tes données : profil, objectifs, aliments, repas et
          favoris.
        </p>
        <p className="text-sm text-mut">
          Dans Excel, ouvre les CSV par Données › À partir d’un fichier texte/CSV : ils utilisent la
          virgule comme séparateur et le point comme décimale.
        </p>
        {exportError && <FormAlert tone="error">{exportError}</FormAlert>}
        {exported && <FormAlert tone="success">Export prêt : {exported}</FormAlert>}
        {EXPORT_BUTTONS.map(({ kind, icon: Icon, download, share }) => (
          <Button
            key={kind}
            variant="ghost"
            loading={exporting === kind}
            disabled={exporting !== null && exporting !== kind}
            onClick={() => void runExport(kind)}
          >
            <Icon aria-hidden className="size-5" />
            {shareMode ? share : download}
          </Button>
        ))}
        {prepared && (
          <Button loading={saving} onClick={() => void saveFile(prepared)}>
            <Save aria-hidden className="size-5" />
            Enregistrer le fichier
          </Button>
        )}
      </SettingsCard>

      <SettingsCard title="Supprimer mon compte" titleId={deleteId}>
        <p className="leading-relaxed text-mut">
          Efface définitivement ton compte et toutes tes données.
        </p>
        <Button variant="ghost" className="text-status-bad-ink" onClick={() => setDeleteOpen(true)}>
          Supprimer mon compte
        </Button>
      </SettingsCard>
      <DeleteAccountSheet open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </SettingsSubpage>
  );
}

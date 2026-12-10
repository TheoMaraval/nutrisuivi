import { useState } from 'react';
import { DataError, userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { logError } from '../../ui/logError';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';
import { clearAccountDeleted, markAccountDeleted } from '../auth/accountDeleted';

const CONFIRM_WORD = 'SUPPRIMER';

/**
 * Seconde confirmation de la suppression du compte (spec §8). Après la suppression, la session
 * locale se ferme : AuthProvider (qui vide aussi le cache) et RequireAuth mènent à la connexion,
 * qui affiche la confirmation.
 */
export function DeleteAccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [word, setWord] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmed = word.trim().toLocaleUpperCase('fr') === CONFIRM_WORD;

  // Fermeture par Annuler, Échap ou le fond : la prochaine ouverture repart de zéro.
  function close() {
    setWord('');
    setError(null);
    onClose();
  }

  async function deleteAccount() {
    setPending(true);
    setError(null);
    // Posé avant l'appel : la déconnexion qui suit peut afficher la connexion avant la fin de l'await.
    markAccountDeleted();
    try {
      await getRepos().account.deleteAccount();
    } catch (cause) {
      clearAccountDeleted();
      if (!(cause instanceof DataError)) logError(cause, 'Suppression du compte');
      setError(userMessage(cause));
      setPending(false);
    }
  }

  return (
    <Sheet
      open={open}
      title="Supprimer ton compte ?"
      busy={pending}
      onClose={close}
      footer={
        <div className="flex flex-col gap-2">
          <Button
            loading={pending}
            disabled={!confirmed}
            onClick={() => void deleteAccount()}
            variant="danger"
          >
            Supprimer définitivement
          </Button>
          <Button variant="ghost" disabled={pending} onClick={close}>
            Annuler
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <p className="leading-relaxed text-mut">Seront effacés définitivement :</p>
        <ul role="list" className="list-disc pl-5 leading-relaxed text-mut">
          <li>ton compte et ton email ;</li>
          <li>tes objectifs, aliments, repas et favoris.</li>
        </ul>
        <p className="font-semibold">
          C’est impossible à annuler. Exporte tes données avant si tu veux les garder.
        </p>
        <TextField
          label={`Pour confirmer, écris ${CONFIRM_WORD}`}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          autoCapitalize="characters"
          value={word}
          onChange={(event) => setWord(event.target.value)}
        />
      </div>
    </Sheet>
  );
}

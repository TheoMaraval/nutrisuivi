import type { ReactNode } from 'react';
import { Button } from './Button';
import { FormAlert } from './FormAlert';
import { Sheet } from './Sheet';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  /** Texte d'explication des conséquences. */
  children?: ReactNode;
  pending?: boolean;
  /** Message d'échec, déjà traduit (`userMessage`). */
  error?: string | null;
  /** Action destructrice : bouton rouge. */
  danger?: boolean;
}

/** Demande de confirmation dans un panneau du bas ; l'appelant gère l'envoi et l'erreur. */
export function ConfirmDialog({
  open,
  title,
  confirmLabel,
  onConfirm,
  onClose,
  children,
  pending = false,
  error = null,
  danger = false,
}: ConfirmDialogProps) {
  return (
    <Sheet
      open={open}
      title={title}
      busy={pending}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          <Button
            loading={pending}
            onClick={() => onConfirm()}
            variant={danger ? 'danger' : 'primary'}
          >
            {confirmLabel}
          </Button>
          <Button variant="ghost" disabled={pending} onClick={onClose}>
            Annuler
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        {children && <div className="leading-relaxed text-mut">{children}</div>}
      </div>
    </Sheet>
  );
}

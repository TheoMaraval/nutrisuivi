import { Button } from './Button';

interface LoadErrorProps {
  title: string;
  /** Message pour l'utilisateur (`userMessage(error)`), jamais le détail technique. */
  message: string;
  onRetry: () => void;
}

/** Échec de chargement d'un écran, avec « Réessayer ». */
export function LoadError({ title, message, onRetry }: LoadErrorProps) {
  return (
    <div role="alert" className="rounded-card bg-card p-5 text-center shadow-card">
      <p className="font-head text-lg font-bold">{title}</p>
      <p className="mt-1 text-sm text-mut">{message}</p>
      <Button className="mt-3" onClick={onRetry}>
        Réessayer
      </Button>
    </div>
  );
}

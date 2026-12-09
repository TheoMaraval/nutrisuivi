import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Journalisation (le détail technique ne s'affiche jamais : spec §9). */
  onError?: (error: unknown, info: ErrorInfo) => void;
  /** Remplace le message par défaut. */
  fallback?: ReactNode;
  /** Action du bouton « Recharger » ; recharge la page par défaut. */
  onReload?: () => void;
}

/** Message affiché à la place d'un écran en panne. */
export function ReloadFallback({
  onReload = () => window.location.reload(),
}: {
  onReload?: () => void;
}) {
  return (
    <div role="alert" className="grid min-h-[50dvh] place-items-center px-5 text-center">
      <div>
        <p className="font-head text-xl font-bold">Cet écran a rencontré un problème.</p>
        <p className="mt-1 text-mut">Recharge l’app pour continuer.</p>
        <Button className="mt-4" onClick={onReload}>
          Recharger
        </Button>
      </div>
    </div>
  );
}

/** Limite d'erreur : une panne de rendu n'emporte que l'écran concerné (spec §9). */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback ?? <ReloadFallback onReload={this.props.onReload} />;
  }
}

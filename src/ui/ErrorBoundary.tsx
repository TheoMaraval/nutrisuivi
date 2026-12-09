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
  /**
   * Une valeur différente efface la panne (par exemple l'adresse de l'écran). Contrairement à une
   * `key`, elle ne remonte pas des enfants sains : leur état et le focus sont conservés.
   */
  resetKey?: unknown;
}

interface ErrorBoundaryState {
  failed: boolean;
  resetKey: unknown;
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
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { failed: true };
  }

  static getDerivedStateFromProps(
    props: ErrorBoundaryProps,
    state: ErrorBoundaryState,
  ): Partial<ErrorBoundaryState> | null {
    return Object.is(props.resetKey, state.resetKey)
      ? null
      : { failed: false, resetKey: props.resetKey };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback ?? <ReloadFallback onReload={this.props.onReload} />;
  }
}

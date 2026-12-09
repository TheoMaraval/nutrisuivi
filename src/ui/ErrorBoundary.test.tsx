import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Boom(): never {
  throw new Error('panne');
}

beforeEach(() => {
  const consoleError = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => vi.restoreAllMocks());

describe('ErrorBoundary', () => {
  it('affiche ses enfants', () => {
    render(
      <ErrorBoundary>
        <p>contenu</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('contenu')).toBeInTheDocument();
  });
  it('remplace un écran en panne par un message et un bouton « Recharger »', async () => {
    const onError = vi.fn();
    const onReload = vi.fn();
    render(
      <ErrorBoundary onError={onError} onReload={onReload}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Cet écran a rencontré un problème.');
    expect(screen.getByRole('alert')).not.toHaveTextContent('panne');
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'panne' }),
      expect.anything(),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Recharger' }));
    expect(onReload).toHaveBeenCalled();
  });
  it('accepte un affichage de repli personnalisé', () => {
    render(
      <ErrorBoundary fallback={<p>repli</p>}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText('repli')).toBeInTheDocument();
  });
  it('reste en panne tant que resetKey ne change pas, puis repart à zéro', () => {
    function Screen({ fail }: { fail: boolean }) {
      if (fail) throw new Error('panne');
      return <p>écran ok</p>;
    }
    const onError = vi.fn();
    const { rerender } = render(
      <ErrorBoundary resetKey="a" onError={onError}>
        <Screen fail />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    rerender(
      <ErrorBoundary resetKey="a" onError={onError}>
        <Screen fail={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    rerender(
      <ErrorBoundary resetKey="b" onError={onError}>
        <Screen fail={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText('écran ok')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onError).toHaveBeenCalledTimes(1);
  });
  it('retombe en panne si l’écran échoue de nouveau après une réinitialisation', () => {
    function Screen({ fail }: { fail: boolean }) {
      if (fail) throw new Error('panne');
      return <p>écran ok</p>;
    }
    const onError = vi.fn();
    const { rerender } = render(
      <ErrorBoundary resetKey="a" onError={onError}>
        <Screen fail />
      </ErrorBoundary>,
    );
    rerender(
      <ErrorBoundary resetKey="b" onError={onError}>
        <Screen fail={false} />
      </ErrorBoundary>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(
      <ErrorBoundary resetKey="c" onError={onError}>
        <Screen fail />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Cet écran a rencontré un problème.');
    expect(onError).toHaveBeenCalledTimes(2);
  });
});

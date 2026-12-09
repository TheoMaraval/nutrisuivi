import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useDismissToast, useToast } from './Toast';

function Trigger({ onUndo }: { onUndo?: () => void }) {
  const toast = useToast();
  return (
    <>
      <button
        onClick={() =>
          toast({
            message: 'Repas supprimé',
            action: onUndo ? { label: 'Annuler', onAction: onUndo } : undefined,
          })
        }
      >
        supprimer
      </button>
      <button
        onClick={() => toast({ message: 'La saisie n’a pas été enregistrée.', tone: 'error' })}
      >
        échec
      </button>
    </>
  );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Toast', () => {
  it('annonce le message puis le retire après 5 s', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('déclenche l’action et ferme le toast', () => {
    const onUndo = vi.fn();
    render(
      <ToastProvider>
        <Trigger onUndo={onUndo} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('un nouveau toast remplace le précédent et repart pour 5 s', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByText('échec'));
    expect(screen.getByRole('status')).toHaveTextContent('La saisie n’a pas été enregistrée.');
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole('status')).toHaveTextContent('La saisie n’a pas été enregistrée.');
  });
  it('exige un ToastProvider', () => {
    const consoleError = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(consoleError);
    expect(() => renderHook(() => useToast())).toThrow('ToastProvider');
    expect(() => renderHook(() => useDismissToast())).toThrow('ToastProvider');
  });
  it('efface le toast affiché et sa minuterie sur demande', () => {
    function Dismiss() {
      const dismiss = useDismissToast();
      return <button onClick={dismiss}>effacer</button>;
    }
    const onUndo = vi.fn();
    render(
      <ToastProvider>
        <Trigger onUndo={onUndo} />
        <Dismiss />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
    fireEvent.click(screen.getByText('effacer'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(vi.getTimerCount()).toBe(0);
    expect(onUndo).not.toHaveBeenCalled();
  });
  it('met la minuterie en pause pendant le focus et la relance à la sortie', () => {
    render(
      <ToastProvider>
        <Trigger onUndo={() => {}} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    const action = screen.getByRole('button', { name: 'Annuler' });
    act(() => action.focus());
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
    act(() => action.blur());
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('met la minuterie en pause pendant le survol', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    const message = screen.getByText('Repas supprimé');
    fireEvent.pointerEnter(message);
    act(() => vi.advanceTimersByTime(20000));
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
    fireEvent.pointerLeave(message);
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});

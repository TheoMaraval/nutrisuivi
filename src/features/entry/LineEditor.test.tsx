import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { foodLine, quickLine, type DraftLine } from '../../domain/draft';
import type { ExtraNutrient } from '../../domain/nutrients';
import { OATS } from '../../test/fixtures';
import { LineEditor, LineSummary } from './LineEditor';

function Harness({
  initial,
  extras = [],
  onRemove = vi.fn(),
  onDone = vi.fn(),
  onInvalidChange,
}: {
  initial: DraftLine;
  extras?: ExtraNutrient[];
  onRemove?: () => void;
  onDone?: () => void;
  onInvalidChange?: (invalid: boolean) => void;
}) {
  const [line, setLine] = useState(initial);
  return (
    <LineEditor
      line={line}
      extras={extras}
      onChange={setLine}
      onRemove={onRemove}
      onDone={onDone}
      onInvalidChange={onInvalidChange}
    />
  );
}

const field = (name: string) => screen.getByRole('textbox', { name });

async function setQuantity(grams: string) {
  await userEvent.clear(field('Quantité (g)'));
  await userEvent.type(field('Quantité (g)'), grams);
}

describe('LineEditor', () => {
  it('recalcule les valeurs d’un aliment selon la quantité (critère 13.2)', async () => {
    render(<Harness initial={foodLine('l1', OATS)} />);
    expect(screen.getByText('Flocons d’avoine')).toBeInTheDocument();
    expect(field('Quantité (g)')).toHaveValue('40');
    await setQuantity('60');
    expect(field('Énergie (kcal)')).toHaveValue('220');
    expect(field('Protéines (g)')).toHaveValue('8,1');
    expect(field('Lipides (g)')).toHaveValue('4,2');
    expect(field('Glucides (g)')).toHaveValue('35,4');
  });
  it('garde une valeur corrigée à la main et permet de la rétablir', async () => {
    render(<Harness initial={foodLine('l1', OATS, 60)} />);
    await userEvent.clear(field('Protéines (g)'));
    await userEvent.type(field('Protéines (g)'), '10');
    const reset = screen.getByRole('button', {
      name: 'Protéines : valeur corrigée, rétablir le calcul automatique',
    });
    expect(reset).toHaveTextContent('corrigé');
    await userEvent.click(screen.getByRole('button', { name: 'Plus 10\u00a0g' }));
    expect(field('Protéines (g)')).toHaveValue('10');
    expect(field('Énergie (kcal)')).toHaveValue('257'); // 70 g : 256,9 kcal
    await userEvent.click(screen.getByRole('button', { name: 'Moins 10\u00a0g' }));
    await userEvent.click(reset);
    expect(field('Protéines (g)')).toHaveValue('8,1');
    expect(screen.queryByRole('button', { name: /rétablir le calcul automatique/ })).toBeNull();
  });
  it('propose les nutriments supplémentaires activés pour un aliment', async () => {
    render(<Harness initial={foodLine('l1', OATS, 60)} extras={['fiber']} />);
    expect(field('Fibres (g)')).toHaveValue('');
    await userEvent.type(field('Fibres (g)'), '6');
    expect(
      screen.getByRole('button', {
        name: 'Fibres : valeur corrigée, rétablir le calcul automatique',
      }),
    ).toBeInTheDocument();
  });
  it('édite une saisie rapide sans quantité ni correction', async () => {
    render(
      <Harness
        initial={quickLine('q1', 'Restaurant', { kcal: 850, protein: 40, fat: 35, carbs: 90 })}
        extras={['fiber']}
      />,
    );
    expect(screen.queryByRole('textbox', { name: 'Quantité (g)' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Fibres (g)' })).toBeNull();
    await userEvent.clear(field('Énergie (kcal)'));
    await userEvent.type(field('Énergie (kcal)'), '900');
    expect(screen.queryByRole('button', { name: /rétablir le calcul automatique/ })).toBeNull();
    await userEvent.clear(field('Nom'));
    expect(screen.getByText('Donne un nom à cette saisie.')).toBeInTheDocument();
  });
  it('prend le focus à l’ouverture, sans ouvrir le clavier', () => {
    render(<Harness initial={foodLine('l1', OATS)} />);
    expect(screen.getByRole('group', { name: 'Modifier : Flocons d’avoine' })).toHaveFocus();
  });
  it('fige les valeurs d’un aliment introuvable', () => {
    const lost: DraftLine = {
      ...foodLine('l1', OATS, 60),
      per100g: null,
      overridden: ['protein'],
    };
    render(<Harness initial={lost} />);
    expect(screen.getByText('60 g · Aliment introuvable : valeurs figées.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Plus 10\u00a0g' })).toBeNull();
    expect(screen.queryByRole('button', { name: /rétablir le calcul automatique/ })).toBeNull();
    expect(field('Énergie (kcal)')).toHaveValue('220');
  });
  it('nomme « Sans nom » une saisie sans nom', () => {
    render(<Harness initial={quickLine('q1', '', { kcal: 1, protein: 0, fat: 0, carbs: 0 })} />);
    expect(screen.getByRole('group', { name: 'Modifier : Sans nom' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retirer Sans nom' })).toBeInTheDocument();
  });
  it('retire la ligne ou referme l’éditeur', async () => {
    const onRemove = vi.fn();
    const onDone = vi.fn();
    render(<Harness initial={foodLine('l1', OATS)} onRemove={onRemove} onDone={onDone} />);
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Flocons d’avoine' }));
    await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
    expect(onRemove).toHaveBeenCalled();
    expect(onDone).toHaveBeenCalled();
  });
});

describe('LineEditor : valeurs en erreur', () => {
  it('signale une ligne invalide tant qu’un de ses champs est en erreur', async () => {
    const onInvalidChange = vi.fn();
    render(<Harness initial={foodLine('l1', OATS, 60)} onInvalidChange={onInvalidChange} />);
    await userEvent.clear(field('Protéines (g)'));
    expect(screen.getByText('Saisis une valeur.')).toBeInTheDocument();
    expect(onInvalidChange.mock.calls).toEqual([[true]]);
    await userEvent.type(field('Lipides (g)'), '5'); // « 4,25 »
    expect(screen.getByText('Une décimale maximum.')).toBeInTheDocument();
    expect(onInvalidChange.mock.calls).toEqual([[true]]);
    await userEvent.type(field('Protéines (g)'), '9');
    expect(onInvalidChange.mock.calls).toEqual([[true]]);
    await userEvent.type(field('Lipides (g)'), '{Backspace}');
    expect(onInvalidChange.mock.calls).toEqual([[true], [false]]);
  });
  it('signale une quantité invalide', async () => {
    const onInvalidChange = vi.fn();
    render(<Harness initial={foodLine('l1', OATS, 60)} onInvalidChange={onInvalidChange} />);
    await userEvent.type(field('Quantité (g)'), ',55'); // « 60,55 »
    expect(screen.getByText('Une décimale maximum.')).toBeInTheDocument();
    expect(onInvalidChange).toHaveBeenLastCalledWith(true);
    await userEvent.type(field('Quantité (g)'), '{Backspace}');
    expect(onInvalidChange).toHaveBeenLastCalledWith(false);
  });
  it('redevient valide quand un recalcul remplace la valeur en erreur', async () => {
    const onInvalidChange = vi.fn();
    render(<Harness initial={foodLine('l1', OATS, 60)} onInvalidChange={onInvalidChange} />);
    await userEvent.clear(field('Protéines (g)'));
    expect(onInvalidChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(screen.getByRole('button', { name: 'Plus 10\u00a0g' }));
    expect(field('Protéines (g)')).toHaveValue('9,5');
    expect(onInvalidChange.mock.calls).toEqual([[true], [false]]);
  });
  it('redevient valide quand l’éditeur se referme sur une valeur en erreur', async () => {
    const onInvalidChange = vi.fn();
    const { unmount } = render(
      <Harness initial={foodLine('l1', OATS, 60)} onInvalidChange={onInvalidChange} />,
    );
    await userEvent.type(field('Quantité (g)'), ',55');
    expect(onInvalidChange).toHaveBeenLastCalledWith(true);
    unmount();
    expect(onInvalidChange).toHaveBeenLastCalledWith(false);
  });
});

describe('LineSummary', () => {
  it('résume la ligne et permet de l’ouvrir ou de la retirer', async () => {
    const onEdit = vi.fn();
    const onRemove = vi.fn();
    render(<LineSummary line={foodLine('l1', OATS, 60)} onEdit={onEdit} onRemove={onRemove} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 60\u00a0g, 220\u00a0kcal' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Flocons d’avoine' }));
    expect(onEdit).toHaveBeenCalled();
    expect(onRemove).toHaveBeenCalled();
  });
  it('signale une saisie rapide et une valeur corrigée', () => {
    const line = quickLine('q1', 'Restaurant', { kcal: 850, protein: 40, fat: 35, carbs: 90 });
    const { unmount } = render(<LineSummary line={line} onEdit={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText('Saisie rapide')).toBeInTheDocument();
    unmount();
    const corrected = { ...foodLine('l1', OATS, 60), overridden: ['protein' as const] };
    render(<LineSummary line={corrected} onEdit={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText('60 g · corrigé')).toBeInTheDocument();
  });
});

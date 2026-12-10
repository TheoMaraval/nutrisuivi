import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EGG, FOODS, OATS } from '../../test/fixtures';
import { FoodPicker } from './FoodPicker';

function setup() {
  const onPick = vi.fn();
  render(<FoodPicker foods={FOODS} onPick={onPick} />);
  return { onPick, search: screen.getByRole('searchbox', { name: 'Rechercher un aliment' }) };
}

describe('FoodPicker', () => {
  it('n’affiche rien avant la recherche', () => {
    setup();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
  it('trouve sans accents ni ligatures et ajoute l’aliment choisi', async () => {
    const { onPick, search } = setup();
    await userEvent.type(search, 'oeuf');
    expect(screen.getByRole('button', { name: /^Ajouter Œuf entier/ })).toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.type(search, 'flocons');
    await userEvent.click(screen.getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    expect(onPick).toHaveBeenCalledWith(OATS);
    expect(search).toHaveValue('');
    expect(onPick).not.toHaveBeenCalledWith(EGG);
  });
  it('décrit chaque résultat (catégorie, kcal pour 100 g)', async () => {
    const { search } = setup();
    await userEvent.type(search, 'flocons');
    expect(
      screen.getByRole('button', {
        name: 'Ajouter Flocons d’avoine, Féculents et céréales, 367\u00a0kcal pour 100\u00a0g',
      }),
    ).toBeInTheDocument();
  });
  it('ignore les aliments archivés et le dit quand rien ne correspond', async () => {
    const { search } = setup();
    await userEvent.type(search, 'pain de mie');
    expect(screen.getByText('Aucun aliment ne correspond à « pain de mie ».')).toBeInTheDocument();
  });
  it('annonce le nombre de résultats', async () => {
    const { search } = setup();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await userEvent.type(search, 'flocons');
    expect(screen.getByRole('status')).toHaveTextContent(/^1 aliment$/);
    await userEvent.clear(search);
    await userEvent.type(search, 'e');
    expect(screen.getByRole('status')).toHaveTextContent(/^\d+ aliments$/);
    await userEvent.type(search, 'xyz');
    expect(screen.getByRole('status')).toHaveTextContent('Aucun aliment ne correspond à « exyz ».');
  });
});

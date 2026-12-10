import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FOODS, meal, OATS_60G, TODAY } from '../../test/fixtures';
import { EntrySheet } from './EntrySheet';

const mocks = vi.hoisted(() => ({
  foods: {} as { data?: unknown[]; isError?: boolean; error?: unknown; refetch?: () => void },
  profile: {} as { data?: { extraNutrients: string[] } },
}));
vi.mock('../../data/queries', () => ({
  useFoods: () => mocks.foods,
  useProfile: () => mocks.profile,
  useFavorites: () => ({ data: { favorites: [], unreadable: [] } }),
}));

const handlers = () => ({ onClose: vi.fn(), onSubmit: vi.fn(), onDelete: vi.fn() });

beforeEach(() => {
  mocks.foods = { data: FOODS, isError: false, refetch: vi.fn() };
  mocks.profile = { data: { extraNutrients: [] } };
});

describe('EntrySheet', () => {
  it('annonce le chargement des aliments dans le panneau', () => {
    mocks.foods = { data: undefined, isError: false };
    render(<EntrySheet request={{ mode: 'add', date: TODAY }} {...handlers()} />);
    expect(screen.getByRole('dialog', { name: 'Ajouter' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des aliments');
  });
  it('propose de réessayer si les aliments ne se chargent pas', async () => {
    const refetch = vi.fn();
    mocks.foods = { data: undefined, isError: true, error: new Error('x'), refetch };
    render(
      <EntrySheet
        request={{ mode: 'edit', meal: meal('m1', 'lunch', [OATS_60G]) }}
        {...handlers()}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'Modifier le repas' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes aliments.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalled();
  });
  it('affiche le formulaire avec les nutriments supplémentaires du profil', async () => {
    mocks.profile = { data: { extraNutrients: ['fiber'] } };
    render(<EntrySheet request={{ mode: 'add', date: TODAY }} {...handlers()} />);
    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Rechercher un aliment' }),
      'flocons',
    );
    await userEvent.click(screen.getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    expect(screen.getByRole('textbox', { name: 'Fibres (g)' })).toBeInTheDocument();
  });
});

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userMessage } from '../../data/errors';
import { OATS, OLD_BREAD } from '../../test/fixtures';
import { ToastProvider } from '../../ui/Toast';
import { FoodSheet } from './FoodSheet';

const mocks = vi.hoisted(() => ({
  save: { mutateAsync: vi.fn() },
  archive: { mutateAsync: vi.fn() },
  remove: { mutateAsync: vi.fn() },
}));
vi.mock('../../data/queries', () => ({
  useSaveFood: () => mocks.save,
  useSetFoodArchived: () => mocks.archive,
  useDeleteFood: () => mocks.remove,
}));

function renderSheet(props: Partial<Parameters<typeof FoodSheet>[0]> = {}) {
  const onClose = vi.fn();
  render(
    <ToastProvider>
      <FoodSheet open food={null} onClose={onClose} {...props} />
    </ToastProvider>,
  );
  return { onClose };
}

beforeEach(() => {
  mocks.save.mutateAsync = vi.fn().mockResolvedValue(undefined);
  mocks.archive.mutateAsync = vi.fn().mockResolvedValue(undefined);
  mocks.remove.mutateAsync = vi.fn().mockResolvedValue('deleted');
});

describe('FoodSheet', () => {
  it('crée un aliment', async () => {
    const { onClose } = renderSheet({ defaultCategory: 'legumes' });
    expect(screen.getByRole('dialog', { name: 'Nouvel aliment' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nom')).toHaveValue('');
    expect(screen.getByLabelText('Catégorie')).toHaveValue('legumes');
    await userEvent.type(screen.getByLabelText('Nom'), 'Carotte');
    await userEvent.type(screen.getByLabelText('Énergie (kcal)'), '41');
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '0.9');
    await userEvent.type(screen.getByLabelText('Lipides (g)'), '0.2');
    await userEvent.type(screen.getByLabelText('Glucides (g)'), '10');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.save.mutateAsync).toHaveBeenCalledWith({
      id: undefined,
      input: {
        name: 'Carotte',
        category: 'legumes',
        per100g: expect.objectContaining({ kcal: 41, protein: 0.9, fat: 0.2, carbs: 10 }),
        defaultPortionG: null,
      },
    });
    expect(await screen.findByText('Aliment enregistré.')).toBeInTheDocument();
  });
  it('refuse un aliment sans nom', async () => {
    const { onClose } = renderSheet();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Donne un nom à cet aliment.')).toBeInTheDocument();
    expect(mocks.save.mutateAsync).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
  it('modifie un aliment prérempli', async () => {
    const food = { ...OATS, per100g: { ...OATS.per100g, fiber: 10, salt: 0.5 } };
    const { onClose } = renderSheet({ food });
    expect(screen.getByRole('dialog', { name: 'Modifier l’aliment' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nom')).toHaveValue(OATS.name);
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('367');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.save.mutateAsync).toHaveBeenCalledWith({
      id: 'f-oats',
      input: expect.objectContaining({
        name: OATS.name,
        defaultPortionG: 40,
        per100g: expect.objectContaining({ fiber: 10, salt: 0.5, sugars: null }),
      }),
    });
  });
  it('affiche l’échec d’enregistrement sans fermer', async () => {
    mocks.save.mutateAsync = vi.fn().mockRejectedValue(new Error('boom'));
    const { onClose } = renderSheet({ food: OATS });
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(userMessage(new Error('boom')));
    expect(onClose).not.toHaveBeenCalled();
  });
  it('ne se ferme pas pendant l’enregistrement', async () => {
    mocks.save.mutateAsync = vi.fn(() => new Promise<void>(() => {}));
    const { onClose } = renderSheet({ food: OATS });
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
  });
  it('archive un aliment actif', async () => {
    const { onClose } = renderSheet({ food: OATS });
    await userEvent.click(screen.getByRole('button', { name: 'Archiver' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.archive.mutateAsync).toHaveBeenCalledWith({ id: 'f-oats', archived: true });
    expect(
      await screen.findByText(
        '« Flocons d’avoine » archivé. Coche « Afficher les aliments archivés » pour le retrouver.',
      ),
    ).toBeInTheDocument();
  });
  it('désarchive un aliment archivé', async () => {
    const { onClose } = renderSheet({ food: OLD_BREAD });
    await userEvent.click(screen.getByRole('button', { name: 'Désarchiver' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.archive.mutateAsync).toHaveBeenCalledWith({ id: 'f-old', archived: false });
  });
  it('supprime un aliment après confirmation', async () => {
    const { onClose } = renderSheet({ food: OATS });
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    const dialog = screen.getByRole('dialog', { name: 'Supprimer cet aliment ?' });
    expect(dialog).toBeInTheDocument();
    const confirm = screen.getAllByRole('button', { name: 'Supprimer' });
    await userEvent.click(confirm[confirm.length - 1]);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.remove.mutateAsync).toHaveBeenCalledWith('f-oats');
    expect(await screen.findByText('« Flocons d’avoine » supprimé.')).toBeInTheDocument();
    expect(
      screen.queryByRole('dialog', { name: 'Supprimer cet aliment ?' }),
    ).not.toBeInTheDocument();
  });
  it('annonce l’archivage quand l’aliment est utilisé', async () => {
    mocks.remove.mutateAsync = vi.fn().mockResolvedValue('archived');
    const { onClose } = renderSheet({ food: OATS });
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    const confirm = screen.getAllByRole('button', { name: 'Supprimer' });
    await userEvent.click(confirm[confirm.length - 1]);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(
      await screen.findByText(
        '« Flocons d’avoine » est utilisé dans tes repas ou tes favoris : il a été archivé. Coche « Afficher les aliments archivés » pour le retrouver.',
      ),
    ).toBeInTheDocument();
  });
  it('annonce que l’aliment déjà archivé le reste', async () => {
    mocks.remove.mutateAsync = vi.fn().mockResolvedValue('archived');
    const { onClose } = renderSheet({ food: OLD_BREAD });
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    const confirm = screen.getAllByRole('button', { name: 'Supprimer' });
    await userEvent.click(confirm[confirm.length - 1]);
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(
      await screen.findByText(
        `« ${OLD_BREAD.name} » reste archivé : il est encore utilisé dans tes repas ou tes favoris.`,
      ),
    ).toBeInTheDocument();
  });
  it('en création, ni Archiver ni Supprimer', () => {
    renderSheet();
    expect(screen.queryByRole('button', { name: 'Archiver' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Supprimer' })).not.toBeInTheDocument();
  });
});

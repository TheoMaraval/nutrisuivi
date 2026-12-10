import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { OnboardingPage } from './OnboardingPage';

const saveGoal = vi.hoisted(() => ({ mutateAsync: vi.fn() }));
vi.mock('../../data/queries', () => ({ useSaveGoal: () => saveGoal }));
const logError = vi.hoisted(() => vi.fn());
vi.mock('../../ui/logError', () => ({ logError }));

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/bienvenue']}>
      <Routes>
        <Route path="/bienvenue" element={<OnboardingPage />} />
        <Route path="/" element={<p>accueil</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 8, 9, 30));
  saveGoal.mutateAsync.mockReset().mockResolvedValue(undefined);
  logError.mockReset();
});
afterEach(() => vi.useRealTimers());

describe('OnboardingPage', () => {
  it('propose les objectifs par défaut et les enregistre à la date du jour', async () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Tes objectifs' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'C’est parti' }));
    expect(saveGoal.mutateAsync).toHaveBeenCalledWith({
      effectiveFrom: '2026-12-08',
      values: {
        kcal: 1650,
        protein: 100,
        fat: 55,
        carbs: 180,
        fiber: null,
        sugars: null,
        salt: null,
        sat_fat: null,
      },
    });
    expect(await screen.findByText('accueil')).toBeInTheDocument();
  });
  it('reste sur la page et explique l’échec', async () => {
    saveGoal.mutateAsync.mockRejectedValueOnce(
      new DataError('Une erreur est survenue. Réessaie dans un instant.'),
    );
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'C’est parti' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Réessaie');
    expect(screen.queryByText('accueil')).not.toBeInTheDocument();
  });
  it('journalise une erreur inattendue', async () => {
    const boom = new Error('boom');
    saveGoal.mutateAsync.mockRejectedValueOnce(boom);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'C’est parti' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(logError).toHaveBeenCalledWith(boom, 'Premier objectif');
  });
  it('ne journalise pas une DataError', async () => {
    saveGoal.mutateAsync.mockRejectedValueOnce(new DataError('Réessaie dans un instant.'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'C’est parti' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(logError).not.toHaveBeenCalled();
  });
});

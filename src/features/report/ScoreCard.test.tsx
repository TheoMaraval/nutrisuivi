import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PeriodStats } from '../../domain/stats';
import { ScoreCard } from './ScoreCard';

const STATS: PeriodStats = {
  loggedDays: 6,
  onTargetDays: 4,
  rate: 4 / 6,
  averages: null,
  averageGoal: null,
  realSplit: null,
  targetSplit: null,
  bestStreak: 2,
};

const card = () => screen.getByRole('region', { name: 'Jours dans l’objectif' });

describe('ScoreCard', () => {
  it('affiche le score, le taux et les séries', () => {
    render(<ScoreCard stats={STATS} streak={{ status: 'ready', days: 3 }} />);
    expect(card()).toHaveTextContent('4 sur 6 jours saisis');
    expect(card()).toHaveTextContent('67 % des jours terminés saisis');
    expect(card()).toHaveTextContent('Série en cours : 3 j');
    expect(card()).toHaveTextContent('Meilleure série : 2 j');
  });
  it('dit « 90 j et plus » quand la série remplit toute la fenêtre chargée', () => {
    render(<ScoreCard stats={STATS} streak={{ status: 'ready', days: 90 }} />);
    expect(card()).toHaveTextContent('Série en cours : 90 j et plus');
  });
  it('invite à saisir quand aucun jour terminé n’est saisi', () => {
    render(
      <ScoreCard
        stats={{ ...STATS, loggedDays: 0, onTargetDays: 0, rate: null, bestStreak: 0 }}
        streak={{ status: 'ready', days: 0 }}
      />,
    );
    expect(card()).toHaveTextContent('Aucune journée terminée n’est saisie sur cette période.');
    expect(card()).not.toHaveTextContent('jours saisis');
  });
  it('annonce une série indisponible et propose de la relire', async () => {
    const onRetry = vi.fn();
    render(<ScoreCard stats={STATS} streak={{ status: 'error', onRetry }} />);
    expect(screen.getByText('Série en cours : indisponible')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer la série' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
  it('annonce la série dans une zone de statut qui n’inclut pas le bouton', () => {
    render(<ScoreCard stats={STATS} streak={{ status: 'error', onRetry: vi.fn() }} />);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('Série en cours : indisponible');
    expect(status).not.toContainElement(screen.getByRole('button', { name: 'Réessayer la série' }));
  });
  it('indique le chargement de la série', () => {
    render(<ScoreCard stats={STATS} streak={{ status: 'loading' }} />);
    expect(screen.getByText('Série en cours : chargement…')).toBeInTheDocument();
  });
});

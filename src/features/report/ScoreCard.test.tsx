import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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
    render(<ScoreCard stats={STATS} streak={3} />);
    expect(card()).toHaveTextContent('4 sur 6 jours saisis');
    expect(card()).toHaveTextContent('67 % des jours terminés saisis');
    expect(card()).toHaveTextContent('Série en cours : 3 j');
    expect(card()).toHaveTextContent('Meilleure série : 2 j');
  });
  it('dit « 90 j et plus » quand la série remplit toute la fenêtre chargée', () => {
    render(<ScoreCard stats={STATS} streak={90} />);
    expect(card()).toHaveTextContent('Série en cours : 90 j et plus');
  });
  it('invite à saisir quand aucun jour terminé n’est saisi', () => {
    render(
      <ScoreCard
        stats={{ ...STATS, loggedDays: 0, onTargetDays: 0, rate: null, bestStreak: 0 }}
        streak={0}
      />,
    );
    expect(card()).toHaveTextContent('Aucune journée terminée n’est saisie sur cette période.');
    expect(card()).not.toHaveTextContent('jours saisis');
  });
});

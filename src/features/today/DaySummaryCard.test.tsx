import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GOAL_VALUES } from '../../test/fixtures';
import { DaySummaryCard } from './DaySummaryCard';

const TOTALS = { kcal: 838, protein: 60.1, fat: 18.2, carbs: 95.4 };

describe('DaySummaryCard', () => {
  it('affiche les anneaux, les kcal restantes et le statut en cours', () => {
    render(<DaySummaryCard totals={TOTALS} goal={GOAL_VALUES} status="off_target" inProgress />);
    expect(
      screen.getByRole('img', {
        name: /^Énergie : 838 sur 1\s650\u00a0kcal, Protéines : 60,1 sur 100\u00a0g/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Restant')).toBeInTheDocument();
    expect(screen.getByText('812')).toBeInTheDocument();
    expect(screen.getByText(/^sur 1\s650 kcal$/)).toBeInTheDocument();
    expect(screen.getByText('En cours · Écart')).toBeInTheDocument();
  });
  it('annonce un dépassement', () => {
    render(
      <DaySummaryCard
        totals={{ ...TOTALS, kcal: 1800 }}
        goal={GOAL_VALUES}
        status="close"
        inProgress={false}
      />,
    );
    expect(screen.getByText('Dépassement')).toBeInTheDocument();
    expect(screen.getByText('+150')).toBeInTheDocument();
    expect(screen.getByText('Proche')).toBeInTheDocument();
  });
  it('compare le restant à la précision affichée : jamais « Dépassement 0 »', () => {
    render(
      <DaySummaryCard
        totals={{ ...TOTALS, kcal: 1650.4 }}
        goal={GOAL_VALUES}
        status="on_target"
        inProgress={false}
      />,
    );
    expect(screen.queryByText('Dépassement')).toBeNull();
    expect(screen.queryByText('+0')).toBeNull();
    expect(screen.getByText('Restant')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });
  it('affiche un dépassement dès que l’écart arrondi est d’au moins 1 kcal', () => {
    render(
      <DaySummaryCard
        totals={{ ...TOTALS, kcal: 1650.6 }}
        goal={GOAL_VALUES}
        status="on_target"
        inProgress={false}
      />,
    );
    expect(screen.getByText('Dépassement')).toBeInTheDocument();
    expect(screen.getByText('+1')).toBeInTheDocument();
  });
  it('dit « Rien saisi » sans « En cours » pour un jour vide', () => {
    render(
      <DaySummaryCard
        totals={{ kcal: 0, protein: 0, fat: 0, carbs: 0 }}
        goal={GOAL_VALUES}
        status="empty"
        inProgress
      />,
    );
    expect(screen.getByText('Rien saisi')).toBeInTheDocument();
  });
  it('sans objectif ce jour-là, affiche seulement le consommé', () => {
    render(<DaySummaryCard totals={TOTALS} goal={null} status="empty" inProgress={false} />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Consommé').nextElementSibling?.textContent).toBe('838\u00a0kcal');
    expect(screen.getByText('Aucun objectif ce jour-là.')).toBeInTheDocument();
  });
});

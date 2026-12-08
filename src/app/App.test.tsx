import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App (aperçu)', () => {
  it('affiche l’écran Aujourd’hui avec les anneaux calculés par le domaine', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    // 60 g de flocons (220 kcal) + déjeuner (618 kcal) = 838 kcal
    expect(
      screen.getByRole('img', { name: /^Énergie : 838 sur 1[\s\u2022f]650 kcal/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('812')).toBeInTheDocument(); // kcal restantes
    expect(screen.getByText(/En cours/)).toBeInTheDocument();
  });
  it('affiche une tuile par macro', () => {
    render(<App />);
    for (const label of ['Protéines', 'Lipides', 'Glucides']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});

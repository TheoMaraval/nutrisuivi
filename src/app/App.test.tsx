import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('affiche le titre de l’application', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'NutriSuivi' })).toBeInTheDocument();
  });
});

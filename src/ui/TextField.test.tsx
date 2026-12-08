import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextField } from './TextField';

describe('TextField', () => {
  it('associe le libellé au champ', () => {
    render(<TextField label="Email" type="email" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
  });
  it('décrit le champ par son aide', () => {
    render(<TextField label="Mot de passe" hint="8 caractères minimum" />);
    expect(screen.getByLabelText('Mot de passe')).toHaveAccessibleDescription(
      '8 caractères minimum',
    );
  });
  it('signale l’erreur, qui remplace l’aide', () => {
    render(<TextField label="Email" hint="aide" error="Adresse email invalide." />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Adresse email invalide.');
    expect(screen.queryByText('aide')).not.toBeInTheDocument();
  });
});

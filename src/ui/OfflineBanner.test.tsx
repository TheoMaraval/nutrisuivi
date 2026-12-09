import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OFFLINE_MESSAGE, OfflineBanner } from './OfflineBanner';

describe('OfflineBanner', () => {
  it('dit en texte que la saisie est indisponible ; l’icône est décorative', () => {
    const { container } = render(<OfflineBanner />);
    expect(OFFLINE_MESSAGE).toBe('Hors ligne : consultation seule, saisie indisponible');
    expect(screen.getByText(OFFLINE_MESSAGE)).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden');
  });
});

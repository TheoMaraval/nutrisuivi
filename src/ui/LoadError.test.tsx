import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoadError } from './LoadError';

describe('LoadError', () => {
  it('explique l’erreur et propose de réessayer', async () => {
    const onRetry = vi.fn();
    render(
      <LoadError
        title="Impossible de charger ton bilan."
        message="Vérifie ton réseau."
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible de charger ton bilan.Vérifie ton réseau.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

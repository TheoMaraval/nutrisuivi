import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { Link, MemoryRouter, Route, Routes, useParams } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScreenBoundary } from './ScreenBoundary';

function Boom(): never {
  throw new Error('panne');
}

/** Garde un état local : il disparaît si l'écran est remonté. */
function Counter() {
  const { id } = useParams();
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((c) => c + 1)}>
      jour {id}, compteur {count}
    </button>
  );
}

const consoleError = vi.fn();

beforeEach(() => {
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => vi.restoreAllMocks());

describe('ScreenBoundary', () => {
  it('isole un écran en panne, le journalise, et repart à zéro sur un autre écran', async () => {
    render(
      <MemoryRouter initialEntries={['/panne']}>
        <Link to="/ok">autre écran</Link>
        <Routes>
          <Route element={<ScreenBoundary />}>
            <Route path="/panne" element={<Boom />} />
            <Route path="/ok" element={<p>écran ok</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Cet écran a rencontré un problème.');
    expect(consoleError).toHaveBeenCalledWith('[NutriSuivi] Écran /panne', expect.any(Error));
    await userEvent.click(screen.getByText('autre écran'));
    expect(screen.getByText('écran ok')).toBeInTheDocument();
  });
  it('ne remonte pas un écran sain quand l’adresse change (état et focus conservés)', async () => {
    render(
      <MemoryRouter initialEntries={['/jour/1']}>
        <Link to="/jour/2">jour suivant</Link>
        <Routes>
          <Route element={<ScreenBoundary />}>
            <Route path="/jour/:id" element={<Counter />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'jour 1, compteur 0' }));
    await userEvent.click(screen.getByText('jour suivant'));
    expect(screen.getByRole('button', { name: 'jour 2, compteur 1' })).toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
  });
});

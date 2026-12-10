import { act, render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollToTop } from './ScrollToTop';

function setup(initial: string) {
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const router = createMemoryRouter([{ path: '*', element: <ScrollToTop /> }], {
    initialEntries: [initial],
  });
  render(<RouterProvider router={router} />);
  return { router, scrollTo };
}

describe('ScrollToTop', () => {
  afterEach(() => vi.restoreAllMocks());

  it('remonte en haut quand on change d’écran', async () => {
    const { router, scrollTo } = setup('/reglages/aliments');
    scrollTo.mockClear();
    await act(() => router.navigate('/historique'));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('ne bouge pas si seul l’état de navigation change', async () => {
    const { router, scrollTo } = setup('/reglages');
    scrollTo.mockClear();
    await act(() => router.navigate('/reglages', { state: { x: 1 } }));
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

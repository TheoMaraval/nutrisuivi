import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TabBar, viewedDay } from './TabBar';

const entry = vi.hoisted(() => ({ openAdd: vi.fn() }));
vi.mock('../features/entry/EntryProvider', () => ({ useEntry: () => entry }));

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <TabBar />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  entry.openAdd.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('TabBar', () => {
  it('mène aux quatre onglets et marque l’onglet actif', () => {
    renderAt('/jour/2026-12-08');
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jour' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Historique' })).toHaveAttribute('href', '/historique');
    expect(screen.getByRole('link', { name: 'Bilan' })).toHaveAttribute('href', '/bilan');
    expect(screen.getByRole('link', { name: 'Réglages' })).not.toHaveAttribute('aria-current');
  });
  it('le « + » ajoute au jour affiché', async () => {
    renderAt('/jour/2026-12-08');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    expect(entry.openAdd).toHaveBeenCalledWith('2026-12-08');
  });
  it('le « + » ajoute à aujourd’hui ailleurs', async () => {
    renderAt('/reglages');
    expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    expect(entry.openAdd).toHaveBeenCalledWith('2026-12-09');
  });
});

describe('TabBar — sous-pages', () => {
  it('l’onglet Réglages reste actif dans une sous-page', () => {
    renderAt('/reglages/objectifs');
    expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('viewedDay', () => {
  it('ne retient qu’un jour passé valide', () => {
    expect(viewedDay('/', '2026-12-09')).toBe('2026-12-09');
    expect(viewedDay('/jour/2026-12-01', '2026-12-09')).toBe('2026-12-01');
    expect(viewedDay('/jour/2030-01-01', '2026-12-09')).toBe('2026-12-09');
    expect(viewedDay('/jour/abc', '2026-12-09')).toBe('2026-12-09');
  });
});

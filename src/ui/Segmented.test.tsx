import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { panelId, Segmented, tabId } from './Segmented';

const TABS = [
  { value: 'foods', label: 'Aliments' },
  { value: 'quick', label: 'Saisie rapide' },
  { value: 'favorites', label: 'Favoris' },
] as const;

function Harness() {
  const [tab, setTab] = useState<'foods' | 'quick' | 'favorites'>('foods');
  return (
    <>
      <Segmented label="Mode de saisie" idPrefix="t" options={TABS} value={tab} onChange={setTab} />
      <div role="tabpanel" id={panelId('t', tab)} aria-labelledby={tabId('t', tab)}>
        panneau {tab}
      </div>
    </>
  );
}

describe('Segmented', () => {
  it('se comporte comme des onglets liés à leur panneau', async () => {
    render(<Harness />);
    expect(screen.getByRole('tablist', { name: 'Mode de saisie' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Aliments' })).toHaveTextContent('panneau foods');
    await userEvent.click(screen.getByRole('tab', { name: 'Favoris' }));
    expect(screen.getByRole('tabpanel', { name: 'Favoris' })).toHaveTextContent(
      'panneau favorites',
    );
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveAttribute('aria-selected', 'true');
  });
  it('ignore les flèches combinées à Alt, Ctrl ou Méta', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('tab', { name: 'Aliments' }));
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await userEvent.keyboard('{Control>}{ArrowRight}{/Control}');
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveFocus();
  });
});

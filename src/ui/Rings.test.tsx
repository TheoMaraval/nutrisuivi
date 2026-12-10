import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatNumber } from './format';
import { ringProgress, Rings, type RingDatum } from './Rings';

const DATA: RingDatum[] = [
  {
    key: 'kcal',
    label: 'Énergie',
    unit: 'kcal',
    value: 1190,
    target: 1650,
    from: '#f00',
    to: '#a00',
  },
  {
    key: 'protein',
    label: 'Protéines',
    unit: 'g',
    value: 120.5,
    target: 100,
    from: '#0f0',
    to: '#0a0',
  },
  { key: 'fat', label: 'Lipides', unit: 'g', value: 0, target: 55.5, from: '#00f', to: '#00a' },
];

describe('ringProgress', () => {
  it('borne la progression entre 0 et 1', () => {
    expect(ringProgress(50, 100)).toBe(0.5);
    expect(ringProgress(150, 100)).toBe(1);
    expect(ringProgress(-5, 100)).toBe(0);
  });
  it('gère un objectif nul', () => {
    expect(ringProgress(0, 0)).toBe(0);
    expect(ringProgress(5, 0)).toBe(1);
  });
});

describe('Rings', () => {
  it('décrit chaque anneau avec les décimales des tuiles', () => {
    render(<Rings data={DATA} />);
    expect(
      screen.getByRole('img', {
        name: `Énergie : ${formatNumber(1190)} sur ${formatNumber(1650)}\u00a0kcal, Protéines : 120,5 sur 100\u00a0g, Lipides : 0 sur 55,5\u00a0g`,
      }),
    ).toBeInTheDocument();
  });
  it('remplit un anneau dépassé, partiellement les autres, et ne dessine rien à 0 %', () => {
    const { container } = render(<Rings data={DATA} />);
    const arcs = container.querySelectorAll('circle.ring-arc');
    expect(arcs).toHaveLength(2); // l'anneau des lipides (0 %) n'a pas d'arc : pas de point visible
    expect(Number(arcs[0].getAttribute('stroke-dashoffset'))).toBeGreaterThan(0);
    expect(Number(arcs[1].getAttribute('stroke-dashoffset'))).toBe(0);
    expect(container.querySelectorAll('circle')).toHaveLength(5); // 3 pistes + 2 arcs
  });
  it('peut être décoratif, sans rôle ni libellé', () => {
    const { container } = render(<Rings data={DATA} decorative className="shrink-0" />);
    expect(screen.queryByRole('img')).toBeNull();
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('shrink-0');
  });
  it('donne des identifiants de dégradé uniques à chaque instance', () => {
    const { container } = render(
      <>
        <Rings data={DATA} />
        <Rings data={DATA} />
      </>,
    );
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(ids).toHaveLength(6);
    expect(new Set(ids).size).toBe(6);
    for (const arc of container.querySelectorAll('circle.ring-arc')) {
      const ref = arc.getAttribute('stroke')?.match(/^url\(#(.+)\)$/)?.[1];
      expect(ids).toContain(ref);
    }
  });
});

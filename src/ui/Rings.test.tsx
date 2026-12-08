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
    from: '#FF8A5B',
    to: '#FF3D6E',
  },
  {
    key: 'protein',
    label: 'Protéines',
    unit: 'g',
    value: 120,
    target: 100,
    from: '#B79BFF',
    to: '#7C3AED',
  },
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
  it('expose une description textuelle de chaque anneau', () => {
    render(<Rings data={DATA} />);
    expect(
      screen.getByRole('img', {
        name: `Énergie : ${formatNumber(1190)} sur ${formatNumber(1650)} kcal, Protéines : 120 sur 100 g`,
      }),
    ).toBeInTheDocument();
  });
  it('remplit entièrement un anneau dépassé et partiellement les autres', () => {
    const { container } = render(<Rings data={DATA} />);
    const arcs = container.querySelectorAll('circle.ring-arc');
    expect(arcs).toHaveLength(2);
    expect(Number(arcs[1].getAttribute('stroke-dashoffset'))).toBe(0);
    expect(Number(arcs[0].getAttribute('stroke-dashoffset'))).toBeGreaterThan(0);
  });
});

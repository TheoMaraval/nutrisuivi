import { useId, type CSSProperties } from 'react';
import type { NutrientKey } from '../domain/nutrients';
import { formatNutrient } from './format';
import { NBSP } from './typography';

export interface RingDatum {
  key: NutrientKey;
  label: string;
  unit: string;
  value: number;
  target: number;
  /** Couleurs CSS (ex. `var(--ring-kcal-from)`). */
  from: string;
  to: string;
}

export function ringProgress(value: number, target: number): number {
  if (target <= 0) return value > 0 ? 1 : 0;
  return Math.min(Math.max(value / target, 0), 1);
}

interface RingsProps {
  data: readonly RingDatum[];
  size?: number;
  /** Masque les anneaux aux lecteurs d'écran quand le texte voisin donne déjà les valeurs. */
  decorative?: boolean;
  className?: string;
}

/** « Énergie : 838 sur 1 650 kcal, Protéines : 60,1 sur 100 g… », mêmes décimales que les tuiles. */
export function ringsLabel(data: readonly RingDatum[]): string {
  return data
    .map(
      (d) =>
        `${d.label} : ${formatNutrient(d.key, d.value)} sur ${formatNutrient(d.key, d.target)}${NBSP}${d.unit}`,
    )
    .join(', ');
}

/** Anneaux concentriques façon app Santé : le premier élément est l'anneau extérieur. */
export function Rings({ data, size = 160, decorative = false, className }: RingsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stroke = size * 0.085;
  const gap = size * 0.022;
  const center = size / 2;
  const a11y = decorative
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': ringsLabel(data) } as const);

  return (
    <svg {...a11y} className={className} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        {data.map((d) => (
          <linearGradient key={d.key} id={`${uid}-${d.key}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: d.from }} />
            <stop offset="1" style={{ stopColor: d.to }} />
          </linearGradient>
        ))}
      </defs>
      {data.map((d, i) => {
        const radius = center - stroke / 2 - i * (stroke + gap);
        const circumference = 2 * Math.PI * radius;
        const progress = ringProgress(d.value, d.target);
        const arcStyle = { '--c': circumference, animationDelay: `${i * 120}ms` } as CSSProperties;
        const trackStyle = {
          stroke: d.to,
          strokeOpacity: 'var(--ring-track-opacity)',
        } as CSSProperties;
        return (
          <g key={d.key}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              strokeWidth={stroke}
              style={trackStyle}
            />
            {/* À 0 %, les extrémités arrondies dessineraient un point : pas d'arc du tout. */}
            {progress > 0 && (
              <circle
                className="ring-arc"
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={`url(#${uid}-${d.key})`}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                transform={`rotate(-90 ${center} ${center})`}
                style={arcStyle}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

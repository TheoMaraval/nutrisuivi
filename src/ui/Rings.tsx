import { useId, type CSSProperties } from 'react';
import { formatNumber } from './format';

export interface RingDatum {
  key: string;
  label: string;
  unit: string;
  value: number;
  target: number;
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
}

/** Anneaux concentriques façon app Santé : le premier élément est l'anneau extérieur. */
export function Rings({ data, size = 160 }: RingsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stroke = size * 0.085;
  const gap = size * 0.022;
  const center = size / 2;
  const label = data
    .map((d) => `${d.label} : ${formatNumber(d.value)} sur ${formatNumber(d.target)} ${d.unit}`)
    .join(', ');

  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        {data.map((d) => (
          <linearGradient key={d.key} id={`${uid}-${d.key}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={d.from} />
            <stop offset="1" stopColor={d.to} />
          </linearGradient>
        ))}
      </defs>
      {data.map((d, i) => {
        const radius = center - stroke / 2 - i * (stroke + gap);
        const circumference = 2 * Math.PI * radius;
        const offset = circumference * (1 - ringProgress(d.value, d.target));
        const arcStyle = { '--c': circumference, animationDelay: `${i * 120}ms` } as CSSProperties;
        return (
          <g key={d.key}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={d.to}
              strokeOpacity={0.14}
              strokeWidth={stroke}
            />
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
              strokeDashoffset={offset}
              transform={`rotate(-90 ${center} ${center})`}
              style={arcStyle}
            />
          </g>
        );
      })}
    </svg>
  );
}

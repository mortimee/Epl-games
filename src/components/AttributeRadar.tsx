import React from 'react';
import { PlayerAttributes } from '../types/football';

interface AttributeRadarProps {
  attributes: PlayerAttributes;
  color?: string;
  size?: number;
}

export const AttributeRadar: React.FC<AttributeRadarProps> = ({
  attributes,
  color = '#10b981',
  size = 210,
}) => {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.36;

  const entries: { label: string; value: number }[] = [
    { label: 'PAC', value: attributes.pace },
    { label: 'SHO', value: attributes.shooting },
    { label: 'PAS', value: attributes.passing },
    { label: 'DRI', value: attributes.dribbling },
    { label: 'DEF', value: attributes.defending },
    { label: 'PHY', value: attributes.physical },
  ];

  const pointAt = (idx: number, ratio: number) => {
    const angle = (-Math.PI / 2) + (idx * Math.PI * 2) / entries.length;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1];
  const polyPoints = entries
    .map((e, i) => {
      const p = pointAt(i, Math.max(0.15, Math.min(1, e.value / 100)));
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto">
      {rings.map((r) => {
        const pts = entries
          .map((_, i) => {
            const p = pointAt(i, r);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={r}
            points={pts}
            fill={r === 1 ? 'rgba(255,255,255,0.025)' : 'none'}
            stroke="#24303e"
            strokeWidth="1"
          />
        );
      })}
      {entries.map((_, i) => {
        const p = pointAt(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="#24303e"
            strokeWidth="1"
          />
        );
      })}
      <polygon
        points={polyPoints}
        fill={color}
        fillOpacity="0.22"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {entries.map((e, i) => {
        const p = pointAt(i, Math.max(0.15, Math.min(1, e.value / 100)));
        const lp = pointAt(i, 1.24);
        return (
          <g key={e.label}>
            <circle cx={p.x} cy={p.y} r="3" fill={color} />
            <text
              x={lp.x}
              y={lp.y - 3}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#94a3b8"
              fontSize="10"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {e.label}
            </text>
            <text
              x={lp.x}
              y={lp.y + 9}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#f1f5f9"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {e.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

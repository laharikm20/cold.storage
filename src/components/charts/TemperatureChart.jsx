import React from 'react';
import { formatTimeShort } from '../../utils/dateUtils.js';

/**
 * Lightweight, responsive SVG line & area chart for Cold Storage Temperature & Humidity history.
 */
export function TemperatureChart({ history = [], minWarning = 1, maxWarning = 5 }) {
  if (!history.length) {
    return (
      <div className="empty-state" style={{ padding: '28px 16px' }}>
        <p>No telemetry points recorded yet.</p>
      </div>
    );
  }

  const width = 680;
  const height = 230;
  const padLeft = 44;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;

  const temps = history.map((h) => h.temperature);
  const rawMin = Math.min(...temps, minWarning - 1, 0);
  const rawMax = Math.max(...temps, maxWarning + 2, 8);
  const yMin = Math.floor(rawMin);
  const yMax = Math.ceil(rawMax);
  const ySpan = Math.max(1, yMax - yMin);

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx) => {
    if (history.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (history.length - 1)) * plotW;
  };

  const getY = (val) => {
    const ratio = (val - yMin) / ySpan;
    return padTop + plotH - ratio * plotH;
  };

  const points = history.map((pt, i) => ({
    x: getX(i),
    y: getY(pt.temperature),
    ...pt,
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const maxLineY = getY(maxWarning);
  const minLineY = getY(minWarning);

  const yTicks = [];
  const step = ySpan <= 6 ? 1 : 2;
  for (let t = yMin; t <= yMax; t += step) {
    yTicks.push(t);
  }

  // Pick up to 5 x-axis timestamp labels evenly
  const xLabelIndices = [];
  const labelCount = Math.min(5, history.length);
  for (let i = 0; i < labelCount; i += 1) {
    const idx = Math.round((i * (history.length - 1)) / Math.max(1, labelCount - 1));
    if (!xLabelIndices.includes(idx)) xLabelIndices.push(idx);
  }

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', minWidth: '460px', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Cold storage temperature history chart"
      >
        <defs>
          <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2D6A4F" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#2D6A4F" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid Lines */}
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#EAE4D7"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#6E7B73"
              >
                {tick}°C
              </text>
            </g>
          );
        })}

        {/* Safe Zone Band */}
        <rect
          x={padLeft}
          y={Math.min(maxLineY, minLineY)}
          width={plotW}
          height={Math.abs(minLineY - maxLineY)}
          fill="#52B788"
          fillOpacity="0.08"
        />

        {/* Max Warning Threshold Line */}
        <line
          x1={padLeft}
          y1={maxLineY}
          x2={width - padRight}
          y2={maxLineY}
          stroke="#C92A2A"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text
          x={width - padRight - 4}
          y={maxLineY - 5}
          textAnchor="end"
          fontSize="10.5"
          fontWeight="600"
          fill="#C92A2A"
        >
          Max Limit ({maxWarning}°C)
        </text>

        {/* Min Warning Threshold Line */}
        <line
          x1={padLeft}
          y1={minLineY}
          x2={width - padRight}
          y2={minLineY}
          stroke="#2B6CB0"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <text
          x={padLeft + 6}
          y={minLineY - 5}
          textAnchor="start"
          fontSize="10.5"
          fontWeight="600"
          fill="#2B6CB0"
        >
          Min ({minWarning}°C)
        </text>

        {/* Area & Line */}
        <path d={areaPath} fill="url(#tempAreaGrad)" />
        <path
          d={linePath}
          fill="none"
          stroke="#1B4332"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data Points */}
        {points.map((pt) => {
          const isBreach = pt.temperature > maxWarning || pt.temperature < minWarning;
          return (
            <circle
              key={pt.id}
              cx={pt.x}
              cy={pt.y}
              r={isBreach ? 4.5 : 3.2}
              fill={isBreach ? '#C92A2A' : '#2D6A4F'}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            >
              <title>
                {`${formatTimeShort(pt.timestamp)} · ${pt.temperature}°C / ${pt.humidity}% RH (${
                  pt.source === 'esp32' ? 'ESP32 Hardware' : 'Simulated'
                })`}
              </title>
            </circle>
          );
        })}

        {/* X-Axis Time Labels */}
        {xLabelIndices.map((idx) => {
          const pt = points[idx];
          return (
            <text
              key={idx}
              x={pt.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fill="#6E7B73"
            >
              {formatTimeShort(pt.timestamp)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

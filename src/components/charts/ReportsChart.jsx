import React from 'react';

/**
 * Clean SVG grouped bar chart comparing Inventory Usage vs Expired batches by date/period.
 */
export function ReportsChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="empty-state" style={{ padding: '24px 16px' }}>
        <p>No activity records available for this summary window.</p>
      </div>
    );
  }

  const width = 640;
  const height = 220;
  const padLeft = 38;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 38;

  const maxVal = Math.max(
    4,
    ...data.flatMap((d) => [d.usedCount || 0, d.expiredCount || 0])
  );
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const groupW = plotW / data.length;
  const barW = Math.min(22, Math.max(10, groupW * 0.28));

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', minWidth: '420px', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Inventory usage vs expired summary chart"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const val = Math.round(maxVal * ratio);
          const y = padTop + plotH - ratio * plotH;
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#EAE4D7"
                strokeWidth="1"
              />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#6E7B73">
                {val}
              </text>
            </g>
          );
        })}

        {data.map((bucket, idx) => {
          const centerX = padLeft + groupW * idx + groupW / 2;
          const usedH = ((bucket.usedCount || 0) / maxVal) * plotH;
          const expiredH = ((bucket.expiredCount || 0) / maxVal) * plotH;

          return (
            <g key={bucket.label}>
              {/* Used Bar */}
              <rect
                x={centerX - barW - 2}
                y={padTop + plotH - usedH}
                width={barW}
                height={Math.max(2, usedH)}
                rx="4"
                fill="#2D6A4F"
              >
                <title>{`${bucket.label}: ${bucket.usedCount} used events`}</title>
              </rect>
              {/* Expired Bar */}
              <rect
                x={centerX + 2}
                y={padTop + plotH - expiredH}
                width={barW}
                height={Math.max(2, expiredH)}
                rx="4"
                fill="#D97706"
              >
                <title>{`${bucket.label}: ${bucket.expiredCount} expired events`}</title>
              </rect>
              <text
                x={centerX}
                y={height - 12}
                textAnchor="middle"
                fontSize="11"
                fill="#4C5A52"
              >
                {bucket.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

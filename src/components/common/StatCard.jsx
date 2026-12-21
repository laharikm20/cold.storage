import React from 'react';

export function StatCard({
  label,
  value,
  icon,
  iconVariant = 'default',
  footer,
  badge,
  onClick,
}) {
  const iconCls =
    iconVariant === 'warn'
      ? 'stat-icon warn'
      : iconVariant === 'urgent'
      ? 'stat-icon urgent'
      : iconVariant === 'beige'
      ? 'stat-icon beige'
      : 'stat-icon';

  return (
    <div
      className={`stat-card ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="stat-card-top">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value tabular-nums">{value}</div>
        </div>
        <div className={iconCls}>{icon}</div>
      </div>
      {(footer || badge) && (
        <div className="stat-footer">
          <span>{footer}</span>
          {badge}
        </div>
      )}
    </div>
  );
}

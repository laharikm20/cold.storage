import React from 'react';

const STATUS_CLASS_MAP = {
  Fresh: 'badge-fresh',
  'Use Soon': 'badge-soon',
  Urgent: 'badge-urgent',
  Expired: 'badge-expired',
};

export function StatusBadge({ status }) {
  const cls = STATUS_CLASS_MAP[status] || 'badge-beige';
  return <span className={`badge ${cls}`}>{status}</span>;
}

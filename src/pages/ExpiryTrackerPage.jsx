import React, { useMemo, useState } from 'react';
import { ArrowDownUp, CheckCircle2, Clock, Trash2, Utensils } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDisplayDate, formatRemainingDaysLabel } from '../utils/dateUtils.js';
import { CategoryIcon, FreshBasketIllustration } from '../components/common/FoodIllustrations.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';
import { ConsumeModal } from '../components/inventory/ConsumeModal.jsx';

export function ExpiryTrackerPage() {
  const { enrichedInventory, consumeFoodItem, markItemExpired } = useApp();
  const [statusTab, setStatusTab] = useState('Approaching');
  const [consumingItem, setConsumingItem] = useState(null);

  const counts = useMemo(() => {
    const summary = {
      Approaching: 0,
      Urgent: 0,
      'Use Soon': 0,
      Fresh: 0,
      Expired: 0,
      All: enrichedInventory.length,
    };

    for (const item of enrichedInventory) {
      if (item.status === 'Urgent') {
        summary.Urgent += 1;
        summary.Approaching += 1;
      } else if (item.status === 'Use Soon') {
        summary['Use Soon'] += 1;
        summary.Approaching += 1;
      } else if (item.status === 'Fresh') {
        summary.Fresh += 1;
      } else if (item.status === 'Expired') {
        summary.Expired += 1;
        summary.Approaching += 1;
      }
    }
    return summary;
  }, [enrichedInventory]);

  const displayedItems = useMemo(() => {
    if (statusTab === 'All') return enrichedInventory;
    if (statusTab === 'Approaching') {
      return enrichedInventory.filter(
        (item) =>
          item.status === 'Expired' || item.status === 'Urgent' || item.status === 'Use Soon'
      );
    }
    return enrichedInventory.filter((item) => item.status === statusTab);
  }, [enrichedInventory, statusTab]);

  return (
    <div>
      {/* FIFO Guidance Banner */}
      <div className="notice-banner success">
        <div className="notice-banner-left">
          <ArrowDownUp size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>FIFO Rotation Active (First-In, First-Out):</strong> Batches are automatically
            ordered by earliest use-by date and oldest purchase date. Always consume{' '}
            <span className="badge badge-fifo" style={{ fontSize: '11px', padding: '1px 7px' }}>
              FIFO #1 · Use First
            </span>{' '}
            batches before opening newer deliveries.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          <span className="badge badge-urgent">Urgent ≤ 2d</span>
          <span className="badge badge-soon">Use Soon 3–5d</span>
          <span className="badge badge-fresh">Fresh &gt; 5d</span>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Estimated Expiry & Batch Priority List</h2>
            <p className="card-desc">
              Sorted chronologically by earliest estimated expiry to prevent kitchen spoilage
            </p>
          </div>

          <div className="tabs-row" role="tablist" aria-label="Filter expiry status">
            {['Approaching', 'Urgent', 'Use Soon', 'Fresh', 'Expired', 'All'].map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusTab === tab}
                className={`tab-btn ${statusTab === tab ? 'active' : ''}`}
                onClick={() => setStatusTab(tab)}
              >
                {tab} ({counts[tab]})
              </button>
            ))}
          </div>
        </div>

        {displayedItems.length === 0 ? (
          <div className="empty-state">
            <FreshBasketIllustration />
            <h4>No items in &ldquo;{statusTab}&rdquo; view</h4>
            <p>
              {statusTab === 'Approaching'
                ? 'Great work! No batches are currently urgent or approaching expiry.'
                : 'Try another filter tab to inspect remaining batches.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>FIFO Priority</th>
                  <th>Food Batch</th>
                  <th>Remaining Qty</th>
                  <th>Purchased</th>
                  <th>Use-By Date</th>
                  <th>Days Remaining</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Kitchen Action</th>
                </tr>
              </thead>
              <tbody>
                {displayedItems.map((item, idx) => (
                  <tr key={item.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--forest-900)' }}>
                          #{idx + 1}
                        </span>
                        {item.fifoBatchCount > 1 && item.fifoRank === 1 && (
                          <span className="badge badge-fifo">FIFO #1 · Use First</span>
                        )}
                        {item.fifoBatchCount > 1 && item.fifoRank > 1 && (
                          <span className="badge badge-beige">
                            Batch #{item.fifoRank} (Hold)
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="food-cell">
                        <div className="food-avatar">
                          <CategoryIcon category={item.category} size={18} />
                        </div>
                        <div>
                          <div className="food-name">{item.name}</div>
                          <div className="food-meta">{item.storageLocation}</div>
                        </div>
                      </div>
                    </td>
                    <td className="tabular-nums">
                      <strong>
                        {item.quantity} {item.unit}
                      </strong>
                    </td>
                    <td className="tabular-nums">{formatDisplayDate(item.purchaseDate)}</td>
                    <td className="tabular-nums" style={{ fontWeight: 600 }}>
                      {formatDisplayDate(item.useByDate)}
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontWeight: 600,
                          color:
                            item.remainingDays <= 2
                              ? 'var(--status-urgent-text)'
                              : item.remainingDays <= 5
                              ? 'var(--status-soon-text)'
                              : 'var(--status-fresh-text)',
                        }}
                      >
                        <Clock size={14} />
                        {formatRemainingDaysLabel(item.remainingDays)}
                      </span>
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td>
                      <div className="actions-cell">
                        {item.status === 'Expired' ? (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() =>
                              markItemExpired(item.id, 'Disposed past estimated use-by date')
                            }
                          >
                            <Trash2 size={14} />
                            <span>Log Expired</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setConsumingItem(item)}
                            >
                              <Utensils size={14} />
                              <span>Use Batch</span>
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Mark full batch as used today"
                              aria-label={`Mark ${item.name} fully used`}
                              onClick={() =>
                                consumeFoodItem(item.id, item.quantity, 'Completed FIFO batch')
                              }
                            >
                              <CheckCircle2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConsumeModal
        item={consumingItem}
        onClose={() => setConsumingItem(null)}
        onConfirmConsume={consumeFoodItem}
      />
    </div>
  );
}

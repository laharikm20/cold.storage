import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, Download, TrendingDown, Utensils } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { addDaysISO, formatDisplayDate, getTodayISO } from '../utils/dateUtils.js';
import { CategoryIcon } from '../components/common/FoodIllustrations.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { ReportsChart } from '../components/charts/ReportsChart.jsx';

export function ReportsPage() {
  const { activityLogs, enrichedInventory, showToast } = useApp();
  const [period, setPeriod] = useState('weekly'); // 'daily' | 'weekly'

  const today = getTodayISO();
  const weekStart = addDaysISO(today, -6);

  const periodLogs = useMemo(
    () =>
      activityLogs.filter((log) =>
        period === 'daily' ? log.date === today : log.date >= weekStart && log.date <= today
      ),
    [activityLogs, period, today, weekStart]
  );

  const dailySummary = useMemo(() => {
    const todays = activityLogs.filter((l) => l.date === today);
    const used = todays.filter((l) => l.type === 'used');
    const expired = todays.filter((l) => l.type === 'expired');
    return {
      usedEvents: used.length,
      expiredEvents: expired.length,
      usedQty: Number(used.reduce((sum, l) => sum + Number(l.quantity || 0), 0).toFixed(1)),
      expiredQty: Number(expired.reduce((sum, l) => sum + Number(l.quantity || 0), 0).toFixed(1)),
    };
  }, [activityLogs, today]);

  const weeklySummary = useMemo(() => {
    const week = activityLogs.filter((l) => l.date >= weekStart && l.date <= today);
    const used = week.filter((l) => l.type === 'used');
    const expired = week.filter((l) => l.type === 'expired');
    const totalEvents = used.length + expired.length;
    const efficiency =
      totalEvents > 0 ? Math.round((used.length / totalEvents) * 100) : 100;

    return {
      usedEvents: used.length,
      expiredEvents: expired.length,
      usedQty: Number(used.reduce((sum, l) => sum + Number(l.quantity || 0), 0).toFixed(1)),
      expiredQty: Number(expired.reduce((sum, l) => sum + Number(l.quantity || 0), 0).toFixed(1)),
      efficiency,
    };
  }, [activityLogs, today, weekStart]);

  const usedLogs = useMemo(
    () => periodLogs.filter((l) => l.type === 'used'),
    [periodLogs]
  );

  const expiredLogs = useMemo(
    () => periodLogs.filter((l) => l.type === 'expired'),
    [periodLogs]
  );

  // Also check any items currently expired in active inventory
  const activeExpiredBatches = useMemo(
    () => enrichedInventory.filter((item) => item.status === 'Expired'),
    [enrichedInventory]
  );

  // 7-day chart buckets
  const chartData = useMemo(() => {
    const days = [];
    for (let offset = -6; offset <= 0; offset += 1) {
      const dateISO = addDaysISO(today, offset);
      const dayLogs = activityLogs.filter((l) => l.date === dateISO);
      const label = offset === 0 ? 'Today' : formatDisplayDate(dateISO).split(',')[0];
      days.push({
        dateISO,
        label,
        usedCount: dayLogs.filter((l) => l.type === 'used').length,
        expiredCount: dayLogs.filter((l) => l.type === 'expired').length,
      });
    }
    return days;
  }, [activityLogs, today]);

  const handleExportCSV = () => {
    const headers = ['Date', 'Type', 'Food Item', 'Category', 'Quantity', 'Unit', 'Notes'];
    const rows = periodLogs.map((l) => [
      l.date,
      l.type.toUpperCase(),
      `"${(l.itemName || '').replace(/"/g, '""')}"`,
      `"${(l.category || '').replace(/"/g, '""')}"`,
      l.quantity,
      l.unit,
      `"${(l.reason || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cold-storage-${period}-report-${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${period} CSV report`, 'success');
  };

  const activeStats = period === 'daily' ? dailySummary : weeklySummary;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Toolbar & Summary Period Switcher */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 className="card-title">Daily & Weekly Inventory Summaries</h2>
            <p className="card-desc">
              {period === 'daily'
                ? `Daily kitchen usage & spoilage report for ${formatDisplayDate(today)}`
                : `7-day summary (${formatDisplayDate(weekStart)} – ${formatDisplayDate(today)})`}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="tabs-row" role="tablist" aria-label="Report period">
              <button
                type="button"
                role="tab"
                aria-selected={period === 'daily'}
                className={`tab-btn ${period === 'daily' ? 'active' : ''}`}
                onClick={() => setPeriod('daily')}
              >
                Daily Summary
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={period === 'weekly'}
                className={`tab-btn ${period === 'weekly' ? 'active' : ''}`}
                onClick={() => setPeriod('weekly')}
              >
                Weekly Summary (7 Days)
              </button>
            </div>

            <button type="button" className="btn btn-primary btn-sm" onClick={handleExportCSV}>
              <Download size={15} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Metrics */}
      <section className="kpi-grid" style={{ marginBottom: 0 }}>
        <StatCard
          label={period === 'daily' ? "Today's Usage Logs" : 'Weekly Usage Logs'}
          value={activeStats.usedEvents}
          icon={<Utensils size={20} />}
          footer={`${activeStats.usedQty} total units consumed`}
          badge={<span className="badge badge-fresh">Consumed</span>}
        />

        <StatCard
          label={period === 'daily' ? "Today's Expired Logs" : 'Weekly Expired Logs'}
          value={activeStats.expiredEvents}
          icon={<TrendingDown size={20} />}
          iconVariant={activeStats.expiredEvents > 0 ? 'warn' : 'default'}
          footer={`${activeStats.expiredQty} units wasted`}
          badge={
            <span className={`badge ${activeStats.expiredEvents > 0 ? 'badge-soon' : 'badge-fresh'}`}>
              Spoilage
            </span>
          }
        />

        <StatCard
          label="Weekly Kitchen Utilization"
          value={`${weeklySummary.efficiency}%`}
          icon={<CheckCircle2 size={20} />}
          footer="Used batches vs total logged"
          badge={<span className="badge badge-fresh">7-Day Score</span>}
        />

        <StatCard
          label="Currently Expired in Storage"
          value={activeExpiredBatches.length}
          icon={<BarChart3 size={20} />}
          iconVariant={activeExpiredBatches.length > 0 ? 'urgent' : 'beige'}
          footer="Active stock past use-by date"
          badge={
            <span className={`badge ${activeExpiredBatches.length > 0 ? 'badge-urgent' : 'badge-fresh'}`}>
              {activeExpiredBatches.length > 0 ? 'Needs Disposal' : 'Clean'}
            </span>
          }
        />
      </section>

      {/* Chart + Daily vs Weekly Comparison */}
      <section className="grid-2-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">7-Day Usage vs Spoilage Activity</h3>
              <p className="card-desc">Daily count of kitchen usage logs vs expired disposals</p>
            </div>
            <div style={{ display: 'flex', gap: '12px', fontSize: '12px', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '2px',
                    background: '#2D6A4F',
                  }}
                />
                Used
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '2px',
                    background: '#D97706',
                  }}
                />
                Expired
              </span>
            </div>
          </div>

          <ReportsChart data={chartData} />
        </div>

        <div className="card-beige" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <h3 className="card-title">Daily vs Weekly Snapshot</h3>
          <div className="card" style={{ padding: '14px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
              DAILY SUMMARY ({formatDisplayDate(today)})
            </div>
            <div style={{ marginTop: '6px', fontSize: '14px' }}>
              <strong>{dailySummary.usedEvents}</strong> usage events ({dailySummary.usedQty} units) ·{' '}
              <strong>{dailySummary.expiredEvents}</strong> expired ({dailySummary.expiredQty} units)
            </div>
          </div>
          <div className="card" style={{ padding: '14px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>
              WEEKLY SUMMARY (LAST 7 DAYS)
            </div>
            <div style={{ marginTop: '6px', fontSize: '14px' }}>
              <strong>{weeklySummary.usedEvents}</strong> usage events ({weeklySummary.usedQty} units) ·{' '}
              <strong>{weeklySummary.expiredEvents}</strong> expired ({weeklySummary.expiredQty} units)
            </div>
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            Tip: Use the <strong>Use</strong> button in Inventory Management or{' '}
            <strong>Use Batch</strong> in Expiry Tracker whenever ingredients leave cold storage
            to keep daily and weekly reports up to date.
          </div>
        </div>
      </section>

      {/* Inventory Usage & Expired Items Tables */}
      <section className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Inventory Usage ({usedLogs.length})</h3>
              <p className="card-desc">Ingredients consumed for kitchen prep & meal service</p>
            </div>
          </div>

          {usedLogs.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <p>No inventory usage logged for this {period} window yet.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Food Item</th>
                    <th>Used Qty</th>
                    <th>Date</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {usedLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <div className="food-cell">
                          <div className="food-avatar">
                            <CategoryIcon category={log.category} size={16} />
                          </div>
                          <div>
                            <div className="food-name">{log.itemName}</div>
                            <div className="food-meta">{log.category}</div>
                          </div>
                        </div>
                      </td>
                      <td className="tabular-nums">
                        <strong>
                          {log.quantity} {log.unit}
                        </strong>
                      </td>
                      <td className="tabular-nums">{formatDisplayDate(log.date)}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{log.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                Expired Items ({expiredLogs.length + activeExpiredBatches.length})
              </h3>
              <p className="card-desc">Spoiled disposals & currently expired active stock</p>
            </div>
          </div>

          {expiredLogs.length === 0 && activeExpiredBatches.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <p>No expired items recorded in this {period} period.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Food Item</th>
                    <th>Qty</th>
                    <th>Date</th>
                    <th>Status / Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {activeExpiredBatches.map((item) => (
                    <tr key={`active-exp-${item.id}`}>
                      <td>
                        <div className="food-cell">
                          <div className="food-avatar">
                            <CategoryIcon category={item.category} size={16} />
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
                      <td className="tabular-nums">{formatDisplayDate(item.useByDate)}</td>
                      <td>
                        <span className="badge badge-urgent">Still in Storage</span>
                      </td>
                    </tr>
                  ))}
                  {expiredLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <div className="food-cell">
                          <div className="food-avatar">
                            <CategoryIcon category={log.category} size={16} />
                          </div>
                          <div>
                            <div className="food-name">{log.itemName}</div>
                            <div className="food-meta">{log.category}</div>
                          </div>
                        </div>
                      </td>
                      <td className="tabular-nums">
                        <strong>
                          {log.quantity} {log.unit}
                        </strong>
                      </td>
                      <td className="tabular-nums">{formatDisplayDate(log.date)}</td>
                      <td>
                        <span className="badge badge-expired">{log.reason}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

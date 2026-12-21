import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock,
  Droplets,
  Package,
  Plus,
  Thermometer,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatDisplayDate, formatRemainingDaysLabel, formatTimestamp } from '../utils/dateUtils.js';
import { CategoryIcon, ColdStorageHeroIllustration } from '../components/common/FoodIllustrations.jsx';
import { StatCard } from '../components/common/StatCard.jsx';
import { StatusBadge } from '../components/common/StatusBadge.jsx';

export function DashboardPage() {
  const {
    enrichedInventory,
    currentSensorState,
    activeTempAlert,
    notifications,
    setActivePage,
    openQuickAddFood,
    markNotificationRead,
  } = useApp();

  // Compute stock totals accurately across units
  const stockSummary = useMemo(() => {
    const unitTotals = new Map();
    let numericTotal = 0;

    for (const item of enrichedInventory) {
      const qty = Number(item.quantity) || 0;
      numericTotal += qty;
      unitTotals.set(item.unit, Number(((unitTotals.get(item.unit) || 0) + qty).toFixed(2)));
    }

    const breakdownText = Array.from(unitTotals.entries())
      .slice(0, 3)
      .map(([unit, sum]) => `${sum} ${unit}`)
      .join(' · ');

    return {
      totalItems: enrichedInventory.length,
      numericTotal: Number(numericTotal.toFixed(1)),
      unitCount: unitTotals.size,
      breakdownText: breakdownText || 'No stock in storage',
    };
  }, [enrichedInventory]);

  const expiringSoonItems = useMemo(
    () =>
      enrichedInventory.filter(
        (item) =>
          item.status === 'Urgent' || item.status === 'Use Soon' || item.status === 'Expired'
      ),
    [enrichedInventory]
  );

  const urgentCount = useMemo(
    () =>
      enrichedInventory.filter(
        (item) => item.status === 'Urgent' || item.status === 'Expired'
      ).length,
    [enrichedInventory]
  );

  // Category distribution for quick visual scan
  const categoryStats = useMemo(() => {
    const counts = new Map();
    for (const item of enrichedInventory) {
      counts.set(item.category, (counts.get(item.category) || 0) + 1);
    }
    const max = Math.max(1, ...counts.values());
    return Array.from(counts.entries())
      .map(([category, count]) => ({
        category,
        count,
        pct: Math.round((count / max) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  }, [enrichedInventory]);

  const recentNotifications = notifications.slice(0, 5);

  const sensorBadge = currentSensorState.isSimulated ? (
    <span className="badge badge-sim">Simulated</span>
  ) : currentSensorState.isConnected ? (
    <span className="badge badge-live">Live ESP32</span>
  ) : (
    <span className="badge badge-urgent">Disconnected</span>
  );

  return (
    <div>
      {/* Hero Banner */}
      <section className="hero-banner">
        <div>
          <h2>Smart Cold Storage & Intelligent Food Inventory</h2>
          <p>
            Track perishable food batches, enforce FIFO rotation, and monitor cold storage conditions
            to keep restaurant, canteen, and hostel kitchens waste-free.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-beige" onClick={openQuickAddFood}>
              <Plus size={16} />
              <span>Add Food Batch</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              style={{
                background: 'rgba(255,255,255,0.12)',
                color: '#FFFFFF',
                borderColor: 'rgba(255,255,255,0.28)',
              }}
              onClick={() => setActivePage('expiry')}
            >
              <Clock size={16} />
              <span>Review FIFO Priorities ({urgentCount} urgent)</span>
            </button>
          </div>
        </div>
        <div className="hero-illustration">
          <ColdStorageHeroIllustration />
        </div>
      </section>

      {/* Active Temperature / Disconnection Banner */}
      {activeTempAlert && (
        <div className="notice-banner danger">
          <div className="notice-banner-left">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Cold Storage Warning:</strong> {activeTempAlert.message}{' '}
              {currentSensorState.isSimulated && '(Simulated Demo Stream)'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setActivePage('monitoring')}
          >
            Inspect Sensor
          </button>
        </div>
      )}

      {!currentSensorState.isConnected && currentSensorState.mode === 'disconnected' && (
        <div className="notice-banner danger">
          <div className="notice-banner-left">
            <WifiOff size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Sensor Disconnected:</strong> No live readings from ESP32 unit. Switch to
              Simulated Demo Mode or check hardware connection.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setActivePage('monitoring')}
          >
            Open Monitoring
          </button>
        </div>
      )}

      {/* Primary KPI Cards */}
      <section className="kpi-grid" aria-label="Dashboard statistics">
        <StatCard
          label="Total Food Items"
          value={stockSummary.totalItems}
          icon={<Package size={20} />}
          footer="Active perishable batches"
          badge={<span className="badge badge-fresh">Tracked</span>}
          onClick={() => setActivePage('inventory')}
        />

        <StatCard
          label="Total Available Stock"
          value={`${stockSummary.numericTotal} units`}
          icon={<Package size={20} />}
          iconVariant="beige"
          footer={stockSummary.breakdownText}
          badge={<span className="badge badge-beige">{stockSummary.unitCount} unit types</span>}
          onClick={() => setActivePage('inventory')}
        />

        <StatCard
          label="Items Expiring Soon"
          value={expiringSoonItems.length}
          icon={<Clock size={20} />}
          iconVariant={urgentCount > 0 ? 'urgent' : 'warn'}
          footer={`${urgentCount} urgent or expired`}
          badge={
            <span className={`badge ${urgentCount > 0 ? 'badge-urgent' : 'badge-soon'}`}>
              FIFO Check
            </span>
          }
          onClick={() => setActivePage('expiry')}
        />

        <StatCard
          label="Current Temperature"
          value={
            typeof currentSensorState.temperature === 'number'
              ? `${currentSensorState.temperature}°C`
              : 'Offline'
          }
          icon={<Thermometer size={20} />}
          iconVariant={activeTempAlert ? 'urgent' : 'default'}
          footer={
            activeTempAlert
              ? 'Threshold breached'
              : currentSensorState.isSimulated
              ? 'Demo simulation (not hardware)'
              : currentSensorState.statusLabel
          }
          badge={sensorBadge}
          onClick={() => setActivePage('monitoring')}
        />

        <StatCard
          label="Current Humidity"
          value={
            typeof currentSensorState.humidity === 'number'
              ? `${currentSensorState.humidity}%`
              : 'Offline'
          }
          icon={<Droplets size={20} />}
          iconVariant="beige"
          footer={
            currentSensorState.isSimulated
              ? 'Simulated cold-room RH'
              : currentSensorState.statusLabel
          }
          badge={sensorBadge}
          onClick={() => setActivePage('monitoring')}
        />
      </section>

      {/* Two-Column Lower Section: FIFO Priority Queue & Recent Notifications */}
      <section className="grid-2-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Priority Batches (FIFO Queue)</h3>
              <p className="card-desc">
                Oldest & soonest-to-expire items placed at top for immediate kitchen prep
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setActivePage('expiry')}
            >
              <span>Full Tracker</span>
              <ArrowRight size={14} />
            </button>
          </div>

          {expiringSoonItems.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <p>All stored food batches are fresh with more than 5 days remaining.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Food Item</th>
                    <th>Stock</th>
                    <th>Use-By</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {expiringSoonItems.slice(0, 5).map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="food-cell">
                          <div className="food-avatar">
                            <CategoryIcon category={item.category} size={17} />
                          </div>
                          <div>
                            <div className="food-name">
                              {item.name}
                              {item.isFifoNext && item.fifoBatchCount > 1 && (
                                <span
                                  className="badge badge-fifo"
                                  style={{ marginLeft: '8px', fontSize: '10.5px', padding: '1px 7px' }}
                                >
                                  FIFO #1
                                </span>
                              )}
                            </div>
                            <div className="food-meta">{item.storageLocation}</div>
                          </div>
                        </div>
                      </td>
                      <td className="tabular-nums">
                        <strong>
                          {item.quantity} {item.unit}
                        </strong>
                      </td>
                      <td>
                        <div>{formatDisplayDate(item.useByDate)}</div>
                        <div className="food-meta">{formatRemainingDaysLabel(item.remainingDays)}</div>
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Notifications + Category Snapshot */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Recent Notifications</h3>
                <p className="card-desc">Expiry reminders, temperature & sensor alerts</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setActivePage('notifications')}
              >
                <span>View All</span>
                <ArrowRight size={14} />
              </button>
            </div>

            {recentNotifications.length === 0 ? (
              <div className="empty-state" style={{ padding: '22px' }}>
                <Bell size={26} color="var(--forest-600)" />
                <h4>No Active Alerts</h4>
                <p>Cold storage temperature and food freshness look great.</p>
              </div>
            ) : (
              <div className="notification-list">
                {recentNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`notification-item severity-${notif.severity} ${
                      notif.read ? '' : 'unread'
                    }`}
                    style={{ padding: '11px 13px' }}
                  >
                    <div className="notification-left">
                      <div className={`notification-icon ${notif.category}`}>
                        {notif.category === 'temperature' ? (
                          <Thermometer size={17} />
                        ) : notif.category === 'sensor' ? (
                          <WifiOff size={17} />
                        ) : (
                          <Clock size={17} />
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '13.5px' }}>{notif.title}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {notif.message}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                          {formatTimestamp(notif.timestamp)}
                        </div>
                      </div>
                    </div>
                    {!notif.read && (
                      <button
                        type="button"
                        className="btn btn-beige btn-sm"
                        onClick={() => markNotificationRead(notif.id)}
                      >
                        Read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header" style={{ marginBottom: '12px' }}>
              <div>
                <h3 className="card-title">Batches by Food Category</h3>
                <p className="card-desc">Current perishable distribution in storage</p>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {categoryStats.slice(0, 5).map((cat) => (
                <div key={cat.category}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                      marginBottom: '4px',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 500 }}>
                      <CategoryIcon category={cat.category} size={14} />
                      {cat.category}
                    </span>
                    <span className="tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {cat.count} {cat.count === 1 ? 'batch' : 'batches'}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${cat.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

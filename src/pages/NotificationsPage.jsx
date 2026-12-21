import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  Clock,
  Thermometer,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatTimestamp } from '../utils/dateUtils.js';

export function NotificationsPage() {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    clearReadNotifications,
    setActivePage,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const counts = useMemo(
    () => ({
      all: notifications.length,
      expiry: notifications.filter((n) => n.category === 'expiry').length,
      temperature: notifications.filter((n) => n.category === 'temperature').length,
      sensor: notifications.filter((n) => n.category === 'sensor').length,
    }),
    [notifications]
  );

  const filtered = useMemo(
    () =>
      notifications.filter((n) => {
        if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
        if (unreadOnly && n.read) return false;
        return true;
      }),
    [notifications, categoryFilter, unreadOnly]
  );

  const handleNavigateTarget = (notif) => {
    markNotificationRead(notif.id);
    if (notif.targetPage) {
      setActivePage(notif.targetPage);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Alerts & Reminders Center</h2>
          <p className="card-desc">
            {unreadNotificationCount} unread · Expiry reminders, high-temperature warnings, and
            ESP32 disconnection alerts
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={markAllNotificationsRead}
            disabled={unreadNotificationCount === 0}
          >
            <CheckCheck size={15} />
            <span>Mark All Read</span>
          </button>
          <button
            type="button"
            className="btn btn-beige btn-sm"
            onClick={clearReadNotifications}
            disabled={notifications.every((n) => !n.read)}
          >
            <Trash2 size={15} />
            <span>Clear Read</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '18px',
        }}
      >
        <div className="tabs-row" role="tablist" aria-label="Filter notification types">
          {[
            { id: 'all', label: `All (${counts.all})` },
            { id: 'expiry', label: `Expiry Reminders (${counts.expiry})` },
            { id: 'temperature', label: `Temperature Warnings (${counts.temperature})` },
            { id: 'sensor', label: `Sensor Alerts (${counts.sensor})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={categoryFilter === tab.id}
              className={`tab-btn ${categoryFilter === tab.id ? 'active' : ''}`}
              onClick={() => setCategoryFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13.5px',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
          />
          Unread only
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <Bell size={34} color="var(--forest-600)" />
          <h4>No notifications in this filter</h4>
          <p>
            {unreadOnly
              ? 'All matching alerts have been read.'
              : 'Your cold storage alerts and food expiry reminders are clear.'}
          </p>
        </div>
      ) : (
        <div className="notification-list">
          {filtered.map((notif) => (
            <div
              key={notif.id}
              className={`notification-item severity-${notif.severity} ${
                notif.read ? '' : 'unread'
              }`}
            >
              <div className="notification-left">
                <div className={`notification-icon ${notif.category}`}>
                  {notif.category === 'temperature' ? (
                    <Thermometer size={18} />
                  ) : notif.category === 'sensor' ? (
                    <WifiOff size={18} />
                  ) : (
                    <Clock size={18} />
                  )}
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '14.5px', color: 'var(--text-primary)' }}>
                      {notif.title}
                    </span>
                    {!notif.read && <span className="badge badge-urgent">New</span>}
                    <span className="badge badge-beige" style={{ textTransform: 'capitalize' }}>
                      {notif.category}
                    </span>
                  </div>
                  <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    {notif.message}
                  </p>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                    {formatTimestamp(notif.timestamp)}
                  </div>
                </div>
              </div>

              <div className="actions-cell" style={{ flexShrink: 0 }}>
                {notif.targetPage && (
                  <button
                    type="button"
                    className="btn btn-beige btn-sm"
                    onClick={() => handleNavigateTarget(notif)}
                  >
                    <span>Inspect</span>
                    <ArrowRight size={13} />
                  </button>
                )}
                {!notif.read && (
                  <button
                    type="button"
                    className="icon-btn"
                    title="Mark as read"
                    aria-label="Mark as read"
                    onClick={() => markNotificationRead(notif.id)}
                  >
                    <Check size={15} />
                  </button>
                )}
                <button
                  type="button"
                  className="icon-btn danger"
                  title="Dismiss notification"
                  aria-label="Dismiss notification"
                  onClick={() => dismissNotification(notif.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

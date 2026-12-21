import React from 'react';
import {
  BarChart3,
  Bell,
  Clock,
  LayoutDashboard,
  Package,
  Snowflake,
  ThermometerSnowflake,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory Management', icon: Package },
  { id: 'expiry', label: 'Expiry Tracker', icon: Clock },
  { id: 'monitoring', label: 'Cold Storage Monitoring', icon: ThermometerSnowflake },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

export function Sidebar({ mobileOpen, onClose }) {
  const {
    activePage,
    setActivePage,
    enrichedInventory,
    unreadNotificationCount,
    currentSensorState,
  } = useApp();

  const urgentOrExpiredCount = enrichedInventory.filter(
    (item) => item.status === 'Urgent' || item.status === 'Expired'
  ).length;

  const handleSelect = (pageId) => {
    setActivePage(pageId);
    onClose();
  };

  const dotClass =
    currentSensorState.mode === 'esp32' && currentSensorState.isConnected
      ? 'live'
      : currentSensorState.isSimulated
      ? 'sim'
      : 'off';

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-icon-wrap">
            <Snowflake size={22} color="#B7E4C7" />
          </div>
          <div>
            <div className="brand-title">Smart Cold Storage</div>
            <div className="brand-subtitle">Food Inventory System</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Kitchen Operations</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            let badge = null;
            let badgeUrgent = false;

            if (item.id === 'expiry' && urgentOrExpiredCount > 0) {
              badge = urgentOrExpiredCount;
              badgeUrgent = true;
            } else if (item.id === 'notifications' && unreadNotificationCount > 0) {
              badge = unreadNotificationCount;
              badgeUrgent = true;
            }

            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <span className="nav-item-left">
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {badge !== null && (
                  <span className={`nav-badge ${badgeUrgent ? 'urgent' : ''}`}>{badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-status-box">
            <div className="sidebar-status-row">
              <span>
                <span className={`sidebar-status-dot ${dotClass}`} />
                <strong>Sensor Feed</strong>
              </span>
              <span style={{ opacity: 0.9 }}>
                {typeof currentSensorState.temperature === 'number'
                  ? `${currentSensorState.temperature}°C`
                  : 'Offline'}
              </span>
            </div>
            <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '11.5px' }}>
              {currentSensorState.isSimulated
                ? 'Simulated Demo Mode · LocalStorage'
                : currentSensorState.isConnected
                ? 'Live ESP32 Hardware'
                : 'ESP32 Disconnected'}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

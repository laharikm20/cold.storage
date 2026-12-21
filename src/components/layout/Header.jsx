import React from 'react';
import { Bell, Menu, Plus, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';
import { formatDisplayDate, getTodayISO } from '../../utils/dateUtils.js';

const PAGE_TITLES = {
  dashboard: {
    title: 'Kitchen & Cold Storage Overview',
    subtitle: 'Real-time perishable stock health, cold room conditions, and spoilage alerts',
  },
  inventory: {
    title: 'Inventory Management',
    subtitle: 'Add, update, filter, and log perishable kitchen batches with auto use-by dates',
  },
  expiry: {
    title: 'Expiry Tracker (FIFO)',
    subtitle: 'Prioritize older food batches first to minimize restaurant & canteen waste',
  },
  monitoring: {
    title: 'Cold Storage Monitoring',
    subtitle: 'Temperature, humidity, configurable limits, and ESP32 sensor connection status',
  },
  notifications: {
    title: 'Notifications & Alerts',
    subtitle: 'Upcoming expiry reminders, high-temperature warnings, and sensor disconnect alerts',
  },
  reports: {
    title: 'Inventory & Spoilage Reports',
    subtitle: 'Daily and weekly usage logs, expired batches, and wastage reduction metrics',
  },
};

export function Header({ onOpenMobileMenu }) {
  const {
    activePage,
    setActivePage,
    unreadNotificationCount,
    openQuickAddFood,
    resetDemoData,
  } = useApp();

  const meta = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="topbar-title">{meta.title}</h1>
          <div className="topbar-subtitle">
            {meta.subtitle} · <span>{formatDisplayDate(getTodayISO())}</span>
          </div>
        </div>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setActivePage('notifications')}
          title="View alerts & notifications"
        >
          <Bell size={15} />
          <span>Alerts</span>
          {unreadNotificationCount > 0 && (
            <span className="badge badge-urgent" style={{ padding: '1px 7px' }}>
              {unreadNotificationCount}
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn btn-beige btn-sm"
          onClick={resetDemoData}
          title="Restore sample demonstration data"
        >
          <RotateCcw size={14} />
          <span>Reset Demo</span>
        </button>

        <button type="button" className="btn btn-primary btn-sm" onClick={openQuickAddFood}>
          <Plus size={16} />
          <span>Add Food Item</span>
        </button>
      </div>
    </header>
  );
}

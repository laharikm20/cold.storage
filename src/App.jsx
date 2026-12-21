import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { Sidebar } from './components/layout/Sidebar.jsx';
import { Header } from './components/layout/Header.jsx';
import { ToastStack } from './components/layout/Toast.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { InventoryPage } from './pages/InventoryPage.jsx';
import { ExpiryTrackerPage } from './pages/ExpiryTrackerPage.jsx';
import { ColdStoragePage } from './pages/ColdStoragePage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';

function WorkspaceLayout() {
  const { activePage } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'expiry':
        return <ExpiryTrackerPage />;
      case 'monitoring':
        return <ColdStoragePage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'reports':
        return <ReportsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar mobileOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <div className="main-wrapper">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="page-content">{renderPage()}</main>
      </div>
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <WorkspaceLayout />
    </AppProvider>
  );
}

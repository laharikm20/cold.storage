import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addDaysISO,
  annotateFIFOBatches,
  calculateUseByDate,
  getExpiryStatus,
  getRemainingDays,
  getTodayISO,
} from '../utils/dateUtils.js';
import { createSeedData } from '../utils/seedData.js';
import { storageService } from '../services/storageService.js';
import {
  SENSOR_SOURCE,
  createSimulatedReading,
  fetchEsp32HardwareReading,
} from '../services/sensorService.js';
import App from '../App.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('Date, Expiry & FIFO Utilities', () => {
  it('calculates estimated use-by date cleanly across month/year boundaries', () => {
    expect(calculateUseByDate('2026-12-28', 5)).toBe('2027-01-02');
    expect(calculateUseByDate('2026-02-27', 3)).toBe('2026-03-02');
  });

  it('computes remaining days and maps Fresh, Use Soon, Urgent, and Expired statuses', () => {
    const today = getTodayISO();
    expect(getRemainingDays(today, today)).toBe(0);
    expect(getExpiryStatus(0)).toBe('Urgent');
    expect(getExpiryStatus(2)).toBe('Urgent');
    expect(getExpiryStatus(3)).toBe('Use Soon');
    expect(getExpiryStatus(5)).toBe('Use Soon');
    expect(getExpiryStatus(6)).toBe('Fresh');
    expect(getExpiryStatus(-1)).toBe('Expired');
  });

  it('prioritizes older batches using FIFO when duplicate food items exist', () => {
    const today = getTodayISO();
    const batches = [
      {
        id: 'newer',
        name: 'Fresh Whole Milk',
        quantity: 10,
        purchaseDate: addDaysISO(today, -1),
        shelfLifeDays: 6,
        useByDate: addDaysISO(today, 5),
      },
      {
        id: 'older',
        name: 'Fresh Whole Milk',
        quantity: 5,
        purchaseDate: addDaysISO(today, -4),
        shelfLifeDays: 5,
        useByDate: addDaysISO(today, 1),
      },
    ];

    const annotated = annotateFIFOBatches(batches);
    expect(annotated[0].id).toBe('older');
    expect(annotated[0].fifoRank).toBe(1);
    expect(annotated[0].isFifoNext).toBe(true);
    expect(annotated[1].id).toBe('newer');
    expect(annotated[1].fifoRank).toBe(2);
    expect(annotated[1].isFifoNext).toBe(false);
  });
});

describe('Sensor & Storage Services', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('seeds demo data into localStorage and persists updates', () => {
    const seed = createSeedData();
    expect(seed.inventory.length).toBeGreaterThanOrEqual(8);
    expect(seed.activityLogs.length).toBeGreaterThanOrEqual(4);

    const loaded = storageService.getInventory();
    expect(loaded.length).toBe(seed.inventory.length);
  });

  it('clearly tags simulated readings and never fakes hardware readings when unconfigured', async () => {
    const sim = createSimulatedReading({ temperature: 3.1, humidity: 80 }, 'normal');
    expect(sim.source).toBe(SENSOR_SOURCE.SIMULATED);
    expect(typeof sim.temperature).toBe('number');

    const hw = await fetchEsp32HardwareReading({ esp32EndpointUrl: '', useFirebaseStream: false });
    expect(hw.connected).toBe(false);
    expect(hw.reading).toBeNull();
  });
});

describe('End-to-End Application UI & Flows', () => {
  let container;
  let root;

  beforeEach(() => {
    window.localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  const renderApp = async () => {
    await act(async () => {
      root.render(<App />);
    });
  };

  const clickButtonByText = async (textMatch) => {
    const buttons = Array.from(container.querySelectorAll('button'));
    const target = buttons.find((b) => b.textContent && b.textContent.includes(textMatch));
    if (!target) {
      throw new Error(`Button containing "${textMatch}" not found`);
    }
    await act(async () => {
      target.click();
    });
  };

  const setInputValue = async (input, value) => {
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    ).set;
    await act(async () => {
      setter.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  };

  it('renders Dashboard KPIs and updates statistics immediately when adding, editing, and deleting inventory', async () => {
    await renderApp();

    expect(container.textContent).toContain('Total Food Items');
    expect(container.textContent).toContain('Total Available Stock');
    expect(container.textContent).toContain('Items Expiring Soon');
    expect(container.textContent).toContain('Current Temperature');
    expect(container.textContent).toContain('Current Humidity');
    expect(container.textContent).toContain('Recent Notifications');
    expect(container.textContent).toContain('Simulated');

    const initialCount = storageService.getInventory().length;

    // Navigate to Inventory Management and Add a food item
    await clickButtonByText('Inventory Management');
    expect(container.textContent).toContain('Food Stock & Cold Storage Batches');

    await clickButtonByText('Add Food Item');
    const nameInput = container.querySelector('#food-name-input');
    const qtyInput = container.querySelector('#food-qty-input');
    const shelfInput = container.querySelector('#shelf-life-input');

    await setInputValue(nameInput, 'Organic Greek Yogurt');
    await setInputValue(qtyInput, '9');
    await setInputValue(shelfInput, '4');

    // Submit modal form
    const submitBtn = container.querySelector('.modal-card button[type="submit"]');
    await act(async () => {
      submitBtn.click();
    });

    expect(container.textContent).toContain('Organic Greek Yogurt');
    expect(storageService.getInventory().length).toBe(initialCount + 1);

    // Search filter works
    const searchInput = container.querySelector('input[type="search"]');
    await setInputValue(searchInput, 'Greek Yogurt');
    expect(container.textContent).toContain('Showing 1 of');

    // Clear search
    await clickButtonByText('Clear');
    expect(container.textContent).toContain(`Showing ${initialCount + 1} of`);

    // Edit newly added item
    const editBtn = container.querySelector('button[aria-label="Edit Organic Greek Yogurt"]');
    await act(async () => {
      editBtn.click();
    });
    const editQtyInput = container.querySelector('#food-qty-input');
    await setInputValue(editQtyInput, '14');
    const saveEditBtn = container.querySelector('.modal-card button[type="submit"]');
    await act(async () => {
      saveEditBtn.click();
    });
    expect(container.textContent).toContain('14 kg');

    // Verify Dashboard reflects incremented item count
    await clickButtonByText('Dashboard');
    expect(container.textContent).toContain(String(initialCount + 1));

    // Delete the added item
    await clickButtonByText('Inventory Management');
    const deleteBtn = container.querySelector('button[aria-label="Delete Organic Greek Yogurt"]');
    await act(async () => {
      deleteBtn.click();
    });
    await clickButtonByText('Delete Item');
    expect(storageService.getInventory().length).toBe(initialCount);
  });

  it('shows FIFO batches on Expiry Tracker, triggers temp & disconnect alerts on Cold Storage, and displays Reports', async () => {
    await renderApp();

    // Expiry Tracker
    await clickButtonByText('Expiry Tracker');
    expect(container.textContent).toContain('FIFO Rotation Active');
    expect(container.textContent).toContain('FIFO #1 · Use First');

    // Cold Storage Monitoring
    await clickButtonByText('Cold Storage Monitoring');
    expect(container.textContent).toContain('Simulated Sensor Data Active (Not Real ESP32 Hardware)');

    // Trigger High Temp Spike and verify alert
    await clickButtonByText('Simulate High Temp Spike');
    expect(container.textContent).toContain('Active Temperature Alert');

    // Trigger Disconnection and verify alert
    await clickButtonByText('Simulate Disconnect');
    expect(container.textContent).toContain('ESP32 Sensor Disconnected');

    // Notifications page reflects temp & sensor alerts
    await clickButtonByText('Notifications');
    expect(container.textContent).toContain('High Temperature Warning');
    expect(container.textContent).toContain('ESP32 Sensor Disconnected');

    // Reports page displays Inventory Usage, Expired Items, Daily & Weekly summaries
    await clickButtonByText('Reports');
    expect(container.textContent).toContain('Daily & Weekly Inventory Summaries');
    expect(container.textContent).toContain('Inventory Usage');
    expect(container.textContent).toContain('Expired Items');
    await clickButtonByText('Daily Summary');
    expect(container.textContent).toContain("Today's Usage Logs");
  });

  it('supports kitchen usage logging, custom temp thresholds, notification read/dismiss, mobile sidebar, and Reset Demo', async () => {
    await renderApp();

    // Mobile sidebar open/close button
    const menuBtn = container.querySelector('button[aria-label="Open navigation menu"]');
    await act(async () => {
      menuBtn.click();
    });
    expect(container.querySelector('.sidebar.open')).not.toBeNull();
    await act(async () => {
      container.querySelector('.sidebar-backdrop').click();
    });
    expect(container.querySelector('.sidebar.open')).toBeNull();

    // Auto-calculated use-by date preview inside Add Food modal
    await clickButtonByText('Add Food Item');
    const shelfInput = container.querySelector('#shelf-life-input');
    const purchaseInput = container.querySelector('#purchase-date-input');
    await setInputValue(purchaseInput, '2026-12-21');
    await setInputValue(shelfInput, '10');
    expect(container.querySelector('.computed-preview-box').textContent).toContain('Dec 31, 2026');
    await clickButtonByText('Cancel');

    // Consume stock from Inventory and confirm it updates Reports
    await clickButtonByText('Use');
    await setInputValue(container.querySelector('#consume-amount-input'), '1');
    await setInputValue(container.querySelector('#consume-reason-input'), 'Hostel soup prep');
    await clickButtonByText('Log Usage');

    await clickButtonByText('Reports');
    expect(container.textContent).toContain('Hostel soup prep');

    // Configure custom temperature threshold on Cold Storage Monitoring
    await clickButtonByText('Cold Storage Monitoring');
    await setInputValue(container.querySelector('#max-temp-input'), '2.5');
    await clickButtonByText('Save Warning Thresholds');
    expect(container.textContent).toContain('exceeds upper warning limit (2.5°C)');

    // Mark all notifications read on Notifications page
    await clickButtonByText('Notifications');
    await clickButtonByText('Mark All Read');
    expect(container.textContent).toContain('0 unread');

    // Reset Demo Data restores clean state
    await clickButtonByText('Reset Demo');
    await clickButtonByText('Cold Storage Monitoring');
    expect(container.querySelector('#max-temp-input').value).toBe('5');
  });
});

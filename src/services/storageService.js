import { DEFAULT_SENSOR_SETTINGS } from '../constants/foodData.js';
import { createSeedData } from '../utils/seedData.js';
import { isFirebaseConfigured } from './firebaseConfig.js';

const STORAGE_KEYS = {
  INITIALIZED: 'scs_v1_initialized',
  INVENTORY: 'scs_v1_inventory',
  LOGS: 'scs_v1_activity_logs',
  NOTIFICATIONS: 'scs_v1_notifications',
  SETTINGS: 'scs_v1_sensor_settings',
  SENSOR_HISTORY: 'scs_v1_sensor_history',
};

function safeReadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Storage service currently backed by localStorage.
 * Designed as a clean repository boundary so Phase 2 can swap in Firebase Firestore
 * without changing UI components.
 */
export const storageService = {
  getBackendMode() {
    return isFirebaseConfigured() ? 'firebase' : 'localStorage';
  },

  ensureInitialized() {
    const alreadyInit = window.localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!alreadyInit) {
      const seed = createSeedData();
      safeWriteJSON(STORAGE_KEYS.INVENTORY, seed.inventory);
      safeWriteJSON(STORAGE_KEYS.LOGS, seed.activityLogs);
      safeWriteJSON(STORAGE_KEYS.SENSOR_HISTORY, seed.sensorHistory);
      safeWriteJSON(STORAGE_KEYS.SETTINGS, DEFAULT_SENSOR_SETTINGS);
      safeWriteJSON(STORAGE_KEYS.NOTIFICATIONS, []);
      window.localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    }
  },

  getInventory() {
    this.ensureInitialized();
    return safeReadJSON(STORAGE_KEYS.INVENTORY, []);
  },

  saveInventory(items) {
    return safeWriteJSON(STORAGE_KEYS.INVENTORY, items);
  },

  getActivityLogs() {
    this.ensureInitialized();
    return safeReadJSON(STORAGE_KEYS.LOGS, []);
  },

  saveActivityLogs(logs) {
    return safeWriteJSON(STORAGE_KEYS.LOGS, logs);
  },

  getNotifications() {
    this.ensureInitialized();
    return safeReadJSON(STORAGE_KEYS.NOTIFICATIONS, []);
  },

  saveNotifications(notifications) {
    return safeWriteJSON(STORAGE_KEYS.NOTIFICATIONS, notifications);
  },

  getSensorSettings() {
    this.ensureInitialized();
    const saved = safeReadJSON(STORAGE_KEYS.SETTINGS, {});
    return {
      ...DEFAULT_SENSOR_SETTINGS,
      ...saved,
    };
  },

  saveSensorSettings(settings) {
    return safeWriteJSON(STORAGE_KEYS.SETTINGS, settings);
  },

  getSensorHistory() {
    this.ensureInitialized();
    return safeReadJSON(STORAGE_KEYS.SENSOR_HISTORY, []);
  },

  saveSensorHistory(history) {
    // Keep up to 48 recent readings to prevent unbounded localStorage growth
    const trimmed = Array.isArray(history) ? history.slice(-48) : [];
    return safeWriteJSON(STORAGE_KEYS.SENSOR_HISTORY, trimmed);
  },

  resetToDemoData() {
    const seed = createSeedData();
    safeWriteJSON(STORAGE_KEYS.INVENTORY, seed.inventory);
    safeWriteJSON(STORAGE_KEYS.LOGS, seed.activityLogs);
    safeWriteJSON(STORAGE_KEYS.SENSOR_HISTORY, seed.sensorHistory);
    safeWriteJSON(STORAGE_KEYS.SETTINGS, DEFAULT_SENSOR_SETTINGS);
    safeWriteJSON(STORAGE_KEYS.NOTIFICATIONS, []);
    window.localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    return seed;
  },
};

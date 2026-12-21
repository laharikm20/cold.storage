/**
 * Shared domain constants for Smart Cold Storage & Intelligent Food Inventory Management System.
 * Keeps categories, units, storage locations, and default thresholds centralized and easy to extend.
 */

export const FOOD_CATEGORIES = [
  'Dairy',
  'Meat & Poultry',
  'Seafood',
  'Vegetables',
  'Fruits',
  'Cooked / Prepared',
  'Beverages',
  'Dry & Condiments',
];

export const MEASUREMENT_UNITS = [
  'kg',
  'g',
  'L',
  'mL',
  'pcs',
  'packs',
  'trays',
  'boxes',
];

export const STORAGE_LOCATIONS = [
  'Walk-in Chiller (2–4°C)',
  'Dairy & Produce Cooler (3–5°C)',
  'Prep Line Fridge (2–4°C)',
  'Deep Freezer (-18°C)',
  'Cold Dry Pantry (10–14°C)',
];

/**
 * Suggested default shelf-life (in days) per category to help kitchen staff enter items quickly,
 * while still allowing any custom shelf-life value.
 */
export const CATEGORY_SHELF_LIFE_HINTS = {
  Dairy: 7,
  'Meat & Poultry': 4,
  Seafood: 3,
  Vegetables: 6,
  Fruits: 7,
  'Cooked / Prepared': 3,
  Beverages: 21,
  'Dry & Condiments': 45,
};

export const EXPIRY_THRESHOLDS = {
  URGENT_MAX_DAYS: 2,
  USE_SOON_MAX_DAYS: 5,
};

export const DEFAULT_SENSOR_SETTINGS = {
  deviceId: 'ESP32-COLD-01',
  locationLabel: 'Main Walk-in Chiller (Zone A)',
  minTempWarning: 1.0,
  maxTempWarning: 5.0,
  maxHumidityWarning: 90,
  pollIntervalSeconds: 5,
  // 'simulated' | 'disconnected' | 'esp32'
  // Currently defaults to 'simulated' until Phase 2 ESP32 + Firebase hardware integration.
  connectionMode: 'simulated',
  esp32EndpointUrl: '',
  useFirebaseStream: false,
};

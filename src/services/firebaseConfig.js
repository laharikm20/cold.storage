/**
 * Firebase Integration Placeholder (Phase 2)
 * -----------------------------------------------------------------------------
 * Currently the application persists all inventory, logs, settings, and alerts
 * in browser localStorage via storageService.js.
 *
 * When ready for Phase 2 Firebase + ESP32 integration:
 * 1. Install `firebase` (`npm install firebase`).
 * 2. Populate `firebaseConfig` below with your Firebase project credentials.
 * 3. Initialize Firestore (for inventory/usage/notifications) and/or
 *    Firebase Realtime Database (for live ESP32 DHT22/DS18B20 telemetry).
 * 4. Update `storageService.js` and `sensorService.js` to sync with Firebase.
 */

export const firebaseConfig = {
  apiKey: import.meta.env?.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN || '',
  databaseURL: import.meta.env?.VITE_FIREBASE_DATABASE_URL || '',
  projectId: import.meta.env?.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env?.VITE_FIREBASE_APP_ID || '',
};

/**
 * Returns true once valid Firebase credentials are provided in Phase 2.
 */
export function isFirebaseConfigured() {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
}

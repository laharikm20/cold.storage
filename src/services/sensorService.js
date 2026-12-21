/**
 * Sensor Service (ESP32 & Simulation Adapter)
 * -----------------------------------------------------------------------------
 * Clearly distinguishes simulated telemetry from real ESP32 hardware readings.
 *
 * Phase 2 Integration Hook:
 * - Replace `fetchLiveEsp32Reading` with HTTP polling (`fetch(settings.esp32EndpointUrl)`)
 *   or a Firebase Realtime Database `onValue(...)` subscription.
 * - Real hardware readings must return `source: 'esp32'`.
 * - Simulated demo readings always return `source: 'simulated'`.
 */

export const SENSOR_SOURCE = {
  SIMULATED: 'simulated',
  ESP32: 'esp32',
  DISCONNECTED: 'disconnected',
};

/**
 * Generates a realistic simulated cold-room sensor point.
 * `simulationScenario` can be 'normal' or 'high_temp' for testing warning thresholds.
 */
export function createSimulatedReading(previousPoint, simulationScenario = 'normal') {
  const prevTemp = typeof previousPoint?.temperature === 'number' ? previousPoint.temperature : 3.2;
  const prevHum = typeof previousPoint?.humidity === 'number' ? previousPoint.humidity : 81;

  let nextTemp;
  let nextHumidity;

  if (simulationScenario === 'high_temp') {
    // Gradually drift up into a realistic door-open / chiller fault warm range (6.8°C - 9.4°C)
    const targetTemp = 7.6 + (Math.random() - 0.5) * 1.4;
    nextTemp = prevTemp < 6.2 ? prevTemp + 2.2 : prevTemp + (targetTemp - prevTemp) * 0.5;
    nextHumidity = Math.min(94, Math.max(68, prevHum + (Math.random() - 0.4) * 2.5));
  } else {
    // Healthy walk-in cold storage stays around 2.5°C - 3.9°C
    const targetTemp = 3.2 + (Math.random() - 0.5) * 0.9;
    nextTemp = prevTemp > 5.0 ? prevTemp - 1.6 : prevTemp + (targetTemp - prevTemp) * 0.45;
    nextHumidity = Math.min(86, Math.max(75, prevHum + (Math.random() - 0.5) * 2.0));
  }

  return {
    id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    temperature: Number(nextTemp.toFixed(1)),
    humidity: Number(nextHumidity.toFixed(0)),
    source: SENSOR_SOURCE.SIMULATED,
    scenario: simulationScenario,
  };
}

/**
 * Phase 2 stub for fetching real ESP32 hardware data.
 * Without a connected ESP32 backend/endpoint, this explicitly reports disconnected
 * instead of faking hardware status.
 */
export async function fetchEsp32HardwareReading(settings) {
  if (!settings?.esp32EndpointUrl && !settings?.useFirebaseStream) {
    return {
      connected: false,
      error: 'No ESP32 endpoint or Firebase Realtime DB stream configured yet.',
      reading: null,
    };
  }

  if (settings.esp32EndpointUrl) {
    try {
      const response = await fetch(settings.esp32EndpointUrl, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (typeof data.temperature !== 'number' || typeof data.humidity !== 'number') {
        throw new Error('Invalid ESP32 JSON payload (expected numeric temperature & humidity)');
      }
      return {
        connected: true,
        error: null,
        reading: {
          id: `esp32-${Date.now()}`,
          timestamp: data.timestamp || new Date().toISOString(),
          temperature: Number(data.temperature.toFixed(1)),
          humidity: Number(data.humidity.toFixed(0)),
          source: SENSOR_SOURCE.ESP32,
        },
      };
    } catch (err) {
      return {
        connected: false,
        error: err.message || 'Failed to reach ESP32 endpoint',
        reading: null,
      };
    }
  }

  return {
    connected: false,
    error: 'Firebase Realtime DB stream awaits Phase 2 configuration.',
    reading: null,
  };
}

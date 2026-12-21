import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Droplets,
  Flame,
  Info,
  Pause,
  Play,
  RefreshCw,
  Save,
  Thermometer,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { SENSOR_SOURCE } from '../services/sensorService.js';
import { formatTimestamp } from '../utils/dateUtils.js';
import { TemperatureChart } from '../components/charts/TemperatureChart.jsx';

export function ColdStoragePage() {
  const {
    sensorSettings,
    sensorHistory,
    currentSensorState,
    activeTempAlert,
    simulationScenario,
    isSimulationPaused,
    setIsSimulationPaused,
    updateSensorSettings,
    stepSensorTelemetry,
    triggerSimulationSpike,
  } = useApp();

  const [minTemp, setMinTemp] = useState(String(sensorSettings.minTempWarning));
  const [maxTemp, setMaxTemp] = useState(String(sensorSettings.maxTempWarning));
  const [maxHum, setMaxHum] = useState(String(sensorSettings.maxHumidityWarning));
  const [locationLabel, setLocationLabel] = useState(sensorSettings.locationLabel);
  const [deviceId, setDeviceId] = useState(sensorSettings.deviceId);
  const [endpointUrl, setEndpointUrl] = useState(sensorSettings.esp32EndpointUrl || '');
  const [thresholdError, setThresholdError] = useState('');

  useEffect(() => {
    setMinTemp(String(sensorSettings.minTempWarning));
    setMaxTemp(String(sensorSettings.maxTempWarning));
    setMaxHum(String(sensorSettings.maxHumidityWarning));
    setLocationLabel(sensorSettings.locationLabel);
    setDeviceId(sensorSettings.deviceId);
    setEndpointUrl(sensorSettings.esp32EndpointUrl || '');
  }, [sensorSettings]);

  const handleSaveThresholds = (e) => {
    e.preventDefault();
    const minVal = Number(minTemp);
    const maxVal = Number(maxTemp);
    const humVal = Number(maxHum);

    if (Number.isNaN(minVal) || Number.isNaN(maxVal) || minVal >= maxVal) {
      setThresholdError('Minimum temperature must be strictly lower than maximum temperature.');
      return;
    }
    if (Number.isNaN(humVal) || humVal < 10 || humVal > 100) {
      setThresholdError('Maximum humidity warning must be between 10% and 100%.');
      return;
    }

    setThresholdError('');
    updateSensorSettings({
      minTempWarning: minVal,
      maxTempWarning: maxVal,
      maxHumidityWarning: humVal,
      locationLabel: locationLabel.trim() || 'Main Walk-in Chiller',
    });
  };

  const handleSaveHardwareConfig = (e) => {
    e.preventDefault();
    updateSensorSettings({
      deviceId: deviceId.trim() || 'ESP32-COLD-01',
      esp32EndpointUrl: endpointUrl.trim(),
    });
  };

  const recentPoints = [...sensorHistory].reverse().slice(0, 8);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Explicit Data Origin Clarity Banner */}
      {currentSensorState.isSimulated && (
        <div className="notice-banner sim" style={{ marginBottom: 0 }}>
          <div className="notice-banner-left">
            <Info size={19} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Simulated Sensor Data Active (Not Real ESP32 Hardware):</strong> No physical
              ESP32 sensor is currently connected. Temperature and humidity readings below are
              locally simulated for demonstration and threshold testing.
            </div>
          </div>
          <span className="badge badge-sim">SIMULATED STREAM</span>
        </div>
      )}

      {currentSensorState.mode === SENSOR_SOURCE.DISCONNECTED && (
        <div className="notice-banner danger" style={{ marginBottom: 0 }}>
          <div className="notice-banner-left">
            <WifiOff size={19} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>ESP32 Sensor Disconnected:</strong> Live telemetry is offline. Check ESP32
              connectivity or switch back to Simulated Demo Mode below.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => updateSensorSettings({ connectionMode: SENSOR_SOURCE.SIMULATED })}
          >
            Enable Demo Simulation
          </button>
        </div>
      )}

      {currentSensorState.mode === SENSOR_SOURCE.ESP32 && !currentSensorState.isConnected && (
        <div className="notice-banner danger" style={{ marginBottom: 0 }}>
          <div className="notice-banner-left">
            <WifiOff size={19} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>ESP32 Hardware Not Connected:</strong> {currentSensorState.error}{' '}
              Simulated fallback is disabled in hardware mode so non-hardware numbers are never
              mistaken for live readings.
            </div>
          </div>
          <button
            type="button"
            className="btn btn-beige btn-sm"
            onClick={() => updateSensorSettings({ connectionMode: SENSOR_SOURCE.SIMULATED })}
          >
            Switch to Demo Simulation
          </button>
        </div>
      )}

      {activeTempAlert && (
        <div className="notice-banner danger" style={{ marginBottom: 0 }}>
          <div className="notice-banner-left">
            <AlertTriangle size={19} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Active Temperature Alert:</strong> {activeTempAlert.message}
            </div>
          </div>
          <span className="badge badge-urgent">ALERT TRIGGERED</span>
        </div>
      )}

      {/* Telemetry Stat Row */}
      <section className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="stat-card">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Current Temperature</div>
              <div className="stat-value tabular-nums">
                {typeof currentSensorState.temperature === 'number'
                  ? `${currentSensorState.temperature}°C`
                  : 'No Reading'}
              </div>
            </div>
            <div className={`stat-icon ${activeTempAlert ? 'urgent' : ''}`}>
              <Thermometer size={20} />
            </div>
          </div>
          <div className="stat-footer">
            <span>
              Safe target: {sensorSettings.minTempWarning}°C – {sensorSettings.maxTempWarning}°C
            </span>
            {currentSensorState.isSimulated ? (
              <span className="badge badge-sim">Simulated</span>
            ) : currentSensorState.isConnected ? (
              <span className="badge badge-live">Live ESP32</span>
            ) : (
              <span className="badge badge-urgent">Offline</span>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">Current Humidity</div>
              <div className="stat-value tabular-nums">
                {typeof currentSensorState.humidity === 'number'
                  ? `${currentSensorState.humidity}%`
                  : 'No Reading'}
              </div>
            </div>
            <div className="stat-icon beige">
              <Droplets size={20} />
            </div>
          </div>
          <div className="stat-footer">
            <span>Max threshold: {sensorSettings.maxHumidityWarning}% RH</span>
            {currentSensorState.isSimulated ? (
              <span className="badge badge-sim">Simulated</span>
            ) : currentSensorState.isConnected ? (
              <span className="badge badge-live">Live ESP32</span>
            ) : (
              <span className="badge badge-urgent">Offline</span>
            )}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <div>
              <div className="stat-label">ESP32 Connection Status</div>
              <div className="stat-value" style={{ fontSize: '20px' }}>
                {currentSensorState.isConnected
                  ? 'Connected'
                  : currentSensorState.isSimulated
                  ? 'Simulated'
                  : 'Disconnected'}
              </div>
            </div>
            <div
              className={`stat-icon ${
                currentSensorState.isConnected ? '' : currentSensorState.isSimulated ? 'beige' : 'urgent'
              }`}
            >
              {currentSensorState.isConnected ? <Wifi size={20} /> : <Cpu size={20} />}
            </div>
          </div>
          <div className="stat-footer">
            <span>
              Node: <strong>{sensorSettings.deviceId}</strong>
            </span>
            <span className="badge badge-beige">
              {currentSensorState.timestamp ? formatTimestamp(currentSensorState.timestamp) : 'No ping'}
            </span>
          </div>
        </div>
      </section>

      {/* Temperature History Chart + Simulation Controls */}
      <section className="grid-2-asymmetric">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Temperature History ({sensorSettings.locationLabel})</h2>
              <p className="card-desc">
                Recent cold room readings compared against configured warning limits
              </p>
            </div>
            <span className={`badge ${currentSensorState.isSimulated ? 'badge-sim' : 'badge-live'}`}>
              {currentSensorState.isSimulated ? 'Simulated History' : 'Hardware Telemetry'}
            </span>
          </div>

          <TemperatureChart
            history={sensorHistory}
            minWarning={sensorSettings.minTempWarning}
            maxWarning={sensorSettings.maxTempWarning}
          />
        </div>

        {/* Interactive Demo & Sensor Controls */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 className="card-title">Sensor Mode & Demo Test Controls</h3>
            <p className="card-desc">
              Test temperature warnings & disconnect alerts before connecting physical ESP32 hardware
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Active Telemetry Source
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${
                  sensorSettings.connectionMode === SENSOR_SOURCE.SIMULATED
                    ? 'btn-primary'
                    : 'btn-secondary'
                }`}
                onClick={() => updateSensorSettings({ connectionMode: SENSOR_SOURCE.SIMULATED })}
              >
                <Activity size={14} />
                <span>Simulated Demo</span>
              </button>

              <button
                type="button"
                className={`btn btn-sm ${
                  sensorSettings.connectionMode === SENSOR_SOURCE.DISCONNECTED
                    ? 'btn-danger'
                    : 'btn-secondary'
                }`}
                onClick={() => updateSensorSettings({ connectionMode: SENSOR_SOURCE.DISCONNECTED })}
              >
                <WifiOff size={14} />
                <span>Simulate Disconnect</span>
              </button>

              <button
                type="button"
                className={`btn btn-sm ${
                  sensorSettings.connectionMode === SENSOR_SOURCE.ESP32
                    ? 'btn-primary'
                    : 'btn-secondary'
                }`}
                onClick={() => updateSensorSettings({ connectionMode: SENSOR_SOURCE.ESP32 })}
              >
                <Cpu size={14} />
                <span>ESP32 Hardware Mode</span>
              </button>
            </div>
          </div>

          <div
            className="card-beige"
            style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}
          >
            <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--forest-900)' }}>
              Demo Simulation Scenarios (Clearly Marked Simulated)
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${
                  simulationScenario === 'normal' ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => triggerSimulationSpike('normal')}
              >
                <Thermometer size={14} />
                <span>Normal Chiller (2–4°C)</span>
              </button>

              <button
                type="button"
                className={`btn btn-sm ${
                  simulationScenario === 'high_temp' ? 'btn-warning' : 'btn-secondary'
                }`}
                onClick={() => triggerSimulationSpike('high_temp')}
              >
                <Flame size={14} />
                <span>Simulate High Temp Spike</span>
              </button>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '2px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => stepSensorTelemetry()}
                disabled={sensorSettings.connectionMode === SENSOR_SOURCE.DISCONNECTED}
              >
                <RefreshCw size={14} />
                <span>Sample Reading Now</span>
              </button>

              {sensorSettings.connectionMode === SENSOR_SOURCE.SIMULATED && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsSimulationPaused((p) => !p)}
                >
                  {isSimulationPaused ? <Play size={14} /> : <Pause size={14} />}
                  <span>{isSimulationPaused ? 'Resume Auto-Tick' : 'Pause Auto-Tick'}</span>
                </button>
              )}
            </div>
          </div>

          <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
            Note: In <strong>ESP32 Hardware Mode</strong>, the dashboard only displays real data
            returned by your configured ESP32 endpoint or Firebase Realtime DB stream.
          </div>
        </div>
      </section>

      {/* Configurable Warnings + Phase 2 ESP32 Setup */}
      <section className="grid-2">
        <form className="card" onSubmit={handleSaveThresholds}>
          <div className="card-header">
            <div>
              <h3 className="card-title">Configurable Temperature Warnings</h3>
              <p className="card-desc">
                Alerts trigger automatically when cold storage drifts outside safe kitchen thresholds
              </p>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label" htmlFor="location-label-input">
                Monitored Cold Storage Unit Name
              </label>
              <input
                id="location-label-input"
                className="input"
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="min-temp-input">
                Min Temperature Warning (°C)
              </label>
              <input
                id="min-temp-input"
                className="input"
                type="number"
                step="0.5"
                value={minTemp}
                onChange={(e) => setMinTemp(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="max-temp-input">
                Max Temperature Warning (°C)
              </label>
              <input
                id="max-temp-input"
                className="input"
                type="number"
                step="0.5"
                value={maxTemp}
                onChange={(e) => setMaxTemp(e.target.value)}
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="max-humidity-input">
                Max Humidity Alert Threshold (% RH)
              </label>
              <input
                id="max-humidity-input"
                className="input"
                type="number"
                min="10"
                max="100"
                value={maxHum}
                onChange={(e) => setMaxHum(e.target.value)}
              />
            </div>

            {thresholdError && (
              <div className="form-group full">
                <span className="form-error">{thresholdError}</span>
              </div>
            )}
          </div>

          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Save size={15} />
              <span>Save Warning Thresholds</span>
            </button>
          </div>
        </form>

        {/* Phase 2 ESP32 & Firebase Hardware Readiness */}
        <form className="card" onSubmit={handleSaveHardwareConfig}>
          <div className="card-header">
            <div>
              <h3 className="card-title">ESP32 & Firebase Integration (Phase 2 Ready)</h3>
              <p className="card-desc">
                Configure your ESP32 sensor endpoint when physical hardware is ready
              </p>
            </div>
            <span className="badge badge-beige">Phase 2 Hook</span>
          </div>

          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label" htmlFor="esp32-device-id">
                ESP32 Device Identifier
              </label>
              <input
                id="esp32-device-id"
                className="input"
                type="text"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="esp32-endpoint-url">
                ESP32 Local JSON / API Endpoint (Optional)
              </label>
              <input
                id="esp32-endpoint-url"
                className="input"
                type="url"
                placeholder="e.g., http://192.168.1.50/api/sensor"
                value={endpointUrl}
                onChange={(e) => setEndpointUrl(e.target.value)}
              />
              <span className="form-hint">
                Expected JSON format: {'{ "temperature": 3.4, "humidity": 80 }'}
              </span>
            </div>
          </div>

          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-secondary">
              <Save size={15} />
              <span>Save ESP32 Config</span>
            </button>
          </div>
        </form>
      </section>

      {/* Recent Telemetry Log Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Recent Sensor Readings Log</h3>
            <p className="card-desc">Latest 8 recorded points with explicit data source labels</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Temperature</th>
                <th>Humidity</th>
                <th>Condition</th>
                <th>Data Source</th>
              </tr>
            </thead>
            <tbody>
              {recentPoints.map((pt) => {
                const isHigh = pt.temperature > sensorSettings.maxTempWarning;
                const isLow = pt.temperature < sensorSettings.minTempWarning;
                return (
                  <tr key={pt.id}>
                    <td className="tabular-nums">{formatTimestamp(pt.timestamp)}</td>
                    <td className="tabular-nums">
                      <strong>{pt.temperature}°C</strong>
                    </td>
                    <td className="tabular-nums">{pt.humidity}%</td>
                    <td>
                      {isHigh ? (
                        <span className="badge badge-urgent">High Temp Warning</span>
                      ) : isLow ? (
                        <span className="badge badge-soon">Low Temp Warning</span>
                      ) : (
                        <span className="badge badge-fresh">Optimal</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          pt.source === SENSOR_SOURCE.ESP32 ? 'badge-live' : 'badge-sim'
                        }`}
                      >
                        {pt.source === SENSOR_SOURCE.ESP32 ? 'ESP32 Hardware' : 'Simulated Demo'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  annotateFIFOBatches,
  calculateUseByDate,
  formatRemainingDaysLabel,
  getTodayISO,
} from '../utils/dateUtils.js';
import { storageService } from '../services/storageService.js';
import {
  SENSOR_SOURCE,
  createSimulatedReading,
  fetchEsp32HardwareReading,
} from '../services/sensorService.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [activePage, setActivePage] = useState('dashboard');
  const [inventory, setInventory] = useState(() => storageService.getInventory());
  const [activityLogs, setActivityLogs] = useState(() => storageService.getActivityLogs());
  const [sensorSettings, setSensorSettings] = useState(() => storageService.getSensorSettings());
  const [sensorHistory, setSensorHistory] = useState(() => storageService.getSensorHistory());
  const [storedNotifications, setStoredNotifications] = useState(() =>
    storageService.getNotifications()
  );

  const [simulationScenario, setSimulationScenario] = useState('normal');
  const [isSimulationPaused, setIsSimulationPaused] = useState(false);
  const [esp32Status, setEsp32Status] = useState({
    connected: false,
    error: null,
    lastCheckedAt: null,
  });

  // Triggered when user clicks "+ Add Food Item" from Header or Dashboard
  const [addItemModalTrigger, setAddItemModalTrigger] = useState(0);
  const [toasts, setToasts] = useState([]);

  // Persist changes automatically
  useEffect(() => {
    storageService.saveInventory(inventory);
  }, [inventory]);

  useEffect(() => {
    storageService.saveActivityLogs(activityLogs);
  }, [activityLogs]);

  useEffect(() => {
    storageService.saveSensorSettings(sensorSettings);
  }, [sensorSettings]);

  useEffect(() => {
    storageService.saveSensorHistory(sensorHistory);
  }, [sensorHistory]);

  useEffect(() => {
    storageService.saveNotifications(storedNotifications);
  }, [storedNotifications]);

  const showToast = useCallback((message, variant = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Derived FIFO-annotated inventory
  const enrichedInventory = useMemo(() => annotateFIFOBatches(inventory), [inventory]);

  // Synchronize expiry notifications against current inventory batches
  useEffect(() => {
    setStoredNotifications((prev) => {
      const existingByKey = new Map(prev.map((n) => [n.dedupeKey, n]));
      const nonExpiry = prev.filter((n) => n.category !== 'expiry');
      const syncedExpiry = [];

      for (const item of enrichedInventory) {
        if (
          item.status === 'Expired' ||
          item.status === 'Urgent' ||
          item.status === 'Use Soon'
        ) {
          const dedupeKey = `expiry:${item.id}:${item.status}:${item.useByDate}`;
          const existing = existingByKey.get(dedupeKey);

          let severity = 'warning';
          let title = `Use Soon: ${item.name}`;
          if (item.status === 'Expired') {
            severity = 'critical';
            title = `Expired Batch: ${item.name}`;
          } else if (item.status === 'Urgent') {
            severity = 'critical';
            title = `Urgent Expiry: ${item.name}`;
          }

          const message = `${item.quantity} ${item.unit} in ${item.storageLocation} (${formatRemainingDaysLabel(
            item.remainingDays
          )}).${item.isFifoNext && item.fifoBatchCount > 1 ? ' FIFO Priority #1 — use first.' : ''}`;

          if (existing) {
            syncedExpiry.push({
              ...existing,
              title,
              message,
              severity,
            });
          } else {
            syncedExpiry.push({
              id: `notif-${dedupeKey}`,
              dedupeKey,
              category: 'expiry',
              severity,
              title,
              message,
              timestamp: new Date().toISOString(),
              read: false,
              dismissed: false,
              targetPage: 'expiry',
              itemId: item.id,
            });
          }
        }
      }

      const merged = [...nonExpiry, ...syncedExpiry].sort((a, b) =>
        b.timestamp.localeCompare(a.timestamp)
      );
      return merged;
    });
  }, [enrichedInventory]);

  // Helper to push temperature or sensor alert without endless duplicate spam
  const pushAlert = useCallback((alertPayload) => {
    setStoredNotifications((prev) => {
      const latestSame = prev.find(
        (n) => n.dedupeKey === alertPayload.dedupeKey && !n.dismissed
      );
      // Avoid creating duplicate unread identical episode alerts within 2 minutes
      if (latestSame) {
        const ageMs = Date.now() - new Date(latestSame.timestamp).getTime();
        if (!latestSame.read || ageMs < 120000) {
          return prev;
        }
      }
      const nextAlert = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        read: false,
        dismissed: false,
        ...alertPayload,
      };
      return [nextAlert, ...prev].slice(0, 80);
    });
  }, []);

  // Evaluate temperature & humidity thresholds on a new reading
  const evaluateReadingAlerts = useCallback(
    (reading) => {
      if (!reading || typeof reading.temperature !== 'number') return;

      const sourceLabel =
        reading.source === SENSOR_SOURCE.ESP32 ? 'ESP32 Hardware' : 'Simulated Sensor';

      if (reading.temperature > sensorSettings.maxTempWarning) {
        pushAlert({
          dedupeKey: `temp-high:${reading.source}`,
          category: 'temperature',
          severity: 'critical',
          title: `High Temperature Warning (${reading.temperature}°C)`,
          message: `${sensorSettings.locationLabel} exceeded max limit of ${sensorSettings.maxTempWarning}°C (${sourceLabel}). Inspect chiller door seal & compressor.`,
          targetPage: 'monitoring',
        });
      } else if (reading.temperature < sensorSettings.minTempWarning) {
        pushAlert({
          dedupeKey: `temp-low:${reading.source}`,
          category: 'temperature',
          severity: 'warning',
          title: `Low Temperature Warning (${reading.temperature}°C)`,
          message: `${sensorSettings.locationLabel} dropped below min threshold of ${sensorSettings.minTempWarning}°C (${sourceLabel}). Risk of freeze damage to produce.`,
          targetPage: 'monitoring',
        });
      }
    },
    [pushAlert, sensorSettings]
  );

  // Track previous connection state and last evaluated reading ID
  const prevDisconnectRef = useRef(false);
  const lastEvaluatedReadingIdRef = useRef(
    sensorHistory[sensorHistory.length - 1]?.id || null
  );

  // Evaluate temperature/humidity alerts whenever a new reading is appended
  useEffect(() => {
    const latest = sensorHistory[sensorHistory.length - 1];
    if (latest && latest.id !== lastEvaluatedReadingIdRef.current) {
      lastEvaluatedReadingIdRef.current = latest.id;
      evaluateReadingAlerts(latest);
    }
  }, [evaluateReadingAlerts, sensorHistory]);

  // Generate or fetch telemetry on interval
  const stepSensorTelemetry = useCallback(
    async (forcedScenario) => {
      const scenario = forcedScenario || simulationScenario;

      if (sensorSettings.connectionMode === SENSOR_SOURCE.DISCONNECTED) {
        if (!prevDisconnectRef.current) {
          prevDisconnectRef.current = true;
          pushAlert({
            dedupeKey: 'sensor-disconnected',
            category: 'sensor',
            severity: 'critical',
            title: `ESP32 Sensor Disconnected (${sensorSettings.deviceId})`,
            message: `No telemetry received from ${sensorSettings.locationLabel}. Check Wi-Fi, ESP32 power, or switch to Simulated Mode for demo testing.`,
            targetPage: 'monitoring',
          });
        }
        return null;
      }

      if (sensorSettings.connectionMode === SENSOR_SOURCE.ESP32) {
        const result = await fetchEsp32HardwareReading(sensorSettings);
        setEsp32Status({
          connected: result.connected,
          error: result.error,
          lastCheckedAt: new Date().toISOString(),
        });

        if (!result.connected || !result.reading) {
          if (!prevDisconnectRef.current) {
            prevDisconnectRef.current = true;
            pushAlert({
              dedupeKey: 'sensor-esp32-unreachable',
              category: 'sensor',
              severity: 'critical',
              title: `ESP32 Hardware Unreachable (${sensorSettings.deviceId})`,
              message: result.error || 'Unable to read live ESP32 sensor stream.',
              targetPage: 'monitoring',
            });
          }
          return null;
        }

        prevDisconnectRef.current = false;
        setSensorHistory((prev) => [...prev.slice(-47), result.reading]);
        return result.reading;
      }

      // Simulated mode
      prevDisconnectRef.current = false;
      setSensorHistory((prev) => {
        const last = prev[prev.length - 1];
        const nextReading = createSimulatedReading(last, scenario);
        return [...prev.slice(-47), nextReading];
      });
      return null;
    },
    [pushAlert, sensorSettings, simulationScenario]
  );

  // Automatic telemetry ticker
  useEffect(() => {
    if (sensorSettings.connectionMode === SENSOR_SOURCE.DISCONNECTED) {
      if (!prevDisconnectRef.current) {
        prevDisconnectRef.current = true;
        pushAlert({
          dedupeKey: 'sensor-disconnected',
          category: 'sensor',
          severity: 'critical',
          title: `ESP32 Sensor Disconnected (${sensorSettings.deviceId})`,
          message: `No live sensor signal from ${sensorSettings.locationLabel}. Check device connection or enable Demo Simulation.`,
          targetPage: 'monitoring',
        });
      }
      return undefined;
    }

    if (sensorSettings.connectionMode === SENSOR_SOURCE.SIMULATED) {
      prevDisconnectRef.current = false;
      if (isSimulationPaused) {
        return undefined;
      }
    }

    if (sensorSettings.connectionMode === SENSOR_SOURCE.ESP32) {
      stepSensorTelemetry();
    }

    const intervalMs = Math.max(2, Number(sensorSettings.pollIntervalSeconds) || 5) * 1000;
    const timerId = window.setInterval(() => {
      stepSensorTelemetry();
    }, intervalMs);

    return () => window.clearInterval(timerId);
  }, [
    isSimulationPaused,
    pushAlert,
    sensorSettings.connectionMode,
    sensorSettings.deviceId,
    sensorSettings.locationLabel,
    sensorSettings.pollIntervalSeconds,
    stepSensorTelemetry,
  ]);

  // Current active reading (explicitly null when disconnected or unconfigured ESP32)
  const currentSensorState = useMemo(() => {
    if (sensorSettings.connectionMode === SENSOR_SOURCE.DISCONNECTED) {
      return {
        mode: SENSOR_SOURCE.DISCONNECTED,
        isConnected: false,
        isSimulated: false,
        statusLabel: 'Disconnected (Offline)',
        temperature: null,
        humidity: null,
        timestamp: null,
        error: 'Sensor stream manually set to Disconnected.',
      };
    }

    if (sensorSettings.connectionMode === SENSOR_SOURCE.ESP32) {
      const latestHardware = [...sensorHistory]
        .reverse()
        .find((pt) => pt.source === SENSOR_SOURCE.ESP32);
      if (!esp32Status.connected || !latestHardware) {
        return {
          mode: SENSOR_SOURCE.ESP32,
          isConnected: false,
          isSimulated: false,
          statusLabel: 'ESP32 Not Connected',
          temperature: null,
          humidity: null,
          timestamp: esp32Status.lastCheckedAt,
          error: esp32Status.error || 'Waiting for ESP32 endpoint / Firebase Realtime DB setup.',
        };
      }
      return {
        mode: SENSOR_SOURCE.ESP32,
        isConnected: true,
        isSimulated: false,
        statusLabel: 'ESP32 Live Hardware',
        temperature: latestHardware.temperature,
        humidity: latestHardware.humidity,
        timestamp: latestHardware.timestamp,
        error: null,
      };
    }

    const latestSim = [...sensorHistory]
      .reverse()
      .find((pt) => pt.source === SENSOR_SOURCE.SIMULATED) || sensorHistory[sensorHistory.length - 1];

    return {
      mode: SENSOR_SOURCE.SIMULATED,
      isConnected: false,
      isSimulated: true,
      statusLabel: 'Simulated Demo Feed (No ESP32)',
      temperature: latestSim ? latestSim.temperature : null,
      humidity: latestSim ? latestSim.humidity : null,
      timestamp: latestSim ? latestSim.timestamp : null,
      error: null,
    };
  }, [esp32Status, sensorHistory, sensorSettings.connectionMode]);

  const activeTempAlert = useMemo(() => {
    if (typeof currentSensorState.temperature !== 'number') return null;
    if (currentSensorState.temperature > sensorSettings.maxTempWarning) {
      return {
        type: 'high',
        message: `Temperature (${currentSensorState.temperature}°C) exceeds upper warning limit (${sensorSettings.maxTempWarning}°C).`,
      };
    }
    if (currentSensorState.temperature < sensorSettings.minTempWarning) {
      return {
        type: 'low',
        message: `Temperature (${currentSensorState.temperature}°C) is below lower warning limit (${sensorSettings.minTempWarning}°C).`,
      };
    }
    return null;
  }, [currentSensorState.temperature, sensorSettings.maxTempWarning, sensorSettings.minTempWarning]);

  // Inventory CRUD Actions
  const addFoodItem = useCallback(
    (payload) => {
      const shelfLifeDays = Number(payload.shelfLifeDays);
      const quantity = Number(payload.quantity);
      const useByDate = calculateUseByDate(payload.purchaseDate, shelfLifeDays);
      const newItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: payload.name.trim(),
        category: payload.category,
        quantity,
        unit: payload.unit,
        purchaseDate: payload.purchaseDate,
        storageLocation: payload.storageLocation,
        shelfLifeDays,
        useByDate,
        notes: (payload.notes || '').trim(),
        createdAt: new Date().toISOString(),
      };
      setInventory((prev) => [newItem, ...prev]);
      showToast(`Added "${newItem.name}" (${newItem.quantity} ${newItem.unit})`, 'success');
      return newItem;
    },
    [showToast]
  );

  const updateFoodItem = useCallback(
    (id, payload) => {
      const shelfLifeDays = Number(payload.shelfLifeDays);
      const quantity = Number(payload.quantity);
      const useByDate = calculateUseByDate(payload.purchaseDate, shelfLifeDays);
      setInventory((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                name: payload.name.trim(),
                category: payload.category,
                quantity,
                unit: payload.unit,
                purchaseDate: payload.purchaseDate,
                storageLocation: payload.storageLocation,
                shelfLifeDays,
                useByDate,
                notes: (payload.notes || '').trim(),
              }
            : item
        )
      );
      showToast(`Updated "${payload.name.trim()}"`, 'success');
    },
    [showToast]
  );

  const deleteFoodItem = useCallback(
    (id) => {
      const target = inventory.find((i) => i.id === id);
      setInventory((prev) => prev.filter((item) => item.id !== id));
      if (target) {
        showToast(`Deleted "${target.name}" from inventory`);
      }
    },
    [inventory, showToast]
  );

  const consumeFoodItem = useCallback(
    (id, usedQuantity, reason = 'Kitchen preparation') => {
      const target = inventory.find((i) => i.id === id);
      if (!target) return;

      const qtyUsed = Math.min(Number(target.quantity), Number(usedQuantity));
      if (Number.isNaN(qtyUsed) || qtyUsed <= 0) return;

      const remaining = Number((Number(target.quantity) - qtyUsed).toFixed(2));

      setInventory((prev) =>
        remaining <= 0
          ? prev.filter((item) => item.id !== id)
          : prev.map((item) => (item.id === id ? { ...item, quantity: remaining } : item))
      );

      const newLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'used',
        itemId: target.id,
        itemName: target.name,
        category: target.category,
        quantity: qtyUsed,
        unit: target.unit,
        date: getTodayISO(),
        timestamp: new Date().toISOString(),
        reason: reason.trim() || 'Kitchen service',
      };
      setActivityLogs((prev) => [newLog, ...prev]);

      showToast(
        remaining <= 0
          ? `Used all remaining ${qtyUsed} ${target.unit} of "${target.name}"`
          : `Logged ${qtyUsed} ${target.unit} used for "${target.name}" (${remaining} ${target.unit} left)`,
        'success'
      );
    },
    [inventory, showToast]
  );

  const markItemExpired = useCallback(
    (id, reason = 'Expired / Spoiled in storage') => {
      const target = inventory.find((i) => i.id === id);
      if (!target) return;

      setInventory((prev) => prev.filter((item) => item.id !== id));
      const newLog = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'expired',
        itemId: target.id,
        itemName: target.name,
        category: target.category,
        quantity: Number(target.quantity),
        unit: target.unit,
        date: getTodayISO(),
        timestamp: new Date().toISOString(),
        reason: reason.trim() || 'Expired past use-by date',
      };
      setActivityLogs((prev) => [newLog, ...prev]);
      showToast(`Logged "${target.name}" as expired & cleared from active stock`);
    },
    [inventory, showToast]
  );

  // Sensor & Settings Actions
  const updateSensorSettings = useCallback(
    (updates) => {
      setSensorSettings((prev) => ({
        ...prev,
        ...updates,
      }));
      showToast('Cold storage settings saved', 'success');
    },
    [showToast]
  );

  const triggerSimulationSpike = useCallback(
    (scenario) => {
      setSimulationScenario(scenario);
      if (sensorSettings.connectionMode !== SENSOR_SOURCE.SIMULATED) {
        setSensorSettings((prev) => ({ ...prev, connectionMode: SENSOR_SOURCE.SIMULATED }));
      }
      // Push immediate simulated reading so user gets instant visual + alert feedback
      setSensorHistory((prev) => {
        const last = prev[prev.length - 1];
        const created = createSimulatedReading(last, scenario);
        return [...prev.slice(-47), created];
      });
      showToast(
        scenario === 'high_temp'
          ? 'Simulated high-temperature event triggered'
          : 'Simulated normal cold-room operation restored'
      );
    },
    [sensorSettings.connectionMode, showToast]
  );

  // Notification Actions
  const visibleNotifications = useMemo(
    () => storedNotifications.filter((n) => !n.dismissed),
    [storedNotifications]
  );

  const unreadNotificationCount = useMemo(
    () => visibleNotifications.filter((n) => !n.read).length,
    [visibleNotifications]
  );

  const markNotificationRead = useCallback((id) => {
    setStoredNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setStoredNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read');
  }, [showToast]);

  const dismissNotification = useCallback((id) => {
    setStoredNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, dismissed: true, read: true } : n))
    );
  }, []);

  const clearReadNotifications = useCallback(() => {
    setStoredNotifications((prev) =>
      prev.map((n) => (n.read ? { ...n, dismissed: true } : n))
    );
    showToast('Cleared read notifications');
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    const seed = storageService.resetToDemoData();
    lastEvaluatedReadingIdRef.current =
      seed.sensorHistory[seed.sensorHistory.length - 1]?.id || null;
    setInventory(seed.inventory);
    setActivityLogs(seed.activityLogs);
    setSensorHistory(seed.sensorHistory);
    setSensorSettings(storageService.getSensorSettings());
    setStoredNotifications([]);
    setSimulationScenario('normal');
    setIsSimulationPaused(false);
    prevDisconnectRef.current = false;
    showToast('Sample demonstration data restored', 'success');
  }, [showToast]);

  const openQuickAddFood = useCallback(() => {
    setActivePage('inventory');
    setAddItemModalTrigger((c) => c + 1);
  }, []);

  const value = {
    activePage,
    setActivePage,
    inventory,
    enrichedInventory,
    activityLogs,
    sensorSettings,
    sensorHistory,
    currentSensorState,
    activeTempAlert,
    simulationScenario,
    setSimulationScenario,
    isSimulationPaused,
    setIsSimulationPaused,
    esp32Status,
    notifications: visibleNotifications,
    unreadNotificationCount,
    addItemModalTrigger,
    toasts,
    showToast,
    openQuickAddFood,
    addFoodItem,
    updateFoodItem,
    deleteFoodItem,
    consumeFoodItem,
    markItemExpired,
    updateSensorSettings,
    stepSensorTelemetry,
    triggerSimulationSpike,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    clearReadNotifications,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}

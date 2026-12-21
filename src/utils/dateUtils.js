import { EXPIRY_THRESHOLDS } from '../constants/foodData.js';

/**
 * Returns today's local calendar date formatted as YYYY-MM-DD.
 */
export function getTodayISO() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight to avoid UTC timezone shift issues.
 */
export function parseLocalDate(dateISO) {
  if (!dateISO || typeof dateISO !== 'string') return null;
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const [year, month, day] = parts;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/**
 * Formats a local Date object to YYYY-MM-DD.
 */
export function formatDateToISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Adds integer days to a YYYY-MM-DD date string and returns YYYY-MM-DD.
 */
export function addDaysISO(dateISO, daysToAdd) {
  const base = parseLocalDate(dateISO);
  const days = Number(daysToAdd);
  if (!base || Number.isNaN(days)) return '';
  const result = new Date(base.getFullYear(), base.getMonth(), base.getDate() + Math.round(days));
  return formatDateToISO(result);
}

/**
 * Automatically calculates estimated use-by date from purchase date and estimated shelf life (days).
 */
export function calculateUseByDate(purchaseDateISO, shelfLifeDays) {
  const days = Number(shelfLifeDays);
  if (!purchaseDateISO || Number.isNaN(days) || days < 0) return '';
  return addDaysISO(purchaseDateISO, days);
}

/**
 * Calculates calendar days remaining until estimated use-by date.
 * Negative values indicate expired items.
 */
export function getRemainingDays(useByDateISO, referenceISO = getTodayISO()) {
  const target = parseLocalDate(useByDateISO);
  const ref = parseLocalDate(referenceISO);
  if (!target || !ref) return 0;
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((target.getTime() - ref.getTime()) / msPerDay);
}

/**
 * Maps remaining days to expiry status: Expired, Urgent, Use Soon, or Fresh.
 */
export function getExpiryStatus(remainingDays) {
  if (remainingDays < 0) return 'Expired';
  if (remainingDays <= EXPIRY_THRESHOLDS.URGENT_MAX_DAYS) return 'Urgent';
  if (remainingDays <= EXPIRY_THRESHOLDS.USE_SOON_MAX_DAYS) return 'Use Soon';
  return 'Fresh';
}

/**
 * Formats YYYY-MM-DD into a human-friendly short date (e.g. "Dec 21, 2026").
 */
export function formatDisplayDate(dateISO) {
  const date = parseLocalDate(dateISO);
  if (!date) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats remaining days into readable kitchen urgency copy.
 */
export function formatRemainingDaysLabel(remainingDays) {
  if (remainingDays < -1) return `Expired ${Math.abs(remainingDays)} days ago`;
  if (remainingDays === -1) return 'Expired yesterday';
  if (remainingDays === 0) return 'Expires today';
  if (remainingDays === 1) return '1 day left';
  return `${remainingDays} days left`;
}

/**
 * Formats ISO timestamp for alerts and temperature history.
 */
export function formatTimestamp(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Formats time only (HH:MM) for compact telemetry chart labels.
 */
export function formatTimeShort(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * Enriches an inventory item with derived remainingDays, status, and useByDate.
 */
export function enrichInventoryItem(item, referenceISO = getTodayISO()) {
  const useByDate =
    item.useByDate || calculateUseByDate(item.purchaseDate, item.shelfLifeDays);
  const remainingDays = getRemainingDays(useByDate, referenceISO);
  const status = getExpiryStatus(remainingDays);
  return {
    ...item,
    useByDate,
    remainingDays,
    status,
  };
}

/**
 * Sorts batches using strict FIFO priority:
 * 1) Earliest use-by date first
 * 2) Oldest purchase date first
 * 3) Earliest creation timestamp
 */
export function compareFIFO(a, b) {
  if (a.useByDate !== b.useByDate) {
    return a.useByDate < b.useByDate ? -1 : 1;
  }
  if (a.purchaseDate !== b.purchaseDate) {
    return a.purchaseDate < b.purchaseDate ? -1 : 1;
  }
  return (a.createdAt || '').localeCompare(b.createdAt || '');
}

/**
 * Computes FIFO rank per food item name so older batches of duplicate items
 * are clearly marked "FIFO #1 · Use First".
 */
export function annotateFIFOBatches(items) {
  const enriched = items.map((item) => enrichInventoryItem(item));
  const groups = new Map();

  for (const item of enriched) {
    const key = item.name.trim().toLowerCase();
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(item);
  }

  const rankById = new Map();
  for (const group of groups.values()) {
    const activeBatches = group
      .filter((item) => item.remainingDays >= 0 && Number(item.quantity) > 0)
      .sort(compareFIFO);

    activeBatches.forEach((batch, index) => {
      rankById.set(batch.id, {
        fifoRank: index + 1,
        fifoBatchCount: activeBatches.length,
        isFifoNext: index === 0,
      });
    });
  }

  return enriched
    .map((item) => {
      const fifoMeta = rankById.get(item.id) || {
        fifoRank: null,
        fifoBatchCount: 1,
        isFifoNext: false,
      };
      return {
        ...item,
        ...fifoMeta,
      };
    })
    .sort(compareFIFO);
}

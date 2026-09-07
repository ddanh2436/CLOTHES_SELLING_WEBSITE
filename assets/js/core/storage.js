/**
 * storage.js — namespaced, fault-tolerant localStorage access.
 *
 * Every read is wrapped: private-browsing modes, disabled site data and
 * corrupted JSON all throw, and an uncaught throw here used to take the whole
 * page down. A failed read simply falls back to the supplied default.
 */

const PREFIX = 'shopvn:';

function isAvailable() {
  try {
    const probe = `${PREFIX}__probe__`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

const available = isAvailable();

/** In-memory fallback so the app still works when storage is blocked. */
const memory = new Map();

export function readJson(key, fallback = null) {
  const fullKey = PREFIX + key;
  try {
    const raw = available ? window.localStorage.getItem(fullKey) : memory.get(fullKey);
    if (raw == null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  const fullKey = PREFIX + key;
  try {
    const raw = JSON.stringify(value);
    if (available) {
      window.localStorage.setItem(fullKey, raw);
    } else {
      memory.set(fullKey, raw);
    }
    return true;
  } catch {
    // Most often a QuotaExceededError. Losing a cached value is acceptable;
    // breaking the checkout flow is not.
    return false;
  }
}

export function removeKey(key) {
  const fullKey = PREFIX + key;
  try {
    if (available) window.localStorage.removeItem(fullKey);
    else memory.delete(fullKey);
  } catch {
    /* ignore */
  }
}

/** Session-scoped variant, used for one-off hand-offs such as the last order. */
export const session = {
  read(key, fallback = null) {
    try {
      const raw = window.sessionStorage.getItem(PREFIX + key);
      return raw == null ? fallback : JSON.parse(raw) ?? fallback;
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      window.sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      window.sessionStorage.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  },
};

export const STORAGE_KEYS = {
  cart: 'cart',
  wishlist: 'wishlist',
  theme: 'theme',
  recentlyViewed: 'recently-viewed',
  lastOrder: 'last-order',
  savedEmail: 'saved-email',
  orders: 'orders',
};

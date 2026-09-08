/**
 * compare.js — side-by-side product comparison.
 *
 * The original markup had a "Compare" shuffle icon on every product card that
 * pointed at `#`. This gives it a destination.
 */

import { createStore } from '../core/store.js';

export const MAX_COMPARE = 4;

function migrate(stored) {
  return Array.isArray(stored)
    ? stored.filter((id) => typeof id === 'string').slice(0, MAX_COMPARE)
    : [];
}

// Comparison is a browsing aid, not a saved preference, so it lives in
// sessionStorage-like scope conceptually — but keeping it in the same store
// gives free cross-tab sync and persistence across a page navigation.
const store = createStore({ key: 'compare', initial: [], migrate });

export const subscribe = store.subscribe;
export const getCompare = store.get;

export function has(id) {
  return store.get().includes(id);
}

export function getCount() {
  return store.get().length;
}

/**
 * @returns {{ok: boolean, added: boolean, reason?: string}}
 */
export function toggle(id) {
  const current = store.get();

  if (current.includes(id)) {
    store.set(current.filter((item) => item !== id));
    return { ok: true, added: false };
  }

  if (current.length >= MAX_COMPARE) {
    return { ok: false, added: false, reason: 'full' };
  }

  store.set([...current, id]);
  return { ok: true, added: true };
}

export function remove(id) {
  store.set((ids) => ids.filter((item) => item !== id));
}

export function clear() {
  store.set([]);
}

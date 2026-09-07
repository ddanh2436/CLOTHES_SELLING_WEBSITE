/**
 * store.js — a ~40 line observable store.
 *
 * The cart used to be a plain array that each page read, mutated and wrote
 * back independently, so the header badge, the cart table and the drawer could
 * all disagree. Now one store owns the state, persists it, and notifies every
 * subscriber on change — including other browser tabs.
 */

import { readJson, writeJson } from './storage.js';

export function createStore({ key, initial, migrate }) {
  let state = readJson(key, null);
  state = migrate ? migrate(state) : state ?? initial;

  const listeners = new Set();

  function emit() {
    listeners.forEach((listener) => listener(state));
  }

  function persist() {
    writeJson(key, state);
  }

  // Keep tabs in sync: another tab writing the cart updates this one.
  window.addEventListener('storage', (event) => {
    if (!event.key || !event.key.endsWith(key)) return;
    const next = readJson(key, initial);
    state = migrate ? migrate(next) : next;
    emit();
  });

  return {
    get() {
      return state;
    },

    set(updater) {
      const next = typeof updater === 'function' ? updater(state) : updater;
      if (next === state) return state;
      state = next;
      persist();
      emit();
      return state;
    },

    /** Subscribe and receive the current value immediately. */
    subscribe(listener, { immediate = true } = {}) {
      listeners.add(listener);
      if (immediate) listener(state);
      return () => listeners.delete(listener);
    },
  };
}

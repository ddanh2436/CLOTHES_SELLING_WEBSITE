/**
 * wishlist.js — favourites, persisted per browser.
 *
 * The heart icons in the old markup were decorative: every one was an
 * `<a href="#">` with no handler behind it.
 */

import { createStore } from '../core/store.js';
import { STORAGE_KEYS } from '../core/storage.js';

function migrate(stored) {
  return Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : [];
}

const store = createStore({ key: STORAGE_KEYS.wishlist, initial: [], migrate });

export const subscribe = store.subscribe;
export const getWishlist = store.get;

export function has(id) {
  return store.get().includes(id);
}

export function getCount() {
  return store.get().length;
}

/** @returns {boolean} the state after toggling — true when now saved. */
export function toggle(id) {
  const nowSaved = !has(id);
  store.set((ids) => (nowSaved ? [...ids, id] : ids.filter((item) => item !== id)));
  return nowSaved;
}

export function remove(id) {
  store.set((ids) => ids.filter((item) => item !== id));
}

export function clear() {
  store.set([]);
}

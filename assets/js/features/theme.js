/**
 * theme.js — light/dark preference.
 *
 * The site deliberately defaults to LIGHT rather than following the operating
 * system, because the brand palette is designed light-first; a visitor whose
 * OS is in dark mode would otherwise land on a dark page they never asked for.
 * Dark mode stays available from the header toggle, and once chosen it is
 * remembered.
 */

import { readJson, writeJson, STORAGE_KEYS } from '../core/storage.js';

export const DEFAULT_THEME = 'light';

const isValid = (value) => value === 'dark' || value === 'light';

export function getTheme() {
  return document.documentElement.dataset.theme ?? DEFAULT_THEME;
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export function setTheme(theme) {
  applyTheme(theme);
  writeJson(STORAGE_KEYS.theme, theme);
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}

export function initTheme() {
  const stored = readJson(STORAGE_KEYS.theme, null);
  applyTheme(isValid(stored) ? stored : DEFAULT_THEME);
}

/**
 * theme.js — light/dark preference.
 *
 * The stored choice wins; with no stored choice the OS setting is followed and
 * kept live, so a user switching their system theme sees the site follow.
 */

import { readJson, writeJson, STORAGE_KEYS } from '../core/storage.js';

const media = window.matchMedia('(prefers-color-scheme: dark)');

function systemTheme() {
  return media.matches ? 'dark' : 'light';
}

export function getTheme() {
  return document.documentElement.dataset.theme ?? systemTheme();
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
  applyTheme(stored === 'dark' || stored === 'light' ? stored : systemTheme());

  media.addEventListener('change', () => {
    if (!readJson(STORAGE_KEYS.theme, null)) applyTheme(systemTheme());
  });
}

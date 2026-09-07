/**
 * toast.js — non-blocking notifications.
 *
 * Replaces both `alert()` (which blocks the page) and the SweetAlert2 CDN
 * dependency the old build pulled in just to show a success message.
 */

import { escapeHtml } from './dom.js';

const ICONS = {
  success: 'fa-circle-check',
  error: 'fa-circle-exclamation',
  info: 'fa-circle-info',
};

let region;

function getRegion() {
  if (region && document.body.contains(region)) return region;
  region = document.createElement('div');
  region.className = 'toast-region';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  document.body.append(region);
  return region;
}

function dismiss(node) {
  if (!node.isConnected) return;
  node.classList.add('is-leaving');
  node.addEventListener('animationend', () => node.remove(), { once: true });
  // Fallback in case the animation is disabled by prefers-reduced-motion.
  setTimeout(() => node.remove(), 400);
}

/**
 * @param {string} title   Short headline.
 * @param {object} [options]
 * @param {string} [options.text]     Optional secondary line.
 * @param {'success'|'error'|'info'} [options.type]
 * @param {number} [options.duration] Milliseconds before auto-dismiss.
 */
export function toast(title, { text = '', type = 'success', duration = 3200 } = {}) {
  const node = document.createElement('div');
  node.className = `toast toast--${type}`;
  node.innerHTML = `
    <i class="toast__icon fa-solid ${ICONS[type] ?? ICONS.info}" aria-hidden="true"></i>
    <div class="toast__body">
      <p class="toast__title">${escapeHtml(title)}</p>
      ${text ? `<p class="toast__text">${escapeHtml(text)}</p>` : ''}
    </div>
    <button class="toast__close" type="button" aria-label="Đóng thông báo">
      <i class="fa-solid fa-xmark" aria-hidden="true"></i>
    </button>
  `;

  node.querySelector('.toast__close').addEventListener('click', () => dismiss(node));
  getRegion().append(node);

  const timer = setTimeout(() => dismiss(node), duration);
  node.addEventListener('mouseenter', () => clearTimeout(timer));

  return () => dismiss(node);
}

toast.success = (title, text) => toast(title, { text, type: 'success' });
toast.error = (title, text) => toast(title, { text, type: 'error', duration: 4600 });
toast.info = (title, text) => toast(title, { text, type: 'info' });

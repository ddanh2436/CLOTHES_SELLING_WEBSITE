/**
 * dom.js — small DOM helpers shared by every module.
 *
 * The old codebase built markup with string concatenation and inline
 * `onclick="..."` handlers, which meant any product name containing a quote
 * broke the page. Everything here escapes by default and binds listeners
 * programmatically instead.
 */

export const $ = (selector, scope = document) => scope.querySelector(selector);

export const $$ = (selector, scope = document) =>
  Array.from(scope.querySelectorAll(selector));

/** Escape a value for safe interpolation into an HTML template string. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escape a value for use inside an HTML attribute (same rules, clearer intent). */
export const escapeAttr = escapeHtml;

/**
 * Create an element from an HTML string. Returns the first element node,
 * so callers get a real node they can attach listeners to.
 */
export function fromHtml(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

/** Replace a container's children with nodes or an HTML string. */
export function render(container, content) {
  if (!container) return;
  container.innerHTML = '';
  if (typeof content === 'string') {
    container.innerHTML = content;
  } else if (Array.isArray(content)) {
    container.append(...content.filter(Boolean));
  } else if (content) {
    container.append(content);
  }
}

/**
 * Event delegation: one listener on a stable parent instead of one per row.
 * Re-rendering a list therefore never leaks or loses handlers.
 */
export function delegate(root, eventName, selector, handler) {
  if (!root) return () => {};
  const listener = (event) => {
    const target = event.target.closest(selector);
    if (target && root.contains(target)) handler(event, target);
  };
  root.addEventListener(eventName, listener);
  return () => root.removeEventListener(eventName, listener);
}

/** Run a callback once the DOM is parsed. */
export function onReady(callback) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', callback, { once: true });
  } else {
    callback();
  }
}

export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

/** Prevent the page behind a drawer/modal from scrolling. */
let lockCount = 0;
export function lockScroll(locked) {
  lockCount = Math.max(0, lockCount + (locked ? 1 : -1));
  document.body.classList.toggle('is-locked', lockCount > 0);
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keep Tab focus inside an open dialog and restore it on close —
 * required for a dialog to be usable with a keyboard or screen reader.
 */
export function trapFocus(container) {
  const previouslyFocused = document.activeElement;
  const focusables = $$(FOCUSABLE, container);
  focusables[0]?.focus();

  const onKeydown = (event) => {
    if (event.key !== 'Tab') return;
    const items = $$(FOCUSABLE, container);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  container.addEventListener('keydown', onKeydown);

  return () => {
    container.removeEventListener('keydown', onKeydown);
    previouslyFocused?.focus?.();
  };
}

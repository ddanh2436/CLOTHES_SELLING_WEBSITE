/**
 * format.js — display formatting.
 *
 * Prices are stored and computed as plain numbers (VND, no decimals) and only
 * formatted at render time. The old code did the opposite: it stored the
 * formatted string "280.000 VND" in the cart and re-parsed it on every screen,
 * which silently produced wrong totals whenever the parse failed.
 */

const currencyFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('vi-VN');

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** 280000 -> "280.000 đ" */
export function formatPrice(value) {
  return currencyFormatter.format(Number(value) || 0);
}

/** 1234 -> "1.234" */
export function formatNumber(value) {
  return numberFormatter.format(Number(value) || 0);
}

export function formatDate(value) {
  return dateFormatter.format(value instanceof Date ? value : new Date(value));
}

/** Percentage saved, rounded. Returns 0 when there is no genuine discount. */
export function discountPercent(price, oldPrice) {
  if (!oldPrice || oldPrice <= price) return 0;
  return Math.round(((oldPrice - price) / oldPrice) * 100);
}

/** Parse user input like "1.200.000" or "1200000 d" back into a number. */
export function parseNumberInput(value) {
  const digits = String(value ?? '').replace(/[^\d]/g, '');
  return digits ? Number(digits) : null;
}

/** Human-readable order code, e.g. "DH-M8QK4T2P". */
export function generateOrderCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `DH-${code}`;
}

/**
 * Normalise Vietnamese text for search: decompose, drop the combining
 * diacritic block (U+0300..U+036F), then fold case — so that a query typed
 * without tone marks ("ao so mi") still matches "Áo sơ mi".
 */
export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đ]/g, 'd')
    .replace(/[Đ]/g, 'D')
    .toLowerCase()
    .trim();
}

/** Vietnamese plural is invariant, so this only inserts the count. */
export function pluralize(count, noun) {
  return `${formatNumber(count)} ${noun}`;
}

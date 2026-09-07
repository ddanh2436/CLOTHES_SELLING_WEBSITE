/**
 * cart.js — cart state, pricing rules and coupons.
 *
 * Two bugs from the old cart are fixed structurally here:
 *   1. Lines were keyed by product NAME, so two products sharing a name merged
 *      and a rename orphaned the line. Lines are now keyed by id + variant.
 *   2. The price was stored as the formatted string "280.000 VND" and parsed
 *      back with a regex on every render. Only the numeric price is stored.
 */

import { createStore } from '../core/store.js';
import { STORAGE_KEYS } from '../core/storage.js';

export const SHIPPING_FEE = 30000;
export const FREE_SHIPPING_THRESHOLD = 500000;

/** Demo coupons — a real shop would validate these server-side. */
const COUPONS = {
  CHAOBAN: { type: 'percent', value: 10, label: 'Giảm 10% cho khách mới' },
  FREESHIP: { type: 'shipping', value: 100, label: 'Miễn phí vận chuyển' },
  SALE50K: { type: 'amount', value: 50000, label: 'Giảm 50.000 đ', minimum: 300000 },
};

/**
 * A cart line is identified by the product plus its chosen variant, so
 * "Áo sơ mi / size M" and "Áo sơ mi / size L" stay separate lines.
 */
function lineKey(productId, size = '', color = '') {
  return [productId, size, color].join('::');
}

const emptyCart = { lines: [], coupon: null };

/**
 * Discard anything that does not look like a valid cart line. This also
 * transparently drops carts written by the previous version of the site,
 * whose lines had no `id` and stored `price` as a string.
 */
function migrate(stored) {
  if (!stored) return { ...emptyCart };

  const lines = Array.isArray(stored) ? stored : stored.lines;
  if (!Array.isArray(lines)) return { ...emptyCart };

  const valid = lines
    .filter((line) => line && typeof line.id === 'string' && Number.isFinite(Number(line.price)))
    .map((line) => ({
      key: line.key ?? lineKey(line.id, line.size, line.color),
      id: line.id,
      name: String(line.name ?? ''),
      image: String(line.image ?? ''),
      price: Number(line.price),
      size: line.size ?? '',
      color: line.color ?? '',
      quantity: Math.max(1, Math.min(99, Number(line.quantity) || 1)),
      stock: Number(line.stock) || 99,
    }));

  return { lines: valid, coupon: stored.coupon ?? null };
}

const store = createStore({ key: STORAGE_KEYS.cart, initial: { ...emptyCart }, migrate });

export const subscribe = store.subscribe;
export const getCart = store.get;

/** Total number of units, i.e. what the header badge shows. */
export function getCount(cart = store.get()) {
  return cart.lines.reduce((sum, line) => sum + line.quantity, 0);
}

export function getSubtotal(cart = store.get()) {
  return cart.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

/**
 * Full price breakdown. Returned as one object so the cart page, the drawer
 * and the checkout summary cannot drift apart.
 */
export function getTotals(cart = store.get()) {
  const subtotal = getSubtotal(cart);
  const empty = cart.lines.length === 0;

  let discount = 0;
  let shipping = empty || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  const coupon = cart.coupon ? COUPONS[cart.coupon] : null;
  if (coupon && !empty && subtotal >= (coupon.minimum ?? 0)) {
    if (coupon.type === 'percent') discount = Math.round((subtotal * coupon.value) / 100);
    else if (coupon.type === 'amount') discount = Math.min(coupon.value, subtotal);
    else if (coupon.type === 'shipping') shipping = 0;
  }

  return {
    subtotal,
    discount,
    shipping,
    total: Math.max(0, subtotal - discount + shipping),
    coupon: coupon ? { code: cart.coupon, ...coupon } : null,
    freeShippingGap: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal),
  };
}

/**
 * @param {object} product Catalogue product.
 * @param {object} [options]
 * @param {number} [options.quantity]
 * @param {string} [options.size]
 * @param {string} [options.color]
 * @returns {{ok: boolean, reason?: string, quantity?: number}}
 */
export function addItem(product, { quantity = 1, size = '', color = '' } = {}) {
  if (!product?.id) return { ok: false, reason: 'invalid' };
  if (!product.inStock) return { ok: false, reason: 'out-of-stock' };

  const qty = Math.max(1, Math.floor(Number(quantity) || 1));
  const key = lineKey(product.id, size, color);
  const stock = Number(product.stock) || 99;

  let result = { ok: true, quantity: qty };

  store.set((cart) => {
    const existing = cart.lines.find((line) => line.key === key);
    const currentQty = existing?.quantity ?? 0;
    const nextQty = Math.min(currentQty + qty, stock);

    if (nextQty === currentQty) {
      result = { ok: false, reason: 'stock-limit', quantity: stock };
      return cart;
    }

    result = { ok: true, quantity: nextQty - currentQty };

    const lines = existing
      ? cart.lines.map((line) => (line.key === key ? { ...line, quantity: nextQty } : line))
      : [
          ...cart.lines,
          {
            key,
            id: product.id,
            name: product.name,
            image: product.images?.[0] ?? '',
            price: product.price,
            size,
            color,
            quantity: nextQty,
            stock,
          },
        ];

    return { ...cart, lines };
  });

  return result;
}

export function setQuantity(key, quantity) {
  const qty = Math.floor(Number(quantity) || 0);
  if (qty <= 0) return removeItem(key);

  store.set((cart) => ({
    ...cart,
    lines: cart.lines.map((line) =>
      line.key === key ? { ...line, quantity: Math.min(qty, line.stock || 99) } : line
    ),
  }));
  return true;
}

export function removeItem(key) {
  store.set((cart) => ({ ...cart, lines: cart.lines.filter((line) => line.key !== key) }));
  return true;
}

export function clearCart() {
  store.set({ ...emptyCart });
}

/** @returns {{ok: boolean, message: string}} */
export function applyCoupon(code) {
  const normalized = String(code ?? '').trim().toUpperCase();
  if (!normalized) return { ok: false, message: 'Vui lòng nhập mã giảm giá.' };

  const coupon = COUPONS[normalized];
  if (!coupon) return { ok: false, message: 'Mã giảm giá không tồn tại.' };

  const subtotal = getSubtotal();
  if (coupon.minimum && subtotal < coupon.minimum) {
    return {
      ok: false,
      message: `Đơn hàng cần tối thiểu ${coupon.minimum.toLocaleString('vi-VN')} đ để dùng mã này.`,
    };
  }

  store.set((cart) => ({ ...cart, coupon: normalized }));
  return { ok: true, message: coupon.label };
}

export function removeCoupon() {
  store.set((cart) => ({ ...cart, coupon: null }));
}

export function getAvailableCoupons() {
  return Object.entries(COUPONS).map(([code, coupon]) => ({ code, ...coupon }));
}

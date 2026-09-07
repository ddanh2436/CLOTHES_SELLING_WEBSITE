/**
 * cart-drawer.js — slide-over cart available from every page.
 *
 * Adding to the cart used to require a full navigation to cart.html to see the
 * result; now the drawer shows the line immediately and stays in sync with the
 * cart store.
 */

import { $, escapeHtml, delegate, lockScroll, trapFocus } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import * as cart from '../features/cart.js';

let drawer;
let overlay;
let releaseFocus = null;

function variantLabel(line) {
  return [line.color, line.size].filter(Boolean).join(' • ');
}

function lineHtml(line) {
  const variant = variantLabel(line);
  return `
    <div class="cart-line" data-key="${escapeHtml(line.key)}">
      <img class="cart-line__img" src="${escapeHtml(line.image)}" alt="${escapeHtml(line.name)}" loading="lazy">
      <div>
        <p class="cart-line__title">
          <a href="product.html?id=${encodeURIComponent(line.id)}">${escapeHtml(line.name)}</a>
        </p>
        ${variant ? `<p class="cart-line__meta">${escapeHtml(variant)}</p>` : ''}
        <p class="cart-line__meta">${formatPrice(line.price)}</p>
        <div class="stepper" style="margin-top: var(--sp-2)">
          <button class="stepper__btn" type="button" data-step="-1" aria-label="Giảm số lượng">
            <i class="fa-solid fa-minus" aria-hidden="true"></i>
          </button>
          <input class="stepper__input" type="number" value="${line.quantity}" min="1"
                 max="${line.stock}" data-qty aria-label="Số lượng ${escapeHtml(line.name)}">
          <button class="stepper__btn" type="button" data-step="1" aria-label="Tăng số lượng">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div style="text-align:right">
        <button class="cart-line__remove" type="button" data-remove
                aria-label="Xoá ${escapeHtml(line.name)} khỏi giỏ">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
        <p style="margin-top: var(--sp-6); font-weight:600">
          ${formatPrice(line.price * line.quantity)}
        </p>
      </div>
    </div>
  `;
}

function renderDrawer(state) {
  if (!drawer) return;
  const body = $('.drawer__body', drawer);
  const foot = $('.drawer__foot', drawer);
  const totals = cart.getTotals(state);

  if (!state.lines.length) {
    body.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon"><i class="fa-solid fa-bag-shopping" aria-hidden="true"></i></span>
        <p class="empty-state__title">Giỏ hàng đang trống</p>
        <p>Hãy khám phá bộ sưu tập và thêm sản phẩm bạn thích.</p>
        <a class="btn" href="shop.html">Mua sắm ngay</a>
      </div>
    `;
    foot.hidden = true;
    return;
  }

  body.innerHTML = state.lines.map(lineHtml).join('');
  foot.hidden = false;
  foot.innerHTML = `
    ${totals.freeShippingGap > 0
      ? `<p class="cart-line__meta">Mua thêm <strong>${formatPrice(totals.freeShippingGap)}</strong> để được miễn phí vận chuyển.</p>`
      : '<p class="cart-line__meta">Đơn hàng của bạn được miễn phí vận chuyển.</p>'}
    <div class="summary__row summary__row--total" style="margin:0;border:0;padding:0">
      <span>Tạm tính</span><span>${formatPrice(totals.subtotal)}</span>
    </div>
    <a class="btn btn--block" href="cart.html">Xem giỏ hàng</a>
    <a class="btn btn--ghost btn--block" href="checkout.html">Thanh toán</a>
  `;
}

function ensureDrawer() {
  // Rebuild if the cached node is detached (e.g. the document was replaced).
  if (drawer && document.body.contains(drawer)) return drawer;

  overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.dataset.cartOverlay = 'true';

  drawer = document.createElement('aside');
  drawer.className = 'drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', 'Giỏ hàng');
  drawer.innerHTML = `
    <header class="drawer__head">
      <h2 class="drawer__title">Giỏ hàng</h2>
      <button class="icon-btn" type="button" data-close-cart aria-label="Đóng giỏ hàng">
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>
    </header>
    <div class="drawer__body"></div>
    <div class="drawer__foot" hidden></div>
  `;

  document.body.append(overlay, drawer);

  overlay.addEventListener('click', closeCartDrawer);
  drawer.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-cart]')) closeCartDrawer();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawer.classList.contains('is-open')) closeCartDrawer();
  });

  const body = $('.drawer__body', drawer);

  delegate(body, 'click', '[data-step]', (event, button) => {
    const key = button.closest('.cart-line')?.dataset.key;
    const input = button.parentElement.querySelector('[data-qty]');
    if (!key || !input) return;
    cart.setQuantity(key, Number(input.value) + Number(button.dataset.step));
  });

  delegate(body, 'change', '[data-qty]', (event, input) => {
    const key = input.closest('.cart-line')?.dataset.key;
    if (key) cart.setQuantity(key, input.value);
  });

  delegate(body, 'click', '[data-remove]', (event, button) => {
    const key = button.closest('.cart-line')?.dataset.key;
    if (key) cart.removeItem(key);
  });

  cart.subscribe(renderDrawer);
  return drawer;
}

export function openCartDrawer() {
  const node = ensureDrawer();
  overlay.classList.add('is-open');
  node.classList.add('is-open');
  lockScroll(true);
  releaseFocus = trapFocus(node);
}

export function closeCartDrawer() {
  if (!drawer?.classList.contains('is-open')) return;
  drawer.classList.remove('is-open');
  overlay.classList.remove('is-open');
  lockScroll(false);
  releaseFocus?.();
  releaseFocus = null;
}

export function initCartDrawer() {
  ensureDrawer();
}

/**
 * cart.js (page) — the full cart view.
 *
 * Rendering is driven by a subscription to the cart store, so quantity edits
 * update the line subtotal, the order summary and the header badge in one
 * pass. The old page recomputed each of those separately and could show three
 * different totals at once.
 */

import { $, escapeHtml, delegate, render } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import * as cart from '../features/cart.js';
import { toast } from '../core/toast.js';

function lineRowHtml(line) {
  const variant = [line.color, line.size].filter(Boolean).join(' • ');
  return `
    <tr data-key="${escapeHtml(line.key)}">
      <td>
        <div class="cart-table__product">
          <a href="product.html?id=${encodeURIComponent(line.id)}">
            <img class="cart-table__img" src="${escapeHtml(line.image)}"
                 alt="${escapeHtml(line.name)}" loading="lazy">
          </a>
          <div>
            <a class="cart-table__name" href="product.html?id=${encodeURIComponent(line.id)}">
              ${escapeHtml(line.name)}
            </a>
            ${variant ? `<p class="cart-line__meta">${escapeHtml(variant)}</p>` : ''}
          </div>
        </div>
      </td>
      <td data-label="Đơn giá">${formatPrice(line.price)}</td>
      <td data-label="Số lượng">
        <div class="stepper">
          <button class="stepper__btn" type="button" data-step="-1" aria-label="Giảm số lượng">
            <i class="fa-solid fa-minus" aria-hidden="true"></i>
          </button>
          <input class="stepper__input" type="number" value="${line.quantity}" min="1"
                 max="${line.stock}" data-qty aria-label="Số lượng ${escapeHtml(line.name)}">
          <button class="stepper__btn" type="button" data-step="1" aria-label="Tăng số lượng">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
          </button>
        </div>
      </td>
      <td data-label="Thành tiền"><strong>${formatPrice(line.price * line.quantity)}</strong></td>
      <td>
        <button class="cart-line__remove" type="button" data-remove
                aria-label="Xoá ${escapeHtml(line.name)} khỏi giỏ hàng">
          <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
        </button>
      </td>
    </tr>
  `;
}

function renderSummary(state) {
  const host = $('#cart-summary');
  if (!host) return;

  const totals = cart.getTotals(state);

  host.innerHTML = `
    <h2 class="summary__title">Tóm tắt đơn hàng</h2>

    <div class="summary__row">
      <span>Tạm tính</span><span>${formatPrice(totals.subtotal)}</span>
    </div>

    ${totals.discount > 0
      ? `<div class="summary__row summary__discount">
          <span>Giảm giá (${escapeHtml(totals.coupon?.code ?? '')})</span>
          <span>-${formatPrice(totals.discount)}</span>
        </div>`
      : ''}

    <div class="summary__row">
      <span>Phí vận chuyển</span>
      <span>${totals.shipping === 0 ? 'Miễn phí' : formatPrice(totals.shipping)}</span>
    </div>

    ${totals.freeShippingGap > 0 && state.lines.length
      ? `<p class="cart-line__meta">Mua thêm ${formatPrice(totals.freeShippingGap)} để được miễn phí vận chuyển.</p>`
      : ''}

    <div class="summary__row summary__row--total">
      <span>Tổng cộng</span><span>${formatPrice(totals.total)}</span>
    </div>

    <div class="coupon">
      <input class="input" id="coupon-input" type="text" placeholder="Nhập mã giảm giá"
             value="${escapeHtml(totals.coupon?.code ?? '')}" aria-label="Mã giảm giá">
      ${totals.coupon
        ? '<button class="btn btn--ghost" type="button" id="coupon-remove">Bỏ mã</button>'
        : '<button class="btn btn--ghost" type="button" id="coupon-apply">Áp dụng</button>'}
    </div>

    ${totals.coupon
      ? `<p class="cart-line__meta" style="color:var(--success-500)">${escapeHtml(totals.coupon.label)}</p>`
      : '<p class="cart-line__meta">Thử mã <strong>CHAOBAN</strong> để giảm 10%.</p>'}

    <a class="btn btn--block" href="checkout.html" style="margin-top: var(--sp-5)"
       ${state.lines.length ? '' : 'aria-disabled="true"'}>
      Tiến hành thanh toán
    </a>
    <a class="btn btn--ghost btn--block" href="shop.html" style="margin-top: var(--sp-3)">
      Tiếp tục mua sắm
    </a>
  `;
}

function renderCart(state) {
  const wrap = $('#cart-content');
  if (!wrap) return;

  if (!state.lines.length) {
    render(
      wrap,
      `<div class="empty-state">
        <span class="empty-state__icon"><i class="fa-solid fa-cart-shopping" aria-hidden="true"></i></span>
        <p class="empty-state__title">Giỏ hàng của bạn đang trống</p>
        <p>Khám phá bộ sưu tập mới nhất và chọn cho mình món đồ ưng ý.</p>
        <a class="btn" href="shop.html">Bắt đầu mua sắm</a>
      </div>`
    );
    $('#cart-summary')?.setAttribute('hidden', '');
    return;
  }

  $('#cart-summary')?.removeAttribute('hidden');

  wrap.innerHTML = `
    <div class="cart-table-wrap">
      <table class="cart-table">
        <thead>
          <tr>
            <th scope="col">Sản phẩm</th>
            <th scope="col">Đơn giá</th>
            <th scope="col">Số lượng</th>
            <th scope="col">Thành tiền</th>
            <th scope="col"><span class="sr-only">Xoá</span></th>
          </tr>
        </thead>
        <tbody>${state.lines.map(lineRowHtml).join('')}</tbody>
      </table>
    </div>

    <div style="display:flex;justify-content:space-between;gap:var(--sp-4);margin-top:var(--sp-5);flex-wrap:wrap">
      <a class="btn btn--ghost btn--sm" href="shop.html">
        <i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Tiếp tục mua sắm
      </a>
      <button class="btn btn--ghost btn--sm" type="button" id="clear-cart">
        <i class="fa-solid fa-trash-can" aria-hidden="true"></i> Xoá toàn bộ giỏ hàng
      </button>
    </div>
  `;
}

export async function init() {
  const wrap = $('#cart-content');
  const aside = $('#cart-summary');
  if (!wrap) return;

  // Listeners are attached to the stable containers once; the store
  // subscription below re-renders their contents freely.
  delegate(wrap, 'click', '[data-step]', (event, button) => {
    const key = button.closest('tr')?.dataset.key;
    const input = button.parentElement.querySelector('[data-qty]');
    if (key && input) cart.setQuantity(key, Number(input.value) + Number(button.dataset.step));
  });

  delegate(wrap, 'change', '[data-qty]', (event, input) => {
    const key = input.closest('tr')?.dataset.key;
    if (key) cart.setQuantity(key, input.value);
  });

  delegate(wrap, 'click', '[data-remove]', (event, button) => {
    const row = button.closest('tr');
    const key = row?.dataset.key;
    if (!key) return;
    const name = row.querySelector('.cart-table__name')?.textContent?.trim();
    cart.removeItem(key);
    toast.info('Đã xoá khỏi giỏ hàng', name);
  });

  delegate(wrap, 'click', '#clear-cart', () => {
    if (!window.confirm('Xoá toàn bộ sản phẩm trong giỏ hàng?')) return;
    cart.clearCart();
    toast.info('Giỏ hàng đã được xoá');
  });

  if (aside) {
    delegate(aside, 'click', '#coupon-apply', () => {
      const result = cart.applyCoupon($('#coupon-input')?.value);
      if (result.ok) toast.success('Áp dụng mã thành công', result.message);
      else toast.error('Mã không hợp lệ', result.message);
    });

    delegate(aside, 'click', '#coupon-remove', () => {
      cart.removeCoupon();
      toast.info('Đã bỏ mã giảm giá');
    });
  }

  cart.subscribe((state) => {
    renderCart(state);
    renderSummary(state);
  });
}

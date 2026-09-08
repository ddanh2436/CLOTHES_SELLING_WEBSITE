/**
 * order-success.js — order confirmation.
 *
 * Reads the order handed over by checkout through sessionStorage, so a
 * refresh still shows it but a new browsing session does not.
 */

import { $, escapeHtml, render } from '../core/dom.js';
import { formatPrice, formatDate } from '../core/format.js';
import { session, STORAGE_KEYS } from '../core/storage.js';

export async function init() {
  const root = $('#order-root');
  if (!root) return;

  const order = session.read(STORAGE_KEYS.lastOrder, null);

  if (!order) {
    render(
      root,
      `<div class="empty-state">
        <span class="empty-state__icon"><i class="fa-solid fa-receipt" aria-hidden="true"></i></span>
        <p class="empty-state__title">Không tìm thấy đơn hàng</p>
        <p>Có thể bạn đã mở trang này trực tiếp mà chưa đặt hàng.</p>
        <a class="btn" href="shop.html">Tiếp tục mua sắm</a>
      </div>`
    );
    return;
  }

  const { customer, totals, payment, lines } = order;

  root.innerHTML = `
    <div class="order-done">
      <div class="order-done__icon"><i class="fa-solid fa-check" aria-hidden="true"></i></div>
      <h1>Đặt hàng thành công!</h1>
      <p class="text-muted">Cảm ơn ${escapeHtml(customer.fullName)}. Chúng tôi sẽ liên hệ với bạn
         qua số ${escapeHtml(customer.phone)} để xác nhận đơn hàng.</p>
      <p class="order-done__code">${escapeHtml(order.code)}</p>
    </div>

    <div class="cart-layout">
      <div class="form-card">
        <h2 class="form-card__title">Sản phẩm đã đặt</h2>
        <div class="order-review" style="max-height:none">
          ${lines
            .map((line) => {
              const variant = [line.color, line.size].filter(Boolean).join(' • ');
              return `
              <div class="order-review__line">
                <img src="${escapeHtml(line.image)}" alt="" loading="lazy">
                <div>
                  <p class="cart-line__title">${escapeHtml(line.name)}</p>
                  <p class="cart-line__meta">${variant ? `${escapeHtml(variant)} • ` : ''}SL: ${line.quantity}</p>
                </div>
                <strong>${formatPrice(line.price * line.quantity)}</strong>
              </div>`;
            })
            .join('')}
        </div>
      </div>

      <aside class="summary">
        <h2 class="summary__title">Thông tin đơn hàng</h2>
        <div class="summary__row"><span>Ngày đặt</span><span>${formatDate(order.createdAt)}</span></div>
        <div class="summary__row"><span>Thanh toán</span><span>${escapeHtml(payment.label)}</span></div>
        <div class="summary__row" style="align-items:start">
          <span>Giao tới</span>
          <span style="text-align:right;max-width:60%">
            ${escapeHtml(customer.address)}, ${escapeHtml(customer.district)}, ${escapeHtml(customer.city)}
          </span>
        </div>
        <div class="summary__row"><span>Tạm tính</span><span>${formatPrice(totals.subtotal)}</span></div>
        ${totals.discount > 0
          ? `<div class="summary__row summary__discount"><span>Giảm giá</span>
              <span>-${formatPrice(totals.discount)}</span></div>`
          : ''}
        <div class="summary__row"><span>Vận chuyển</span>
          <span>${totals.shipping === 0 ? 'Miễn phí' : formatPrice(totals.shipping)}</span></div>
        <div class="summary__row summary__row--total">
          <span>Tổng cộng</span><span>${formatPrice(totals.total)}</span></div>
        <a class="btn btn--block" href="orders.html" style="margin-top:var(--sp-5)">
          <i class="fa-solid fa-receipt" aria-hidden="true"></i> Xem đơn hàng của tôi
        </a>
        <a class="btn btn--ghost btn--block" href="shop.html" style="margin-top:var(--sp-3)">
          Tiếp tục mua sắm
        </a>
      </aside>
    </div>
  `;
}

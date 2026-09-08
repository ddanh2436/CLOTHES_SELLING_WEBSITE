/**
 * orders.js (page) — order history.
 *
 * Checkout already recorded every order under `shopvn:orders`, but nothing
 * read it back, so an order disappeared the moment the confirmation page was
 * closed. This page lists them, allows lookup by code, and can refill the cart
 * from a past order.
 */

import { $, escapeHtml, delegate, render, debounce } from '../core/dom.js';
import { formatPrice, formatDate, normalizeText } from '../core/format.js';
import { readJson, writeJson, STORAGE_KEYS } from '../core/storage.js';
import { loadCatalog } from '../data/catalog.js';
import * as cart from '../features/cart.js';
import { toast } from '../core/toast.js';

const STATUS = {
  pending: { label: 'Chờ xác nhận', className: 'badge--deals' },
  confirmed: { label: 'Đã xác nhận', className: 'badge--new' },
  shipping: { label: 'Đang giao', className: 'badge--new' },
  done: { label: 'Hoàn thành', className: 'badge--stock' },
  cancelled: { label: 'Đã huỷ', className: 'badge--out' },
};

let catalog;
let query = '';

function orderCardHtml(order) {
  const status = STATUS[order.status] ?? STATUS.pending;
  const itemCount = order.lines.reduce((sum, line) => sum + line.quantity, 0);

  return `
    <article class="order-card" data-code="${escapeHtml(order.code)}">
      <header class="order-card__head">
        <div>
          <p class="order-card__code">${escapeHtml(order.code)}</p>
          <p class="order-card__date">${formatDate(order.createdAt)} · ${itemCount} sản phẩm</p>
        </div>
        <div class="order-card__head-right">
          <span class="badge ${status.className}">${status.label}</span>
          <p class="order-card__total">${formatPrice(order.totals.total)}</p>
        </div>
      </header>

      <div class="order-card__thumbs">
        ${order.lines
          .slice(0, 5)
          .map(
            (line) => `
          <img src="${escapeHtml(line.image)}" alt="${escapeHtml(line.name)}"
               title="${escapeHtml(line.name)}" loading="lazy">`
          )
          .join('')}
        ${order.lines.length > 5
          ? `<span class="order-card__more">+${order.lines.length - 5}</span>`
          : ''}
      </div>

      <div class="order-card__actions">
        <button class="btn btn--ghost btn--sm" type="button" data-toggle="${escapeHtml(order.code)}"
                aria-expanded="false">
          <i class="fa-solid fa-chevron-down" aria-hidden="true"></i> Xem chi tiết
        </button>
        <button class="btn btn--sm" type="button" data-reorder="${escapeHtml(order.code)}">
          <i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Mua lại
        </button>
      </div>

      <div class="order-card__detail" hidden>
        <div class="order-review" style="max-height:none">
          ${order.lines
            .map((line) => {
              const variant = [line.color, line.size].filter(Boolean).join(' • ');
              return `
              <div class="order-review__line">
                <img src="${escapeHtml(line.image)}" alt="" loading="lazy">
                <div>
                  <p class="cart-line__title">
                    <a href="product.html?id=${encodeURIComponent(line.id)}">${escapeHtml(line.name)}</a>
                  </p>
                  <p class="cart-line__meta">
                    ${variant ? `${escapeHtml(variant)} • ` : ''}SL: ${line.quantity}
                  </p>
                </div>
                <strong>${formatPrice(line.price * line.quantity)}</strong>
              </div>`;
            })
            .join('')}
        </div>

        <dl class="order-card__meta">
          <div><dt>Người nhận</dt><dd>${escapeHtml(order.customer.fullName)}</dd></div>
          <div><dt>Điện thoại</dt><dd>${escapeHtml(order.customer.phone)}</dd></div>
          <div><dt>Địa chỉ</dt><dd>${escapeHtml(
            [order.customer.address, order.customer.district, order.customer.city]
              .filter(Boolean)
              .join(', ')
          )}</dd></div>
          <div><dt>Thanh toán</dt><dd>${escapeHtml(order.payment.label)}</dd></div>
          ${order.customer.note
            ? `<div><dt>Ghi chú</dt><dd>${escapeHtml(order.customer.note)}</dd></div>`
            : ''}
          <div><dt>Tạm tính</dt><dd>${formatPrice(order.totals.subtotal)}</dd></div>
          ${order.totals.discount > 0
            ? `<div><dt>Giảm giá</dt><dd>-${formatPrice(order.totals.discount)}</dd></div>`
            : ''}
          <div><dt>Vận chuyển</dt><dd>${
            order.totals.shipping === 0 ? 'Miễn phí' : formatPrice(order.totals.shipping)
          }</dd></div>
          <div><dt>Tổng cộng</dt><dd><strong>${formatPrice(order.totals.total)}</strong></dd></div>
        </dl>
      </div>
    </article>
  `;
}

function getOrders() {
  const stored = readJson(STORAGE_KEYS.orders, []);
  return Array.isArray(stored) ? stored.filter((order) => order?.code && order?.lines) : [];
}

function renderOrders() {
  const root = $('#orders-root');
  if (!root) return;

  const all = getOrders();
  const needle = normalizeText(query);
  const orders = needle
    ? all.filter(
        (order) =>
          normalizeText(order.code).includes(needle) ||
          normalizeText(order.customer?.fullName).includes(needle) ||
          order.lines.some((line) => normalizeText(line.name).includes(needle))
      )
    : all;

  const summary = $('#orders-summary');
  if (summary) {
    summary.textContent = all.length
      ? `${orders.length}/${all.length} đơn hàng`
      : 'Chưa có đơn hàng nào';
  }

  const tools = $('#orders-tools');
  if (tools) tools.hidden = all.length === 0;

  if (!all.length) {
    render(
      root,
      `<div class="empty-state">
        <span class="empty-state__icon"><i class="fa-solid fa-receipt" aria-hidden="true"></i></span>
        <p class="empty-state__title">Bạn chưa có đơn hàng nào</p>
        <p>Các đơn bạn đặt sẽ được lưu lại tại đây để tiện theo dõi và mua lại.</p>
        <a class="btn" href="shop.html">Bắt đầu mua sắm</a>
      </div>`
    );
    return;
  }

  if (!orders.length) {
    render(
      root,
      `<div class="empty-state">
        <span class="empty-state__icon"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></span>
        <p class="empty-state__title">Không tìm thấy đơn hàng phù hợp</p>
        <p>Thử tìm bằng mã đơn (ví dụ <strong>DH-XXXXXXXX</strong>) hoặc tên sản phẩm.</p>
      </div>`
    );
    return;
  }

  render(root, orders.map(orderCardHtml).join(''));
}

/** Put every still-available line of a past order back in the cart. */
function reorder(code) {
  const order = getOrders().find((item) => item.code === code);
  if (!order) return;

  let added = 0;
  let unavailable = 0;

  order.lines.forEach((line) => {
    const product = catalog.byId.get(line.id);
    if (!product || !product.inStock) {
      unavailable += 1;
      return;
    }
    const result = cart.addItem(product, {
      quantity: line.quantity,
      size: line.size,
      color: line.color,
    });
    if (result.ok) added += 1;
    else unavailable += 1;
  });

  if (added) {
    toast.success(
      `Đã thêm lại ${added} sản phẩm vào giỏ`,
      unavailable ? `${unavailable} sản phẩm không còn khả dụng.` : ''
    );
  } else {
    toast.error('Không thêm được sản phẩm nào', 'Các sản phẩm trong đơn này đã hết hàng.');
  }
}

export async function init() {
  const root = $('#orders-root');
  if (!root) return;

  catalog = await loadCatalog();

  delegate(root, 'click', '[data-toggle]', (event, button) => {
    const card = button.closest('.order-card');
    const detail = card?.querySelector('.order-card__detail');
    if (!detail) return;

    const open = detail.hidden;
    detail.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.innerHTML = open
      ? '<i class="fa-solid fa-chevron-up" aria-hidden="true"></i> Thu gọn'
      : '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i> Xem chi tiết';
  });

  delegate(root, 'click', '[data-reorder]', (event, button) => {
    reorder(button.dataset.reorder);
  });

  $('#order-search')?.addEventListener(
    'input',
    debounce((event) => {
      query = event.target.value;
      renderOrders();
    }, 220)
  );

  $('#clear-orders')?.addEventListener('click', () => {
    if (!window.confirm('Xoá toàn bộ lịch sử đơn hàng trên trình duyệt này?')) return;
    writeJson(STORAGE_KEYS.orders, []);
    query = '';
    const search = $('#order-search');
    if (search) search.value = '';
    renderOrders();
    toast.info('Đã xoá lịch sử đơn hàng');
  });

  renderOrders();
}

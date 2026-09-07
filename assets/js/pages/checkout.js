/**
 * checkout.js — shipping details, payment method and order placement.
 *
 * The old checkout.html had no form at all: it listed the cart again and
 * showed a QR image, with no way to say where the order should go. This page
 * collects and validates shipping details, then records the order.
 */

import { $, $$, escapeHtml, render } from '../core/dom.js';
import { formatPrice, generateOrderCode } from '../core/format.js';
import * as cart from '../features/cart.js';
import { session, writeJson, readJson, STORAGE_KEYS } from '../core/storage.js';
import { saveOrder } from '../features/auth.js';
import { toast } from '../core/toast.js';

const PAYMENT_METHODS = {
  cod: 'Thanh toán khi nhận hàng (COD)',
  bank: 'Chuyển khoản ngân hàng',
  momo: 'Ví điện tử MoMo',
};

/** Each rule returns an error message, or '' when the value is acceptable. */
const VALIDATORS = {
  fullName: (value) =>
    value.trim().length < 2 ? 'Vui lòng nhập họ tên người nhận.' : '',
  phone: (value) =>
    /^(0|\+84)(3|5|7|8|9)\d{8}$/.test(value.replace(/[\s.]/g, ''))
      ? ''
      : 'Số điện thoại không hợp lệ (ví dụ: 0912345678).',
  email: (value) =>
    !value.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
      ? ''
      : 'Địa chỉ email không hợp lệ.',
  city: (value) => (value.trim() ? '' : 'Vui lòng nhập tỉnh/thành phố.'),
  district: (value) => (value.trim() ? '' : 'Vui lòng nhập quận/huyện.'),
  address: (value) =>
    value.trim().length < 5 ? 'Vui lòng nhập địa chỉ chi tiết.' : '',
};

function setFieldError(input, message) {
  const field = input.closest('.field');
  const errorNode = field?.querySelector('.field__error');
  if (errorNode) errorNode.textContent = message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  return !message;
}

function validateField(input) {
  const rule = VALIDATORS[input.name];
  if (!rule) return true;
  return setFieldError(input, rule(input.value));
}

function validateForm(form) {
  const inputs = $$('[name]', form).filter((input) => VALIDATORS[input.name]);
  // Validate every field (rather than stopping at the first) so the shopper
  // sees all the problems at once.
  return inputs.map(validateField).every(Boolean) ? inputs : null;
}

/* ------------------------------------------------------------- rendering */

function renderReview(state) {
  const host = $('#order-review');
  const totalsHost = $('#order-totals');
  if (!host || !totalsHost) return;

  if (!state.lines.length) {
    render(host, '<p class="cart-line__meta">Giỏ hàng trống.</p>');
    totalsHost.innerHTML = '';
    return;
  }

  host.innerHTML = state.lines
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
    .join('');

  const totals = cart.getTotals(state);
  totalsHost.innerHTML = `
    <div class="summary__row"><span>Tạm tính</span><span>${formatPrice(totals.subtotal)}</span></div>
    ${totals.discount > 0
      ? `<div class="summary__row summary__discount">
          <span>Giảm giá (${escapeHtml(totals.coupon?.code ?? '')})</span>
          <span>-${formatPrice(totals.discount)}</span></div>`
      : ''}
    <div class="summary__row"><span>Phí vận chuyển</span>
      <span>${totals.shipping === 0 ? 'Miễn phí' : formatPrice(totals.shipping)}</span></div>
    <div class="summary__row summary__row--total">
      <span>Tổng cộng</span><span>${formatPrice(totals.total)}</span></div>
  `;
}

function bindPaymentMethods() {
  const detail = $('#payment-detail');
  if (!detail) return;

  const paint = () => {
    const method = $('input[name="payment"]:checked')?.value ?? 'cod';

    if (method === 'bank') {
      detail.hidden = false;
      detail.innerHTML = `
        <img src="img/qrcode.jpg" alt="Mã QR chuyển khoản" loading="lazy">
        <p class="cart-line__meta">Quét mã QR hoặc chuyển khoản tới<br>
          <strong>ShopVN — 0943192824 — Vietcombank</strong></p>
        <p class="cart-line__meta">Vui lòng ghi mã đơn hàng trong nội dung chuyển khoản.</p>
      `;
    } else if (method === 'momo') {
      detail.hidden = false;
      detail.innerHTML = `
        <p class="cart-line__meta">Chúng tôi sẽ gửi liên kết thanh toán MoMo tới số điện thoại
        bạn cung cấp sau khi đơn hàng được xác nhận.</p>
      `;
    } else {
      detail.hidden = true;
      detail.innerHTML = '';
    }
  };

  $$('input[name="payment"]').forEach((input) => input.addEventListener('change', paint));
  paint();
}

/** Pre-fill from the last order so a returning shopper does not retype. */
function restoreSavedDetails(form) {
  const saved = readJson('shipping-details', null);
  if (!saved) return;
  Object.entries(saved).forEach(([name, value]) => {
    const input = form.elements[name];
    if (input && typeof value === 'string') input.value = value;
  });
}

export async function init() {
  const form = $('#checkout-form');
  if (!form) return;

  cart.subscribe(renderReview);
  bindPaymentMethods();
  restoreSavedDetails(form);

  // Validate on blur: immediate feedback, but not while still typing.
  $$('[name]', form).forEach((input) => {
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validateField(input);
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const state = cart.getCart();
    if (!state.lines.length) {
      toast.error('Giỏ hàng trống', 'Hãy thêm sản phẩm trước khi thanh toán.');
      return;
    }

    const inputs = validateForm(form);
    if (!inputs) {
      const firstInvalid = $('[aria-invalid="true"]', form);
      firstInvalid?.focus();
      firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast.error('Thông tin chưa hợp lệ', 'Vui lòng kiểm tra lại các ô được đánh dấu.');
      return;
    }

    const submitBtn = $('#place-order', form);
    submitBtn.disabled = true;
    submitBtn.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i> Đang xử lý...';

    const data = Object.fromEntries(new FormData(form).entries());
    const totals = cart.getTotals(state);

    const order = {
      code: generateOrderCode(),
      createdAt: Date.now(),
      status: 'pending',
      customer: {
        fullName: data.fullName,
        phone: data.phone,
        email: data.email ?? '',
        address: data.address,
        district: data.district,
        city: data.city,
        note: data.note ?? '',
      },
      payment: { method: data.payment, label: PAYMENT_METHODS[data.payment] },
      lines: state.lines,
      totals: {
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        total: totals.total,
        coupon: totals.coupon?.code ?? null,
      },
    };

    // Keep the shipping details for next time, but never the payment choice.
    writeJson('shipping-details', {
      fullName: data.fullName,
      phone: data.phone,
      email: data.email ?? '',
      address: data.address,
      district: data.district,
      city: data.city,
    });

    const history = readJson(STORAGE_KEYS.orders, []);
    writeJson(STORAGE_KEYS.orders, [order, ...history].slice(0, 20));
    session.write(STORAGE_KEYS.lastOrder, order);

    // Best-effort: only succeeds when the shopper is signed in.
    await saveOrder(order);

    cart.clearCart();
    window.location.href = 'order-success.html';
  });
}

/**
 * quick-view.js — modal preview with size/colour/quantity selection.
 *
 * The "Quick View" eye icon existed in the old markup but pointed at `#`.
 *
 * The modal element and its click handler are created exactly once; opening it
 * only swaps the contents. Binding per-open would stack a new listener on the
 * same element each time, so the second open would add two items to the cart.
 */

import { $, escapeHtml, lockScroll, trapFocus } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import { ratingHtml } from './product-card.js';
import * as cart from '../features/cart.js';
import { toast } from '../core/toast.js';

let modal;
let body;
let releaseFocus = null;

/** Which product the modal is currently showing, and the chosen variant. */
const current = { product: null, size: '', color: '', };

function bodyHtml(product) {
  const sizes = product.sizes ?? [];
  const colors = product.colors ?? [];

  return `
    <div class="product" style="gap: var(--sp-8)">
      <div>
        <div class="gallery__main">
          <img class="gallery__img" id="qv-image" src="${escapeHtml(product.images?.[0] ?? '')}"
               alt="${escapeHtml(product.name)}">
        </div>
        ${product.images?.length > 1 ? `
        <div class="gallery__thumbs">
          ${product.images
            .map(
              (src, index) => `
            <button class="gallery__thumb${index === 0 ? ' is-active' : ''}" type="button"
                    data-qv-thumb="${escapeHtml(src)}" aria-label="Ảnh ${index + 1}">
              <img src="${escapeHtml(src)}" alt="" loading="lazy">
            </button>`
            )
            .join('')}
        </div>` : ''}
      </div>

      <div>
        <p class="product__brand">${escapeHtml(product.brand)}</p>
        <h2 class="product__title" style="font-size: var(--fs-2xl)">${escapeHtml(product.name)}</h2>

        <div class="product__meta-row">
          ${ratingHtml(product.rating, product.reviewCount)}
          <span class="badge ${product.inStock ? 'badge--stock' : 'badge--out'}">
            ${product.inStock ? `Còn ${product.stock} sản phẩm` : 'Hết hàng'}
          </span>
        </div>

        <div class="product__price">
          <span class="price">
            <span class="price__now">${formatPrice(product.price)}</span>
            ${product.oldPrice ? `<span class="price__was">${formatPrice(product.oldPrice)}</span>` : ''}
            ${product.discount > 0 ? `<span class="price__off">-${product.discount}%</span>` : ''}
          </span>
        </div>

        <p class="product__desc">${escapeHtml(product.description)}</p>

        ${colors.length ? `
        <div class="option-block">
          <div class="option-block__label">Màu sắc
            <span class="option-block__value" id="qv-color-label">${escapeHtml(colors[0].name)}</span>
          </div>
          <div class="swatch-row">
            ${colors
              .map(
                (color, index) => `
              <button class="swatch${index === 0 ? ' is-active' : ''}" type="button"
                      data-qv-color="${escapeHtml(color.name)}"
                      style="background:${escapeHtml(color.hex)}"
                      aria-label="Màu ${escapeHtml(color.name)}"></button>`
              )
              .join('')}
          </div>
        </div>` : ''}

        ${sizes.length ? `
        <div class="option-block">
          <div class="option-block__label">Kích cỡ</div>
          <div class="swatch-row">
            ${sizes
              .map(
                (size, index) => `
              <button class="size-btn${index === 0 ? ' is-active' : ''}" type="button"
                      data-qv-size="${escapeHtml(size)}">${escapeHtml(size)}</button>`
              )
              .join('')}
          </div>
        </div>` : ''}

        <div class="product__buy">
          <div class="stepper">
            <button class="stepper__btn" type="button" data-qv-step="-1" aria-label="Giảm số lượng">
              <i class="fa-solid fa-minus" aria-hidden="true"></i>
            </button>
            <input class="stepper__input" id="qv-qty" type="number" value="1" min="1"
                   max="${product.stock}" aria-label="Số lượng">
            <button class="stepper__btn" type="button" data-qv-step="1" aria-label="Tăng số lượng">
              <i class="fa-solid fa-plus" aria-hidden="true"></i>
            </button>
          </div>
          <button class="btn" type="button" id="qv-add"${product.inStock ? '' : ' disabled'}>
            <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i> Thêm vào giỏ
          </button>
        </div>

        <a class="btn btn--ghost btn--block" href="product.html?id=${encodeURIComponent(product.id)}">
          Xem chi tiết đầy đủ
        </a>
      </div>
    </div>
  `;
}

function onBodyClick(event) {
  const product = current.product;
  if (!product) return;

  const thumb = event.target.closest('[data-qv-thumb]');
  if (thumb) {
    $('#qv-image', body).src = thumb.dataset.qvThumb;
    body.querySelectorAll('.gallery__thumb').forEach((el) => el.classList.remove('is-active'));
    thumb.classList.add('is-active');
    return;
  }

  const colorBtn = event.target.closest('[data-qv-color]');
  if (colorBtn) {
    current.color = colorBtn.dataset.qvColor;
    body.querySelectorAll('.swatch').forEach((el) => el.classList.remove('is-active'));
    colorBtn.classList.add('is-active');
    const label = $('#qv-color-label', body);
    if (label) label.textContent = current.color;
    return;
  }

  const sizeBtn = event.target.closest('[data-qv-size]');
  if (sizeBtn) {
    current.size = sizeBtn.dataset.qvSize;
    body.querySelectorAll('.size-btn').forEach((el) => el.classList.remove('is-active'));
    sizeBtn.classList.add('is-active');
    return;
  }

  const qtyInput = $('#qv-qty', body);

  const stepBtn = event.target.closest('[data-qv-step]');
  if (stepBtn && qtyInput) {
    const next = Number(qtyInput.value) + Number(stepBtn.dataset.qvStep);
    qtyInput.value = String(Math.max(1, Math.min(product.stock, next)));
    return;
  }

  if (event.target.closest('#qv-add')) {
    const result = cart.addItem(product, {
      quantity: Number(qtyInput?.value) || 1,
      size: current.size,
      color: current.color,
    });

    if (result.ok) {
      toast.success('Đã thêm vào giỏ hàng', product.name);
      closeQuickView();
    } else if (result.reason === 'stock-limit') {
      toast.error('Không đủ hàng', `Chỉ còn ${result.quantity} sản phẩm trong kho.`);
    } else {
      toast.error('Sản phẩm đã hết hàng', product.name);
    }
  }
}

function ensureModal() {
  // Rebuild if the cached node is detached (e.g. the document was replaced).
  if (modal && document.body.contains(modal)) return modal;

  modal = document.createElement('div');
  modal.className = 'modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Xem nhanh sản phẩm');
  modal.innerHTML = `
    <div class="modal__backdrop" data-close></div>
    <div class="modal__panel">
      <button class="modal__close" type="button" data-close aria-label="Đóng">
        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
      </button>
      <div class="quick-view-body"></div>
    </div>
  `;

  modal.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) closeQuickView();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal.classList.contains('is-open')) closeQuickView();
  });

  document.body.append(modal);
  body = $('.quick-view-body', modal);
  body.addEventListener('click', onBodyClick);

  return modal;
}

export function closeQuickView() {
  if (!modal?.classList.contains('is-open')) return;
  modal.classList.remove('is-open');
  lockScroll(false);
  releaseFocus?.();
  releaseFocus = null;
  current.product = null;
}

export function openQuickView(product) {
  const node = ensureModal();

  current.product = product;
  current.size = product.sizes?.[0] ?? '';
  current.color = product.colors?.[0]?.name ?? '';

  body.innerHTML = bodyHtml(product);

  node.classList.add('is-open');
  lockScroll(true);
  releaseFocus = trapFocus(node);
}

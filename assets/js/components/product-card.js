/**
 * product-card.js — one card template used by every listing on the site.
 *
 * The old build repeated ~40 lines of card markup for each of 24 products in
 * index.html and again in shop.html. There is now exactly one template, and
 * card interactions are handled by a single delegated listener per grid rather
 * than one listener per button.
 */

import { escapeHtml, delegate } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import * as cart from '../features/cart.js';
import * as wishlist from '../features/wishlist.js';
import * as compare from '../features/compare.js';
import { toast } from '../core/toast.js';
import { openQuickView } from './quick-view.js';

const BADGE_CLASS = {
  new: 'badge--new',
  hot: 'badge--hot',
  deals: 'badge--deals',
};

export function ratingHtml(rating, reviewCount) {
  const percent = Math.max(0, Math.min(100, (Number(rating) / 5) * 100));
  return `
    <span class="rating">
      <span class="rating__stars" role="img" aria-label="${rating} trên 5 sao">
        <span class="rating__fill" style="width:${percent}%"></span>
      </span>
      ${reviewCount != null ? `<span class="rating__count">(${reviewCount})</span>` : ''}
    </span>
  `;
}

export function priceHtml(product) {
  return `
    <span class="price">
      <span class="price__now">${formatPrice(product.price)}</span>
      ${product.oldPrice ? `<span class="price__was">${formatPrice(product.oldPrice)}</span>` : ''}
    </span>
  `;
}

/**
 * @param {object} product
 * @param {object} [options]
 * @param {boolean} [options.compact] Hide secondary actions (used in rails).
 */
export function productCardHtml(product, { compact = false } = {}) {
  const href = `product.html?id=${encodeURIComponent(product.id)}`;
  const saved = wishlist.has(product.id);
  const images = product.images ?? [];
  const alt = escapeHtml(product.name);

  const flag = product.tags?.find((tag) => BADGE_CLASS[tag]);
  const flags = [
    product.discount > 0
      ? `<span class="badge badge--sale">-${product.discount}%</span>`
      : '',
    flag ? `<span class="badge ${BADGE_CLASS[flag]}">${escapeHtml(
        product.tagNames[product.tags.indexOf(flag)] ?? flag
      )}</span>` : '',
    !product.inStock ? '<span class="badge badge--out">Hết hàng</span>' : '',
  ]
    .filter(Boolean)
    .join('');

  return `
    <article class="product-card${images.length < 2 ? ' product-card--single' : ''}" data-product-id="${escapeHtml(product.id)}">
      <a class="product-card__media" href="${href}" aria-label="${alt}">
        <img class="product-card__img product-card__img--main" src="${escapeHtml(images[0] ?? '')}"
             alt="${alt}" loading="lazy" decoding="async" width="400" height="400">
        ${images[1]
          ? `<img class="product-card__img product-card__img--alt" src="${escapeHtml(images[1])}"
                  alt="" aria-hidden="true" loading="lazy" decoding="async" width="400" height="400">`
          : ''}
        <span class="product-card__flags">${flags}</span>
      </a>

      ${compact ? '' : `
      <div class="product-card__actions">
        <button class="icon-btn${saved ? ' is-active' : ''}" type="button"
                data-action="wishlist" data-id="${escapeHtml(product.id)}"
                aria-pressed="${saved}" aria-label="Lưu vào danh sách yêu thích">
          <i class="fa-${saved ? 'solid' : 'regular'} fa-heart" aria-hidden="true"></i>
        </button>
        <button class="icon-btn" type="button" data-action="quick-view" data-id="${escapeHtml(product.id)}"
                aria-label="Xem nhanh ${alt}">
          <i class="fa-regular fa-eye" aria-hidden="true"></i>
        </button>
        <button class="icon-btn${compare.has(product.id) ? ' is-comparing' : ''}" type="button"
                data-action="compare" data-id="${escapeHtml(product.id)}"
                aria-pressed="${compare.has(product.id)}" aria-label="So sánh ${alt}">
          <i class="fa-solid fa-code-compare" aria-hidden="true"></i>
        </button>
      </div>`}

      <div class="product-card__body">
        <span class="product-card__eyebrow">${escapeHtml(product.brand)}</span>
        <h3 class="product-card__title"><a href="${href}">${alt}</a></h3>
        ${ratingHtml(product.rating, product.reviewCount)}
        <div class="product-card__foot">
          ${priceHtml(product)}
          <button class="icon-btn" type="button" data-action="add-to-cart" data-id="${escapeHtml(product.id)}"
                  aria-label="Thêm ${alt} vào giỏ hàng"${product.inStock ? '' : ' disabled'}>
            <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </article>
  `;
}

export function skeletonGridHtml(count = 8) {
  return Array.from({ length: count }, () => '<div class="skeleton skeleton-card"></div>').join('');
}

/**
 * Wire card actions for a container. Safe to call once on a container whose
 * contents are re-rendered many times.
 *
 * @param {HTMLElement} container
 * @param {(id: string) => object|undefined} lookup Resolve a product by id.
 */
export function bindCardActions(container, lookup) {
  if (!container || container.dataset.cardsBound === 'true') return;
  container.dataset.cardsBound = 'true';

  delegate(container, 'click', '[data-action="add-to-cart"]', (event, button) => {
    event.preventDefault();
    const product = lookup(button.dataset.id);
    if (!product) return;

    const result = cart.addItem(product, { quantity: 1, size: product.sizes?.[0] ?? '' });
    if (result.ok) {
      toast.success('Đã thêm vào giỏ hàng', product.name);
    } else if (result.reason === 'stock-limit') {
      toast.error('Không đủ hàng', `Chỉ còn ${result.quantity} sản phẩm trong kho.`);
    } else {
      toast.error('Sản phẩm đã hết hàng', product.name);
    }
  });

  delegate(container, 'click', '[data-action="wishlist"]', (event, button) => {
    event.preventDefault();
    const product = lookup(button.dataset.id);
    if (!product) return;

    const saved = wishlist.toggle(product.id);
    button.classList.toggle('is-active', saved);
    button.setAttribute('aria-pressed', String(saved));
    const icon = button.querySelector('i');
    if (icon) icon.className = `fa-${saved ? 'solid' : 'regular'} fa-heart`;

    toast.info(
      saved ? 'Đã lưu vào yêu thích' : 'Đã bỏ khỏi yêu thích',
      product.name
    );
  });

  delegate(container, 'click', '[data-action="compare"]', (event, button) => {
    event.preventDefault();
    const product = lookup(button.dataset.id);
    if (!product) return;

    const result = compare.toggle(product.id);
    if (!result.ok) {
      toast.error(
        'Chỉ so sánh được tối đa 4 sản phẩm',
        'Hãy bỏ bớt một sản phẩm khỏi danh sách so sánh.'
      );
      return;
    }

    button.classList.toggle('is-comparing', result.added);
    button.setAttribute('aria-pressed', String(result.added));
    toast.info(
      result.added ? 'Đã thêm vào so sánh' : 'Đã bỏ khỏi so sánh',
      product.name
    );
  });

  delegate(container, 'click', '[data-action="quick-view"]', (event, button) => {
    event.preventDefault();
    const product = lookup(button.dataset.id);
    if (product) openQuickView(product);
  });
}

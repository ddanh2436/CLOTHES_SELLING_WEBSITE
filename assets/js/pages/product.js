/**
 * product.js — the product detail page.
 *
 * This one file replaces details.html plus details2.html … details24.html —
 * 25 near-identical files totalling ~380 KB, where fixing a typo meant editing
 * all 25. The product is now selected with `?id=` and rendered from data.
 */

import { $, escapeHtml, render } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import { loadCatalog, getRelated } from '../data/catalog.js';
import { productCardHtml, bindCardActions, ratingHtml } from '../components/product-card.js';
import { initAllRails } from '../components/rail.js';
import * as cart from '../features/cart.js';
import * as wishlist from '../features/wishlist.js';
import { openCartDrawer } from '../components/cart-drawer.js';
import { toast } from '../core/toast.js';
import { readJson, writeJson, STORAGE_KEYS } from '../core/storage.js';

const selection = { size: '', color: '', quantity: 1 };
let product;

function notFound() {
  render(
    $('#product-root'),
    `<div class="empty-state">
      <span class="empty-state__icon"><i class="fa-solid fa-box-open" aria-hidden="true"></i></span>
      <p class="empty-state__title">Không tìm thấy sản phẩm</p>
      <p>Sản phẩm bạn tìm có thể đã bị gỡ hoặc đường dẫn không đúng.</p>
      <a class="btn" href="shop.html">Quay lại cửa hàng</a>
    </div>`
  );
}

function renderBreadcrumb() {
  const host = $('#breadcrumb');
  if (!host) return;
  host.innerHTML = `
    <li><a href="index.html">Trang chủ</a></li>
    <li><a href="shop.html?category=${encodeURIComponent(product.category)}">${escapeHtml(
      product.categoryName
    )}</a></li>
    <li class="breadcrumb__current">${escapeHtml(product.name)}</li>
  `;
}

function renderGallery() {
  const images = product.images ?? [];
  return `
    <div>
      <div class="gallery__main">
        <img class="gallery__img" id="main-image" src="${escapeHtml(images[0] ?? '')}"
             alt="${escapeHtml(product.name)}" width="800" height="1000">
      </div>
      ${images.length > 1
        ? `<div class="gallery__thumbs">
            ${images
              .map(
                (src, index) => `
              <button class="gallery__thumb${index === 0 ? ' is-active' : ''}" type="button"
                      data-thumb="${escapeHtml(src)}" aria-label="Xem ảnh ${index + 1}">
                <img src="${escapeHtml(src)}" alt="" loading="lazy">
              </button>`
              )
              .join('')}
          </div>`
        : ''}
    </div>
  `;
}

function renderInfo() {
  const colors = product.colors ?? [];
  const sizes = product.sizes ?? [];
  const saved = wishlist.has(product.id);

  return `
    <div>
      <p class="product__brand">${escapeHtml(product.brand)}</p>
      <h1 class="product__title">${escapeHtml(product.name)}</h1>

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
          ${product.discount > 0 ? `<span class="price__off">Tiết kiệm ${product.discount}%</span>` : ''}
        </span>
      </div>

      <p class="product__desc">${escapeHtml(product.description)}</p>

      <ul class="product__highlights">
        ${(product.highlights ?? [])
          .map(
            (item) => `<li><i class="fa-solid fa-check" aria-hidden="true"></i>${escapeHtml(item)}</li>`
          )
          .join('')}
      </ul>

      ${colors.length
        ? `<div class="option-block">
            <div class="option-block__label">Màu sắc
              <span class="option-block__value" id="color-label">${escapeHtml(colors[0].name)}</span>
            </div>
            <div class="swatch-row" id="color-row">
              ${colors
                .map(
                  (color, index) => `
                <button class="swatch${index === 0 ? ' is-active' : ''}" type="button"
                        data-color="${escapeHtml(color.name)}" style="background:${escapeHtml(color.hex)}"
                        aria-label="Màu ${escapeHtml(color.name)}"
                        aria-pressed="${index === 0}"></button>`
                )
                .join('')}
            </div>
          </div>`
        : ''}

      ${sizes.length
        ? `<div class="option-block">
            <div class="option-block__label">Kích cỡ</div>
            <div class="swatch-row" id="size-row">
              ${sizes
                .map(
                  (size, index) => `
                <button class="size-btn${index === 0 ? ' is-active' : ''}" type="button"
                        data-size="${escapeHtml(size)}" aria-pressed="${index === 0}">${escapeHtml(size)}</button>`
                )
                .join('')}
            </div>
          </div>`
        : ''}

      <div class="product__buy">
        <div class="stepper">
          <button class="stepper__btn" type="button" data-step="-1" aria-label="Giảm số lượng">
            <i class="fa-solid fa-minus" aria-hidden="true"></i>
          </button>
          <input class="stepper__input" id="qty-input" type="number" value="1" min="1"
                 max="${product.stock}" aria-label="Số lượng">
          <button class="stepper__btn" type="button" data-step="1" aria-label="Tăng số lượng">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
          </button>
        </div>

        <button class="btn" type="button" id="add-to-cart"${product.inStock ? '' : ' disabled'}>
          <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i>
          ${product.inStock ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
        </button>

        <button class="icon-btn${saved ? ' is-active' : ''}" type="button" id="wishlist-toggle"
                aria-pressed="${saved}" aria-label="Lưu vào yêu thích">
          <i class="fa-${saved ? 'solid' : 'regular'} fa-heart" aria-hidden="true"></i>
        </button>
      </div>

      <button class="btn btn--accent btn--block" type="button" id="buy-now"${
        product.inStock ? '' : ' disabled'
      }>Mua ngay</button>

      <ul class="product__meta">
        <li><strong>Mã sản phẩm:</strong>${escapeHtml(product.sku)}</li>
        <li><strong>Danh mục:</strong>${escapeHtml(product.categoryName)}</li>
        <li><strong>Thẻ:</strong>${escapeHtml((product.tagNames ?? []).join(', ') || 'Không có')}</li>
      </ul>
    </div>
  `;
}

function renderTabs() {
  const host = $('#detail-tabs');
  if (!host) return;

  host.innerHTML = `
    <div class="detail-tabs__nav" role="tablist">
      <button class="detail-tabs__btn" type="button" role="tab" id="tab-desc"
              aria-controls="panel-desc" aria-selected="true">Mô tả</button>
      <button class="detail-tabs__btn" type="button" role="tab" id="tab-spec"
              aria-controls="panel-spec" aria-selected="false">Thông số</button>
      <button class="detail-tabs__btn" type="button" role="tab" id="tab-ship"
              aria-controls="panel-ship" aria-selected="false">Vận chuyển &amp; đổi trả</button>
    </div>

    <div class="prose" role="tabpanel" id="panel-desc" aria-labelledby="tab-desc">
      <p>${escapeHtml(product.description)}</p>
      <p>${(product.highlights ?? []).map(escapeHtml).join(' ')}</p>
    </div>

    <div role="tabpanel" id="panel-spec" aria-labelledby="tab-spec" hidden>
      <table class="spec-table">
        <tbody>
          <tr><th>Thương hiệu</th><td>${escapeHtml(product.brand)}</td></tr>
          <tr><th>Danh mục</th><td>${escapeHtml(product.categoryName)}</td></tr>
          <tr><th>Mã sản phẩm</th><td>${escapeHtml(product.sku)}</td></tr>
          <tr><th>Kích cỡ có sẵn</th><td>${
            product.sizes?.length ? escapeHtml(product.sizes.join(', ')) : 'Freesize'
          }</td></tr>
          <tr><th>Màu sắc</th><td>${
            product.colors?.length
              ? escapeHtml(product.colors.map((color) => color.name).join(', '))
              : 'Theo ảnh'
          }</td></tr>
          <tr><th>Tồn kho</th><td>${product.stock} sản phẩm</td></tr>
        </tbody>
      </table>
    </div>

    <div class="prose" role="tabpanel" id="panel-ship" aria-labelledby="tab-ship" hidden>
      <p>Đơn hàng được xử lý trong vòng 24 giờ làm việc. Thời gian giao dự kiến 2–4 ngày tại
         nội thành và 3–7 ngày với các tỉnh thành khác.</p>
      <p>Miễn phí vận chuyển cho đơn hàng từ ${formatPrice(500000)}. Phí vận chuyển tiêu chuẩn
         là ${formatPrice(30000)}.</p>
      <p>Đổi trả miễn phí trong 30 ngày với sản phẩm còn nguyên tem mác và chưa qua sử dụng.</p>
    </div>
  `;

  host.querySelector('.detail-tabs__nav').addEventListener('click', (event) => {
    const button = event.target.closest('[role="tab"]');
    if (!button) return;
    host.querySelectorAll('[role="tab"]').forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab === button));
    });
    host.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
      panel.hidden = panel.id !== button.getAttribute('aria-controls');
    });
  });
}

/* ------------------------------------------------------- recently viewed */

function trackRecentlyViewed(id) {
  const history = readJson(STORAGE_KEYS.recentlyViewed, []);
  const next = [id, ...history.filter((item) => item !== id)].slice(0, 8);
  writeJson(STORAGE_KEYS.recentlyViewed, next);
  return history.filter((item) => item !== id);
}

function renderRecentlyViewed(catalog, ids) {
  const section = $('#recently-viewed');
  const track = $('#recent-track');
  if (!section || !track) return;

  const products = ids.map((id) => catalog.byId.get(id)).filter(Boolean).slice(0, 6);
  if (!products.length) {
    section.hidden = true;
    return;
  }
  section.hidden = false;
  render(track, products.map((item) => productCardHtml(item)).join(''));
  bindCardActions(track, (id) => catalog.byId.get(id));
}

/* ------------------------------------------------------------------ wiring */

function addCurrentSelectionToCart() {
  const result = cart.addItem(product, {
    quantity: selection.quantity,
    size: selection.size,
    color: selection.color,
  });

  if (result.ok) {
    toast.success('Đã thêm vào giỏ hàng', product.name);
    return true;
  }
  if (result.reason === 'stock-limit') {
    toast.error('Không đủ hàng', `Chỉ còn ${result.quantity} sản phẩm trong kho.`);
  } else {
    toast.error('Sản phẩm đã hết hàng', product.name);
  }
  return false;
}

function bindInteractions() {
  const root = $('#product-root');
  if (!root) return;

  const qtyInput = $('#qty-input');

  root.addEventListener('click', (event) => {
    const thumb = event.target.closest('[data-thumb]');
    if (thumb) {
      $('#main-image').src = thumb.dataset.thumb;
      root.querySelectorAll('.gallery__thumb').forEach((el) => el.classList.remove('is-active'));
      thumb.classList.add('is-active');
      return;
    }

    const colorBtn = event.target.closest('[data-color]');
    if (colorBtn) {
      selection.color = colorBtn.dataset.color;
      root.querySelectorAll('#color-row .swatch').forEach((el) => {
        el.classList.toggle('is-active', el === colorBtn);
        el.setAttribute('aria-pressed', String(el === colorBtn));
      });
      const label = $('#color-label');
      if (label) label.textContent = selection.color;
      return;
    }

    const sizeBtn = event.target.closest('[data-size]');
    if (sizeBtn) {
      selection.size = sizeBtn.dataset.size;
      root.querySelectorAll('#size-row .size-btn').forEach((el) => {
        el.classList.toggle('is-active', el === sizeBtn);
        el.setAttribute('aria-pressed', String(el === sizeBtn));
      });
      return;
    }

    const stepBtn = event.target.closest('[data-step]');
    if (stepBtn && qtyInput) {
      const next = Number(qtyInput.value) + Number(stepBtn.dataset.step);
      qtyInput.value = String(Math.max(1, Math.min(product.stock, next)));
      selection.quantity = Number(qtyInput.value);
      return;
    }

    if (event.target.closest('#add-to-cart')) {
      if (addCurrentSelectionToCart()) openCartDrawer();
      return;
    }

    if (event.target.closest('#buy-now')) {
      if (addCurrentSelectionToCart()) window.location.href = 'checkout.html';
      return;
    }

    const wishBtn = event.target.closest('#wishlist-toggle');
    if (wishBtn) {
      const saved = wishlist.toggle(product.id);
      wishBtn.classList.toggle('is-active', saved);
      wishBtn.setAttribute('aria-pressed', String(saved));
      wishBtn.querySelector('i').className = `fa-${saved ? 'solid' : 'regular'} fa-heart`;
      toast.info(saved ? 'Đã lưu vào yêu thích' : 'Đã bỏ khỏi yêu thích', product.name);
    }
  });

  qtyInput?.addEventListener('change', () => {
    const value = Math.max(1, Math.min(product.stock, Number(qtyInput.value) || 1));
    qtyInput.value = String(value);
    selection.quantity = value;
  });
}

export async function init() {
  const id = new URLSearchParams(window.location.search).get('id');
  const catalog = await loadCatalog();
  product = id ? catalog.byId.get(id) : null;

  if (!product) {
    notFound();
    document.title = 'Không tìm thấy sản phẩm — ShopVN';
    return;
  }

  document.title = `${product.name} — ShopVN`;
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) metaDescription.content = product.description.slice(0, 160);

  selection.size = product.sizes?.[0] ?? '';
  selection.color = product.colors?.[0]?.name ?? '';
  selection.quantity = 1;

  renderBreadcrumb();
  render($('#product-root'), `<div class="product">${renderGallery()}${renderInfo()}</div>`);
  renderTabs();
  bindInteractions();

  const related = await getRelated(product, 4);
  const relatedHost = $('#related-grid');
  if (relatedHost && related.length) {
    render(relatedHost, related.map((item) => productCardHtml(item)).join(''));
    bindCardActions(relatedHost, (relatedId) => catalog.byId.get(relatedId));
  } else {
    $('#related-section')?.setAttribute('hidden', '');
  }

  const previouslyViewed = trackRecentlyViewed(product.id);
  renderRecentlyViewed(catalog, previouslyViewed);

  initAllRails();
}

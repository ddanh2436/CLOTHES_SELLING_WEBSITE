/**
 * home.js — renders the home page from the catalogue.
 *
 * index.html shrank from ~2,400 lines of hand-copied product markup to a
 * layout skeleton: every card below comes from data/products.json.
 */

import { $, escapeHtml, render } from '../core/dom.js';
import { formatPrice, formatNumber } from '../core/format.js';
import { loadCatalog, queryProducts } from '../data/catalog.js';
import {
  productCardHtml,
  skeletonGridHtml,
  bindCardActions,
  priceHtml,
  ratingHtml,
} from '../components/product-card.js';
import { initAllRails } from '../components/rail.js';

const TABS = [
  { id: 'featured', label: 'Nổi bật' },
  { id: 'selling', label: 'Bán chạy' },
  { id: 'new', label: 'Hàng mới' },
];

const SHOWCASE = [
  { id: 'hot', title: 'Đang hot' },
  { id: 'deals', title: 'Giảm sâu' },
  { id: 'selling', title: 'Bán chạy nhất' },
  { id: 'trendy', title: 'Xu hướng' },
];

function categoryTileHtml(category, count) {
  return `
    <a class="category-tile" href="shop.html?category=${encodeURIComponent(category.id)}">
      <img class="category-tile__img" src="${escapeHtml(category.image)}"
           alt="${escapeHtml(category.name)}" loading="lazy" width="96" height="96">
      <span class="category-tile__name">${escapeHtml(category.name)}</span>
      <span class="category-tile__count">${count} sản phẩm</span>
    </a>
  `;
}

function miniCardHtml(product) {
  return `
    <div class="mini-card">
      <a href="product.html?id=${encodeURIComponent(product.id)}">
        <img class="mini-card__img" src="${escapeHtml(product.images?.[0] ?? '')}"
             alt="${escapeHtml(product.name)}" loading="lazy" width="84" height="96">
      </a>
      <div>
        <a class="mini-card__name" href="product.html?id=${encodeURIComponent(product.id)}">
          ${escapeHtml(product.name)}
        </a>
        ${ratingHtml(product.rating, null)}
        ${priceHtml(product)}
      </div>
    </div>
  `;
}

function renderCategories(catalog) {
  const track = $('#category-track');
  if (!track) return;

  const counts = new Map();
  catalog.products.forEach((product) => {
    counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  });

  render(
    track,
    catalog.categories
      .map((category) => categoryTileHtml(category, counts.get(category.id) ?? 0))
      .join('')
  );
}

function renderTabs(catalog) {
  const tabList = $('#product-tabs');
  const panelHost = $('#product-panels');
  if (!tabList || !panelHost) return;

  const groups = TABS.map((tab) => ({
    ...tab,
    products: queryProducts(catalog.products, { sort: 'rating' })
      .filter((product) => product.tags.includes(tab.id))
      .slice(0, 8),
  })).filter((group) => group.products.length);

  if (!groups.length) return;

  tabList.innerHTML = groups
    .map(
      (group, index) => `
    <button class="tab" type="button" role="tab" id="tab-${group.id}"
            aria-controls="panel-${group.id}" aria-selected="${index === 0}">
      ${group.label}
    </button>`
    )
    .join('');

  panelHost.innerHTML = groups
    .map(
      (group, index) => `
    <div class="tabpanel" role="tabpanel" id="panel-${group.id}"
         aria-labelledby="tab-${group.id}"${index === 0 ? '' : ' hidden'}>
      <div class="card-grid">${group.products.map((p) => productCardHtml(p)).join('')}</div>
    </div>`
    )
    .join('');

  tabList.addEventListener('click', (event) => {
    const button = event.target.closest('[role="tab"]');
    if (!button) return;

    tabList.querySelectorAll('[role="tab"]').forEach((tab) => {
      tab.setAttribute('aria-selected', String(tab === button));
    });
    panelHost.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
      panel.hidden = panel.id !== button.getAttribute('aria-controls');
    });
  });

  // Left/right arrows move between tabs, as expected of a tablist.
  tabList.addEventListener('keydown', (event) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(event.key)) return;
    const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    const next = (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
    tabs[next].click();
  });
}

function renderNewArrivals(catalog) {
  const track = $('#new-track');
  if (!track) return;

  const products = catalog.products.filter((p) => p.tags.includes('new')).slice(0, 10);
  const list = products.length ? products : catalog.products.slice(0, 10);
  render(track, list.map((product) => productCardHtml(product)).join(''));
}

function renderShowcase(catalog) {
  const host = $('#showcase');
  if (!host) return;

  const columns = SHOWCASE.map((column) => {
    const products = catalog.products.filter((p) => p.tags.includes(column.id)).slice(0, 3);
    return { ...column, products };
  }).filter((column) => column.products.length);

  render(
    host,
    columns
      .map(
        (column) => `
      <div>
        <h3 class="showcase__title">${column.title}</h3>
        ${column.products.map(miniCardHtml).join('')}
      </div>`
      )
      .join('')
  );
}

function renderDealHighlight(catalog) {
  const host = $('#deal-highlight');
  if (!host) return;

  const best = [...catalog.products].sort((a, b) => b.discount - a.discount)[0];
  if (!best || best.discount <= 0) {
    host.hidden = true;
    return;
  }

  host.innerHTML = `
    <div class="promo__card promo__card--brand">
      <p class="promo__kicker">Ưu đãi lớn nhất hôm nay</p>
      <h3 class="promo__title">${escapeHtml(best.name)} giảm ${best.discount}%</h3>
      <a class="promo__link" href="product.html?id=${encodeURIComponent(best.id)}">
        Chỉ còn ${formatPrice(best.price)} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </a>
    </div>
    <div class="promo__card promo__card--accent">
      <p class="promo__kicker">Thành viên mới</p>
      <h3 class="promo__title">Nhập mã CHAOBAN giảm thêm 10%</h3>
      <a class="promo__link" href="shop.html">
        Mua sắm ngay <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
      </a>
    </div>
  `;
}

/** Keep the hero figures true as the catalogue grows. */
function renderHeroStats(catalog) {
  const products = $('#stat-products');
  if (!products) return;

  const inStock = catalog.products.filter((product) => product.inStock);
  const average =
    catalog.products.reduce((sum, product) => sum + product.rating, 0) /
    (catalog.products.length || 1);

  products.textContent = `${formatNumber(inStock.length)}+`;
  $('#stat-brands').textContent = formatNumber(catalog.brands.length);
  $('#stat-rating').textContent = `${average.toFixed(1)}★`;
}

export async function init() {
  // Show skeletons while the catalogue request is in flight.
  const firstPanel = $('#product-panels');
  if (firstPanel) firstPanel.innerHTML = `<div class="card-grid">${skeletonGridHtml(8)}</div>`;

  const catalog = await loadCatalog();
  const lookup = (id) => catalog.byId.get(id);

  renderHeroStats(catalog);
  renderCategories(catalog);
  renderTabs(catalog);
  renderNewArrivals(catalog);
  renderShowcase(catalog);
  renderDealHighlight(catalog);

  bindCardActions($('#product-panels'), lookup);
  bindCardActions($('#new-track'), lookup);

  initAllRails();
}

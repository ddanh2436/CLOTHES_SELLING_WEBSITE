/**
 * shop.js — catalogue browsing: filters, sorting, pagination and search.
 *
 * The old shop.html was a static wall of 24 hard-coded cards; the sidebar,
 * the sort dropdown and the search box did nothing. All of that is real now,
 * and the whole state lives in the URL so a filtered view can be shared,
 * bookmarked and navigated with the back button.
 */

import { $, escapeHtml, render, debounce, lockScroll } from '../core/dom.js';
import { formatPrice, formatNumber, parseNumberInput } from '../core/format.js';
import { loadCatalog, queryProducts, SORTS } from '../data/catalog.js';
import { productCardHtml, skeletonGridHtml, bindCardActions } from '../components/product-card.js';

const PER_PAGE = 12;

/** Everything the shop page can be in, serialised to and from the URL. */
const defaultState = {
  categories: [],
  brands: [],
  colors: [],
  minPrice: null,
  maxPrice: null,
  minRating: 0,
  inStockOnly: false,
  onSaleOnly: false,
  query: '',
  sort: 'featured',
  page: 1,
};

let catalog;
let state = { ...defaultState };

function readStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const list = (key) => (params.get(key) ? params.get(key).split(',').filter(Boolean) : []);

  return {
    categories: list('category'),
    brands: list('brand'),
    colors: list('color'),
    minPrice: parseNumberInput(params.get('min')),
    maxPrice: parseNumberInput(params.get('max')),
    minRating: Number(params.get('rating')) || 0,
    inStockOnly: params.get('stock') === '1',
    onSaleOnly: params.get('sale') === '1',
    query: params.get('q') ?? '',
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'featured',
    page: Math.max(1, Number(params.get('page')) || 1),
  };
}

function writeStateToUrl(replace = false) {
  const params = new URLSearchParams();
  if (state.categories.length) params.set('category', state.categories.join(','));
  if (state.brands.length) params.set('brand', state.brands.join(','));
  if (state.colors.length) params.set('color', state.colors.join(','));
  if (state.minPrice != null) params.set('min', String(state.minPrice));
  if (state.maxPrice != null) params.set('max', String(state.maxPrice));
  if (state.minRating) params.set('rating', String(state.minRating));
  if (state.inStockOnly) params.set('stock', '1');
  if (state.onSaleOnly) params.set('sale', '1');
  if (state.query) params.set('q', state.query);
  if (state.sort !== 'featured') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', String(state.page));

  const url = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`;
  if (replace) window.history.replaceState(state, '', url);
  else window.history.pushState(state, '', url);
}

/* --------------------------------------------------------------- sidebar */

function facetCounts(key) {
  // Counts reflect every filter except the facet being counted, so a user can
  // see how many results each option would add rather than a frozen number.
  const criteria = { ...state, page: 1 };
  if (key === 'category') criteria.categories = [];
  if (key === 'brand') criteria.brands = [];
  if (key === 'color') criteria.colors = [];

  const pool = queryProducts(catalog.products, criteria);
  const counts = new Map();

  pool.forEach((product) => {
    if (key === 'color') {
      (product.colors ?? []).forEach((color) => {
        counts.set(color.name, (counts.get(color.name) ?? 0) + 1);
      });
      return;
    }
    const value = key === 'category' ? product.category : product.brand;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });

  return counts;
}

function renderFilters() {
  const host = $('#filter-body');
  if (!host) return;

  const categoryCounts = facetCounts('category');
  const brandCounts = facetCounts('brand');
  const colorCounts = facetCounts('color');

  host.innerHTML = `
    <div class="filter-group">
      <h3 class="filter-group__title">Danh mục</h3>
      <div class="filter-list">
        ${catalog.categories
          .map(
            (category) => `
          <label class="checkbox">
            <input type="checkbox" data-filter="category" value="${escapeHtml(category.id)}"
                   ${state.categories.includes(category.id) ? 'checked' : ''}>
            <span>${escapeHtml(category.name)}</span>
            <span class="filter-list__count">${categoryCounts.get(category.id) ?? 0}</span>
          </label>`
          )
          .join('')}
      </div>
    </div>

    <div class="filter-group">
      <h3 class="filter-group__title">Thương hiệu</h3>
      <div class="filter-list">
        ${catalog.brands
          .map(
            (brand) => `
          <label class="checkbox">
            <input type="checkbox" data-filter="brand" value="${escapeHtml(brand)}"
                   ${state.brands.includes(brand) ? 'checked' : ''}>
            <span>${escapeHtml(brand)}</span>
            <span class="filter-list__count">${brandCounts.get(brand) ?? 0}</span>
          </label>`
          )
          .join('')}
      </div>
    </div>

    <div class="filter-group">
      <h3 class="filter-group__title">Màu sắc</h3>
      <div class="color-facet">
        ${catalog.colors
          .map((color) => {
            const count = colorCounts.get(color.name) ?? 0;
            const active = state.colors.includes(color.name);
            return `
            <button class="color-facet__item${active ? ' is-active' : ''}" type="button"
                    data-color="${escapeHtml(color.name)}" aria-pressed="${active}"
                    title="${escapeHtml(color.name)} (${count} sản phẩm)"
                    ${count ? '' : 'disabled'}>
              <span class="color-facet__dot" style="background:${escapeHtml(color.hex)}"></span>
              <span class="color-facet__name">${escapeHtml(color.name)}</span>
              <span class="filter-list__count">${count}</span>
            </button>`;
          })
          .join('')}
      </div>
    </div>

    <div class="filter-group">
      <h3 class="filter-group__title">Khoảng giá</h3>
      <div class="price-range">
        <div class="price-range__inputs">
          <input class="input" type="text" inputmode="numeric" id="price-min"
                 placeholder="${formatNumber(catalog.priceBounds.min)}"
                 value="${state.minPrice != null ? formatNumber(state.minPrice) : ''}"
                 aria-label="Giá thấp nhất">
          <span>—</span>
          <input class="input" type="text" inputmode="numeric" id="price-max"
                 placeholder="${formatNumber(catalog.priceBounds.max)}"
                 value="${state.maxPrice != null ? formatNumber(state.maxPrice) : ''}"
                 aria-label="Giá cao nhất">
        </div>
        <button class="btn btn--ghost btn--sm" type="button" id="apply-price">Áp dụng</button>
      </div>
    </div>

    <div class="filter-group">
      <h3 class="filter-group__title">Đánh giá</h3>
      <div class="filter-list">
        ${[4, 3, 0]
          .map(
            (value) => `
          <label class="checkbox">
            <input type="radio" name="rating" data-filter="rating" value="${value}"
                   ${state.minRating === value ? 'checked' : ''}>
            <span>${value ? `Từ ${value} sao trở lên` : 'Tất cả đánh giá'}</span>
          </label>`
          )
          .join('')}
      </div>
    </div>

    <div class="filter-group">
      <h3 class="filter-group__title">Khác</h3>
      <div class="filter-list">
        <label class="checkbox">
          <input type="checkbox" data-filter="stock" ${state.inStockOnly ? 'checked' : ''}>
          <span>Chỉ hiện hàng còn</span>
        </label>
        <label class="checkbox">
          <input type="checkbox" data-filter="sale" ${state.onSaleOnly ? 'checked' : ''}>
          <span>Đang giảm giá</span>
        </label>
      </div>
    </div>

    <div class="filter-group">
      <button class="btn btn--ghost btn--block btn--sm" type="button" id="clear-filters">
        <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Xoá tất cả bộ lọc
      </button>
    </div>
  `;
}

function renderActiveFilters() {
  const host = $('#active-filters');
  if (!host) return;

  const chips = [];
  const categoryName = (id) => catalog.categories.find((c) => c.id === id)?.name ?? id;

  state.categories.forEach((id) =>
    chips.push({ label: categoryName(id), type: 'category', value: id })
  );
  state.brands.forEach((brand) => chips.push({ label: brand, type: 'brand', value: brand }));
  state.colors.forEach((color) =>
    chips.push({ label: `Màu ${color}`, type: 'color', value: color })
  );

  if (state.query) chips.push({ label: `Từ khoá: “${state.query}”`, type: 'query' });
  if (state.minPrice != null || state.maxPrice != null) {
    chips.push({
      label: `${state.minPrice != null ? formatPrice(state.minPrice) : '0 đ'} – ${
        state.maxPrice != null ? formatPrice(state.maxPrice) : 'không giới hạn'
      }`,
      type: 'price',
    });
  }
  if (state.minRating) chips.push({ label: `Từ ${state.minRating} sao`, type: 'rating' });
  if (state.inStockOnly) chips.push({ label: 'Còn hàng', type: 'stock' });
  if (state.onSaleOnly) chips.push({ label: 'Đang giảm giá', type: 'sale' });

  host.innerHTML = chips
    .map(
      (chip) => `
    <button class="chip is-active" type="button" data-remove-filter="${chip.type}"
            data-value="${escapeHtml(chip.value ?? '')}">
      ${escapeHtml(chip.label)} <i class="fa-solid fa-xmark" aria-hidden="true"></i>
    </button>`
    )
    .join('');
}

/* ----------------------------------------------------------------- results */

function renderResults() {
  const grid = $('#product-grid');
  const countLabel = $('#result-count');
  const pagination = $('#pagination');
  if (!grid) return;

  const matches = queryProducts(catalog.products, state);
  const pageCount = Math.max(1, Math.ceil(matches.length / PER_PAGE));
  if (state.page > pageCount) state.page = pageCount;

  const start = (state.page - 1) * PER_PAGE;
  const pageItems = matches.slice(start, start + PER_PAGE);

  if (countLabel) {
    countLabel.innerHTML = matches.length
      ? `Hiển thị <strong>${start + 1}–${start + pageItems.length}</strong> trong <strong>${matches.length}</strong> sản phẩm`
      : 'Không tìm thấy sản phẩm phù hợp';
  }

  if (!pageItems.length) {
    render(
      grid,
      `<div class="empty-state" style="grid-column:1/-1">
        <span class="empty-state__icon"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></span>
        <p class="empty-state__title">Không có sản phẩm nào khớp bộ lọc</p>
        <p>Thử bỏ bớt một vài điều kiện lọc hoặc tìm với từ khoá khác.</p>
        <button class="btn" type="button" id="empty-reset">Xoá bộ lọc</button>
      </div>`
    );
    $('#empty-reset')?.addEventListener('click', resetFilters);
  } else {
    render(grid, pageItems.map((product) => productCardHtml(product)).join(''));
  }

  if (pagination) {
    if (pageCount <= 1) {
      pagination.innerHTML = '';
    } else {
      const numbers = Array.from({ length: pageCount }, (unused, index) => index + 1).filter(
        (number) =>
          number === 1 ||
          number === pageCount ||
          Math.abs(number - state.page) <= 1
      );

      let html = `<button class="pagination__btn" type="button" data-page="${state.page - 1}"
                    ${state.page === 1 ? 'disabled' : ''} aria-label="Trang trước">
                    <i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>`;

      let previous = 0;
      numbers.forEach((number) => {
        if (number - previous > 1) html += '<span class="pagination__btn" aria-hidden="true">…</span>';
        html += `<button class="pagination__btn${number === state.page ? ' is-active' : ''}"
                   type="button" data-page="${number}"
                   ${number === state.page ? 'aria-current="page"' : ''}>${number}</button>`;
        previous = number;
      });

      html += `<button class="pagination__btn" type="button" data-page="${state.page + 1}"
                 ${state.page === pageCount ? 'disabled' : ''} aria-label="Trang sau">
                 <i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>`;

      pagination.innerHTML = html;
    }
  }
}

function update({ resetPage = true, push = true } = {}) {
  if (resetPage) state.page = 1;
  writeStateToUrl(!push);
  renderFilters();
  renderActiveFilters();
  renderResults();
}

function resetFilters() {
  state = { ...defaultState, query: '' };
  const sortSelect = $('#sort-select');
  if (sortSelect) sortSelect.value = state.sort;
  update();
}

/* ------------------------------------------------------------------ events */

function toggleInArray(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function bindFilterPanel() {
  const panel = $('#filters');
  if (!panel) return;

  panel.addEventListener('change', (event) => {
    const input = event.target;
    const filter = input.dataset.filter;
    if (!filter) return;

    if (filter === 'category') state.categories = toggleInArray(state.categories, input.value);
    else if (filter === 'brand') state.brands = toggleInArray(state.brands, input.value);
    else if (filter === 'rating') state.minRating = Number(input.value);
    else if (filter === 'stock') state.inStockOnly = input.checked;
    else if (filter === 'sale') state.onSaleOnly = input.checked;

    update();
  });

  panel.addEventListener('click', (event) => {
    const colorBtn = event.target.closest('[data-color]');
    if (colorBtn) {
      state.colors = toggleInArray(state.colors, colorBtn.dataset.color);
      update();
      return;
    }

    if (event.target.closest('#apply-price')) {
      state.minPrice = parseNumberInput($('#price-min')?.value);
      state.maxPrice = parseNumberInput($('#price-max')?.value);
      if (state.minPrice != null && state.maxPrice != null && state.minPrice > state.maxPrice) {
        [state.minPrice, state.maxPrice] = [state.maxPrice, state.minPrice];
      }
      update();
    } else if (event.target.closest('#clear-filters')) {
      resetFilters();
    }
  });
}

function bindMobileFilters() {
  const panel = $('#filters');
  const overlay = $('#filter-overlay');
  const openBtn = $('#filter-toggle');
  const closeBtn = $('#filter-close');
  if (!panel || !overlay) return;

  const setOpen = (open) => {
    panel.classList.toggle('is-open', open);
    overlay.classList.toggle('is-open', open);
    lockScroll(open);
  };

  openBtn?.addEventListener('click', () => setOpen(true));
  closeBtn?.addEventListener('click', () => setOpen(false));
  overlay.addEventListener('click', () => setOpen(false));
}

function bindToolbar() {
  $('#sort-select')?.addEventListener('change', (event) => {
    state.sort = event.target.value;
    update();
  });

  $('#active-filters')?.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-remove-filter]');
    if (!chip) return;
    const { removeFilter: type, value } = chip.dataset;

    if (type === 'category') state.categories = state.categories.filter((id) => id !== value);
    else if (type === 'brand') state.brands = state.brands.filter((brand) => brand !== value);
    else if (type === 'color') state.colors = state.colors.filter((color) => color !== value);
    else if (type === 'query') state.query = '';
    else if (type === 'price') { state.minPrice = null; state.maxPrice = null; }
    else if (type === 'rating') state.minRating = 0;
    else if (type === 'stock') state.inStockOnly = false;
    else if (type === 'sale') state.onSaleOnly = false;

    update();
  });

  $('#pagination')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button || button.disabled) return;
    state.page = Number(button.dataset.page);
    writeStateToUrl();
    renderResults();
    $('#product-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const shopSearch = $('#shop-search');
  if (shopSearch) {
    shopSearch.value = state.query;
    shopSearch.addEventListener(
      'input',
      debounce((event) => {
        state.query = event.target.value;
        update();
      }, 260)
    );
  }
}

export async function init() {
  const grid = $('#product-grid');
  if (grid) grid.innerHTML = skeletonGridHtml(12);

  catalog = await loadCatalog();
  state = readStateFromUrl();

  const sortSelect = $('#sort-select');
  if (sortSelect) {
    sortSelect.innerHTML = Object.entries(SORTS)
      .map(([value, { label }]) => `<option value="${value}">${label}</option>`)
      .join('');
    sortSelect.value = state.sort;
  }

  bindFilterPanel();
  bindMobileFilters();
  bindToolbar();
  bindCardActions($('#product-grid'), (id) => catalog.byId.get(id));

  update({ resetPage: false, push: false });

  // Back/forward should restore the previous filter set.
  window.addEventListener('popstate', () => {
    state = readStateFromUrl();
    if (sortSelect) sortSelect.value = state.sort;
    const shopSearch = $('#shop-search');
    if (shopSearch) shopSearch.value = state.query;
    renderFilters();
    renderActiveFilters();
    renderResults();
  });
}

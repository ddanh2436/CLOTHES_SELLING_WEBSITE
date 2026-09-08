/**
 * compare.js (page) — side-by-side comparison table.
 *
 * Rows are chosen so differences stand out: the cheapest price, the highest
 * rating and the biggest discount are highlighted rather than left for the
 * reader to spot.
 */

import { $, escapeHtml, delegate, render } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import { loadCatalog } from '../data/catalog.js';
import { ratingHtml } from '../components/product-card.js';
import * as compare from '../features/compare.js';
import * as cart from '../features/cart.js';
import { toast } from '../core/toast.js';

let catalog;

function emptyState() {
  return `
    <div class="empty-state">
      <span class="empty-state__icon"><i class="fa-solid fa-code-compare" aria-hidden="true"></i></span>
      <p class="empty-state__title">Chưa có sản phẩm nào để so sánh</p>
      <p>Nhấn biểu tượng <i class="fa-solid fa-code-compare" aria-hidden="true"></i> trên sản phẩm
         để thêm vào danh sách (tối đa ${compare.MAX_COMPARE} sản phẩm).</p>
      <a class="btn" href="shop.html">Chọn sản phẩm</a>
    </div>
  `;
}

/** Mark the best cell in a row so the comparison is readable at a glance. */
function best(values, mode) {
  const numbers = values.map((value) => (Number.isFinite(value) ? value : null));
  const valid = numbers.filter((value) => value != null);
  if (valid.length < 2) return numbers.map(() => false);
  const target = mode === 'min' ? Math.min(...valid) : Math.max(...valid);
  return numbers.map((value) => value === target);
}

function cell(content, isBest) {
  return `<td${isBest ? ' class="compare-table__best"' : ''}>${content}</td>`;
}

function renderTable(products) {
  const priceBest = best(products.map((p) => p.price), 'min');
  const ratingBest = best(products.map((p) => p.rating), 'max');
  const discountBest = best(products.map((p) => p.discount), 'max');
  const stockBest = best(products.map((p) => p.stock), 'max');

  const header = products
    .map(
      (product) => `
      <th scope="col">
        <div class="compare-col">
          <button class="compare-col__remove" type="button" data-remove="${escapeHtml(product.id)}"
                  aria-label="Bỏ ${escapeHtml(product.name)} khỏi so sánh">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
          <a href="product.html?id=${encodeURIComponent(product.id)}">
            <img class="compare-col__img" src="${escapeHtml(product.images?.[0] ?? '')}"
                 alt="${escapeHtml(product.name)}" loading="lazy">
          </a>
          <a class="compare-col__name" href="product.html?id=${encodeURIComponent(product.id)}">
            ${escapeHtml(product.name)}
          </a>
          <button class="btn btn--sm btn--block" type="button" data-add="${escapeHtml(product.id)}"
                  ${product.inStock ? '' : 'disabled'}>
            <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i>
            ${product.inStock ? 'Thêm vào giỏ' : 'Hết hàng'}
          </button>
        </div>
      </th>`
    )
    .join('');

  const rows = [
    {
      label: 'Giá bán',
      cells: products.map((p, i) =>
        cell(`<strong class="price__now">${formatPrice(p.price)}</strong>`, priceBest[i])
      ),
    },
    {
      label: 'Giá gốc',
      cells: products.map((p) =>
        cell(p.oldPrice ? `<s>${formatPrice(p.oldPrice)}</s>` : '—', false)
      ),
    },
    {
      label: 'Giảm giá',
      cells: products.map((p, i) =>
        cell(p.discount > 0 ? `-${p.discount}%` : '—', discountBest[i] && p.discount > 0)
      ),
    },
    {
      label: 'Đánh giá',
      cells: products.map((p, i) => cell(ratingHtml(p.rating, p.reviewCount), ratingBest[i])),
    },
    {
      label: 'Thương hiệu',
      cells: products.map((p) => cell(escapeHtml(p.brand), false)),
    },
    {
      label: 'Danh mục',
      cells: products.map((p) => cell(escapeHtml(p.categoryName), false)),
    },
    {
      label: 'Tồn kho',
      cells: products.map((p, i) =>
        cell(
          p.inStock
            ? `<span class="badge badge--stock">Còn ${p.stock}</span>`
            : '<span class="badge badge--out">Hết hàng</span>',
          stockBest[i] && p.inStock
        )
      ),
    },
    {
      label: 'Kích cỡ',
      cells: products.map((p) =>
        cell(p.sizes?.length ? escapeHtml(p.sizes.join(', ')) : 'Freesize', false)
      ),
    },
    {
      label: 'Màu sắc',
      cells: products.map((p) =>
        cell(
          p.colors?.length
            ? `<span class="swatch-row">${p.colors
                .map(
                  (color) =>
                    `<span class="swatch" style="background:${escapeHtml(color.hex)};width:22px;height:22px"
                           title="${escapeHtml(color.name)}"></span>`
                )
                .join('')}</span>`
            : 'Theo ảnh',
          false
        )
      ),
    },
    {
      label: 'Mã sản phẩm',
      cells: products.map((p) => cell(escapeHtml(p.sku), false)),
    },
    {
      label: 'Mô tả',
      cells: products.map((p) => cell(`<p class="compare-desc">${escapeHtml(p.description)}</p>`, false)),
    },
  ];

  return `
    <div class="compare-wrap">
      <table class="compare-table">
        <thead>
          <tr><td class="compare-table__corner"></td>${header}</tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (row) => `
            <tr>
              <th scope="row">${row.label}</th>
              ${row.cells.join('')}
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

export async function init() {
  const root = $('#compare-root');
  if (!root) return;

  catalog = await loadCatalog();

  delegate(root, 'click', '[data-remove]', (event, button) => {
    compare.remove(button.dataset.remove);
  });

  delegate(root, 'click', '[data-add]', (event, button) => {
    const product = catalog.byId.get(button.dataset.add);
    if (!product) return;
    const result = cart.addItem(product, { quantity: 1, size: product.sizes?.[0] ?? '' });
    if (result.ok) toast.success('Đã thêm vào giỏ hàng', product.name);
    else toast.error('Không thêm được', product.name);
  });

  $('#clear-compare')?.addEventListener('click', () => {
    compare.clear();
    toast.info('Đã xoá danh sách so sánh');
  });

  compare.subscribe((ids) => {
    const products = ids.map((id) => catalog.byId.get(id)).filter(Boolean);
    const actions = $('#compare-actions');
    if (actions) actions.hidden = products.length === 0;

    const label = $('#compare-count');
    if (label) {
      label.textContent = products.length
        ? `${products.length} sản phẩm đang so sánh`
        : 'Chưa chọn sản phẩm nào';
    }

    render(root, products.length ? renderTable(products) : emptyState());
  });
}

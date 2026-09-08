/**
 * compare-bar.js — the docked tray that appears once products are selected
 * for comparison, on every page.
 *
 * It subscribes to the compare store, so selecting from a card, a quick view
 * or the compare page itself all keep it in step.
 */

import { escapeHtml } from '../core/dom.js';
import { loadCatalog } from '../data/catalog.js';
import * as compare from '../features/compare.js';

let bar;
let catalogPromise;

function ensureBar() {
  if (bar && document.body.contains(bar)) return bar;

  bar = document.createElement('aside');
  bar.className = 'compare-bar';
  bar.setAttribute('aria-label', 'Danh sách so sánh');
  document.body.append(bar);

  bar.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-compare-remove]');
    if (remove) {
      compare.remove(remove.dataset.compareRemove);
      return;
    }
    if (event.target.closest('[data-compare-clear]')) compare.clear();
  });

  return bar;
}

async function render(ids) {
  const node = ensureBar();

  if (!ids.length) {
    node.classList.remove('is-open');
    node.innerHTML = '';
    return;
  }

  // The catalogue is already cached after the first call.
  catalogPromise = catalogPromise ?? loadCatalog();
  let catalog;
  try {
    catalog = await catalogPromise;
  } catch {
    catalogPromise = null;
    return;
  }

  const products = ids.map((id) => catalog.byId.get(id)).filter(Boolean);
  if (!products.length) {
    node.classList.remove('is-open');
    node.innerHTML = '';
    return;
  }

  const slots = Array.from({ length: compare.MAX_COMPARE }, (unused, index) => {
    const product = products[index];
    if (!product) {
      return '<div class="compare-bar__slot compare-bar__slot--empty" aria-hidden="true"></div>';
    }
    return `
      <div class="compare-bar__slot">
        <img src="${escapeHtml(product.images?.[0] ?? '')}" alt="${escapeHtml(product.name)}" loading="lazy">
        <button class="compare-bar__remove" type="button"
                data-compare-remove="${escapeHtml(product.id)}"
                aria-label="Bỏ ${escapeHtml(product.name)} khỏi so sánh">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>`;
  }).join('');

  node.innerHTML = `
    <div class="container compare-bar__inner">
      <div class="compare-bar__slots">${slots}</div>
      <div class="compare-bar__actions">
        <p class="compare-bar__count">
          Đang so sánh <strong>${products.length}</strong>/${compare.MAX_COMPARE} sản phẩm
        </p>
        <button class="btn btn--ghost btn--sm" type="button" data-compare-clear>Xoá hết</button>
        <a class="btn btn--sm${products.length < 2 ? ' is-disabled' : ''}" href="compare.html"
           ${products.length < 2 ? 'aria-disabled="true" tabindex="-1"' : ''}>
          So sánh ngay <i class="fa-solid fa-arrow-right" aria-hidden="true"></i>
        </a>
      </div>
    </div>
  `;

  node.classList.add('is-open');
}

export function initCompareBar() {
  compare.subscribe((ids) => {
    render(ids);
  });
}

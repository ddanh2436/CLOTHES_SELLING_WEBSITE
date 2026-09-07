/**
 * wishlist.js (page) — saved products.
 *
 * A new page: the heart icons in the old build had no destination.
 */

import { $, render } from '../core/dom.js';
import { loadCatalog } from '../data/catalog.js';
import { productCardHtml, bindCardActions } from '../components/product-card.js';
import * as wishlist from '../features/wishlist.js';
import * as cart from '../features/cart.js';
import { toast } from '../core/toast.js';

export async function init() {
  const grid = $('#wishlist-grid');
  const actions = $('#wishlist-actions');
  if (!grid) return;

  const catalog = await loadCatalog();
  const lookup = (id) => catalog.byId.get(id);

  bindCardActions(grid, lookup);

  $('#add-all')?.addEventListener('click', () => {
    const products = wishlist.getWishlist().map(lookup).filter(Boolean);
    const added = products.filter((product) => cart.addItem(product, { quantity: 1 }).ok);

    if (added.length) toast.success(`Đã thêm ${added.length} sản phẩm vào giỏ hàng`);
    else toast.error('Không thêm được sản phẩm nào', 'Các sản phẩm có thể đã hết hàng.');
  });

  $('#clear-wishlist')?.addEventListener('click', () => {
    if (!window.confirm('Xoá toàn bộ danh sách yêu thích?')) return;
    wishlist.clear();
    toast.info('Đã xoá danh sách yêu thích');
  });

  wishlist.subscribe((ids) => {
    const products = ids.map(lookup).filter(Boolean);
    const count = $('#wishlist-count-label');
    if (count) {
      count.textContent = products.length
        ? `${products.length} sản phẩm đã lưu`
        : 'Chưa có sản phẩm nào';
    }
    if (actions) actions.hidden = products.length === 0;

    if (!products.length) {
      render(
        grid,
        `<div class="empty-state" style="grid-column:1/-1">
          <span class="empty-state__icon"><i class="fa-regular fa-heart" aria-hidden="true"></i></span>
          <p class="empty-state__title">Danh sách yêu thích đang trống</p>
          <p>Nhấn vào biểu tượng trái tim trên sản phẩm để lưu lại xem sau.</p>
          <a class="btn" href="shop.html">Khám phá sản phẩm</a>
        </div>`
      );
      return;
    }

    render(grid, products.map((product) => productCardHtml(product)).join(''));
  });
}

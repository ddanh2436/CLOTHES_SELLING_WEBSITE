/**
 * app.js — single entry point for every page.
 *
 * Shared chrome (header, footer, cart drawer, theme) is set up once here, then
 * the page-specific module named by `<body data-page="...">` is imported on
 * demand. A visitor on the cart page never downloads the shop's filter logic.
 */

import { $, onReady } from './core/dom.js';
import { initTheme } from './features/theme.js';
import { renderHeader } from './components/header.js';
import { renderFooter } from './components/footer.js';
import { initCartDrawer } from './components/cart-drawer.js';
import { initCompareBar } from './components/compare-bar.js';
import { toast } from './core/toast.js';

/** Page module registry — keys match `body[data-page]`. */
const PAGES = {
  home: () => import('./pages/home.js'),
  shop: () => import('./pages/shop.js'),
  product: () => import('./pages/product.js'),
  cart: () => import('./pages/cart.js'),
  checkout: () => import('./pages/checkout.js'),
  'order-success': () => import('./pages/order-success.js'),
  wishlist: () => import('./pages/wishlist.js'),
  compare: () => import('./pages/compare.js'),
  orders: () => import('./pages/orders.js'),
  login: () => import('./pages/login.js'),
  register: () => import('./pages/register.js'),
  about: () => import('./pages/about.js'),
};

// Theme is applied before first paint to avoid a light flash in dark mode.
initTheme();

function bindNewsletter() {
  const form = $('#newsletter-form');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = form.querySelector('input[type="email"]');
    if (!input?.value.trim()) {
      toast.error('Vui lòng nhập email của bạn.');
      return;
    }
    toast.success('Đăng ký thành công!', 'Cảm ơn bạn đã theo dõi ShopVN.');
    form.reset();
  });
}

onReady(async () => {
  renderHeader($('#site-header'));
  renderFooter($('#site-footer'));
  initCartDrawer();
  initCompareBar();
  bindNewsletter();

  const page = document.body.dataset.page;
  const loader = PAGES[page];
  if (!loader) return;

  try {
    const module = await loader();
    await module?.init?.();
  } catch (error) {
    console.error(`[app] Không khởi tạo được trang "${page}"`, error);
    toast.error(
      'Không tải được dữ liệu',
      'Hãy chắc chắn bạn đang mở trang qua một máy chủ web (xem README).'
    );
  }
});

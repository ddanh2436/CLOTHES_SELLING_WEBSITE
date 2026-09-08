/**
 * header.js — the site header: navigation, live search, cart/wishlist
 * counters, theme toggle and the account menu.
 *
 * One template serves every page. The active link is derived from
 * `document.body.dataset.page`, so pages no longer hard-code `active-link`
 * (which several of them got wrong — cart.html marked "Cart" active but linked
 * it to a non-existent account.html).
 */

import { $, $$, escapeHtml, debounce, lockScroll } from '../core/dom.js';
import { formatPrice } from '../core/format.js';
import { searchProducts } from '../data/catalog.js';
import { toggleTheme, getTheme } from '../features/theme.js';
import * as cart from '../features/cart.js';
import * as wishlist from '../features/wishlist.js';
import { openCartDrawer } from './cart-drawer.js';
import { onAuthChange, signOut } from '../features/auth.js';
import { toast } from '../core/toast.js';

const NAV_LINKS = [
  { page: 'home', label: 'Trang chủ', href: 'index.html' },
  { page: 'shop', label: 'Cửa hàng', href: 'shop.html' },
  { page: 'wishlist', label: 'Yêu thích', href: 'wishlist.html' },
  { page: 'about', label: 'Giới thiệu', href: 'about.html' },
];

function headerHtml(currentPage) {
  const links = NAV_LINKS.map(
    (link) => `
    <li>
      <a class="nav__link${link.page === currentPage ? ' is-active' : ''}" href="${link.href}"
         ${link.page === currentPage ? 'aria-current="page"' : ''}>${link.label}</a>
    </li>`
  ).join('');

  const mobileLinks = NAV_LINKS.map(
    (link) => `
    <a class="mobile-menu__link${link.page === currentPage ? ' is-active' : ''}" href="${link.href}">
      ${link.label} <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
    </a>`
  ).join('');

  return `
    <div class="topbar">
      <div class="container topbar__inner">
        <div class="topbar__contact">
          <span><i class="fa-solid fa-phone" aria-hidden="true"></i> (+84) 943 192 824</span>
          <span><i class="fa-solid fa-location-dot" aria-hidden="true"></i> TP. Hồ Chí Minh</span>
        </div>
        <p class="topbar__news">Miễn phí vận chuyển cho đơn từ <strong>500.000 đ</strong></p>
        <a href="shop.html">Xem khuyến mãi</a>
      </div>
    </div>

    <header class="site-header" id="site-header-inner">
      <nav class="nav container" aria-label="Điều hướng chính">
        <a class="nav__logo" href="index.html">
          <img src="img/logo3.png" alt="ShopVN" width="120" height="38">
        </a>

        <ul class="nav__list">${links}</ul>

        <div class="search" id="site-search">
          <form class="search__form" role="search" action="shop.html" method="get">
            <label class="sr-only" for="search-input">Tìm kiếm sản phẩm</label>
            <input class="search__input" id="search-input" name="q" type="search"
                   placeholder="Tìm áo, giày, túi xách..." autocomplete="off"
                   role="combobox" aria-expanded="false" aria-controls="search-results"
                   aria-autocomplete="list">
            <button class="search__btn" type="submit" aria-label="Tìm kiếm">
              <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            </button>
          </form>
          <div class="search__results" id="search-results" role="listbox"
               aria-label="Gợi ý sản phẩm"></div>
        </div>

        <div class="nav__actions">
          <button class="nav-btn" type="button" id="theme-toggle"
                  aria-label="Chuyển giao diện sáng/tối">
            <i class="fa-solid fa-moon" aria-hidden="true"></i>
          </button>

          <a class="nav-btn" href="wishlist.html" aria-label="Sản phẩm yêu thích">
            <i class="fa-regular fa-heart" aria-hidden="true"></i>
            <span class="nav-btn__count" id="wishlist-count" data-count="0"></span>
          </a>

          <div class="account">
            <button class="nav-btn" type="button" id="account-toggle"
                    aria-haspopup="true" aria-expanded="false" aria-label="Tài khoản">
              <i class="fa-regular fa-user" aria-hidden="true"></i>
            </button>
            <div class="account__menu" id="account-menu"></div>
          </div>

          <button class="nav-btn" type="button" id="cart-toggle" aria-label="Mở giỏ hàng">
            <i class="fa-solid fa-bag-shopping" aria-hidden="true"></i>
            <span class="nav-btn__count" id="cart-count" data-count="0"></span>
          </button>

          <button class="nav-btn nav__toggle" type="button" id="menu-toggle"
                  aria-label="Mở menu" aria-expanded="false">
            <i class="fa-solid fa-bars" aria-hidden="true"></i>
          </button>
        </div>
      </nav>
    </header>

    <div class="overlay" id="menu-overlay"></div>
    <nav class="mobile-menu" id="mobile-menu" aria-label="Menu di động">
      <div class="mobile-menu__head">
        <strong>Menu</strong>
        <button class="icon-btn" type="button" id="menu-close" aria-label="Đóng menu">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
      <form class="search__form" role="search" action="shop.html" method="get">
        <label class="sr-only" for="mobile-search">Tìm kiếm sản phẩm</label>
        <input class="search__input" id="mobile-search" name="q" type="search"
               placeholder="Tìm sản phẩm...">
        <button class="search__btn" type="submit" aria-label="Tìm kiếm">
          <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
        </button>
      </form>
      <div class="mobile-menu__list">${mobileLinks}</div>
      <a class="btn btn--block" href="cart.html">Xem giỏ hàng</a>
    </nav>
  `;
}

/* ---------------------------------------------------------------- counters */

function bindCounters() {
  const cartCount = $('#cart-count');
  const wishCount = $('#wishlist-count');

  cart.subscribe((state) => {
    const count = cart.getCount(state);
    if (cartCount) {
      cartCount.textContent = count > 99 ? '99+' : String(count);
      cartCount.dataset.count = String(count);
    }
  });

  wishlist.subscribe((ids) => {
    if (wishCount) {
      wishCount.textContent = String(ids.length);
      wishCount.dataset.count = String(ids.length);
    }
  });
}

/* ------------------------------------------------------------------ search */

function bindSearch() {
  const wrapper = $('#site-search');
  const input = $('#search-input');
  const results = $('#search-results');
  if (!wrapper || !input || !results) return;

  let items = [];
  let highlighted = -1;

  const close = () => {
    results.classList.remove('is-open');
    input.setAttribute('aria-expanded', 'false');
    highlighted = -1;
  };

  const paint = () => {
    $$('.search__item', results).forEach((node, index) => {
      node.classList.toggle('is-highlighted', index === highlighted);
    });
  };

  const run = debounce(async (query) => {
    if (query.trim().length < 2) {
      close();
      return;
    }
    try {
      items = await searchProducts(query, 6);
    } catch {
      close();
      return;
    }

    results.innerHTML = items.length
      ? items
          .map(
            (product) => `
        <a class="search__item" role="option" href="product.html?id=${encodeURIComponent(product.id)}">
          <img src="${escapeHtml(product.images?.[0] ?? '')}" alt="" loading="lazy">
          <span>
            <span class="search__item-name">${escapeHtml(product.name)}</span>
            <span class="search__item-meta">${escapeHtml(product.brand)} · ${formatPrice(product.price)}</span>
          </span>
        </a>`
          )
          .join('')
      : `<p class="search__empty">Không tìm thấy sản phẩm nào cho “${escapeHtml(query)}”.</p>`;

    results.classList.add('is-open');
    input.setAttribute('aria-expanded', 'true');
    highlighted = -1;
  }, 220);

  input.addEventListener('input', () => run(input.value));
  input.addEventListener('focus', () => {
    if (input.value.trim().length >= 2) run(input.value);
  });

  input.addEventListener('keydown', (event) => {
    const nodes = $$('.search__item', results);
    if (event.key === 'Escape') {
      close();
    } else if (event.key === 'ArrowDown' && nodes.length) {
      event.preventDefault();
      highlighted = (highlighted + 1) % nodes.length;
      paint();
    } else if (event.key === 'ArrowUp' && nodes.length) {
      event.preventDefault();
      highlighted = (highlighted - 1 + nodes.length) % nodes.length;
      paint();
    } else if (event.key === 'Enter' && highlighted >= 0 && nodes[highlighted]) {
      event.preventDefault();
      window.location.href = nodes[highlighted].href;
    }
  });

  document.addEventListener('click', (event) => {
    if (!wrapper.contains(event.target)) close();
  });
}

/* ------------------------------------------------------------ mobile menu */

function bindMobileMenu() {
  const menu = $('#mobile-menu');
  const overlay = $('#menu-overlay');
  const toggle = $('#menu-toggle');
  if (!menu || !overlay || !toggle) return;

  const setOpen = (open) => {
    menu.classList.toggle('is-open', open);
    overlay.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    lockScroll(open);
  };

  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('is-open')));
  overlay.addEventListener('click', () => setOpen(false));
  $('#menu-close')?.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) setOpen(false);
  });
}

/* ------------------------------------------------------------------ theme */

function bindTheme() {
  const button = $('#theme-toggle');
  if (!button) return;

  const paint = () => {
    const dark = getTheme() === 'dark';
    button.innerHTML = `<i class="fa-solid fa-${dark ? 'sun' : 'moon'}" aria-hidden="true"></i>`;
    button.setAttribute('aria-label', dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
  };

  paint();
  button.addEventListener('click', () => {
    toggleTheme();
    paint();
  });
}

/* ---------------------------------------------------------------- account */

function bindAccount() {
  const toggle = $('#account-toggle');
  const menu = $('#account-menu');
  if (!toggle || !menu) return;

  const guestMenu = `
    <div class="account__head">
      <p class="account__name">Xin chào!</p>
      <p class="account__email">Đăng nhập để theo dõi đơn hàng của bạn.</p>
    </div>
    <a class="account__item" href="login.html"><i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i> Đăng nhập</a>
    <a class="account__item" href="register.html"><i class="fa-solid fa-user-plus" aria-hidden="true"></i> Đăng ký</a>
    <a class="account__item" href="wishlist.html"><i class="fa-regular fa-heart" aria-hidden="true"></i> Sản phẩm yêu thích</a>
    <a class="account__item" href="orders.html"><i class="fa-solid fa-receipt" aria-hidden="true"></i> Đơn hàng của tôi</a>
    <a class="account__item" href="compare.html"><i class="fa-solid fa-code-compare" aria-hidden="true"></i> So sánh sản phẩm</a>
  `;

  menu.innerHTML = guestMenu;

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = menu.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('click', (event) => {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) {
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  // Firebase is loaded lazily; until it answers the guest menu stays visible.
  onAuthChange((profile) => {
    if (!profile) {
      menu.innerHTML = guestMenu;
      toggle.innerHTML = '<i class="fa-regular fa-user" aria-hidden="true"></i>';
      return;
    }

    toggle.innerHTML = '<i class="fa-solid fa-user-check" aria-hidden="true"></i>';
    menu.innerHTML = `
      <div class="account__head">
        <p class="account__name">${escapeHtml(profile.displayName)}</p>
        <p class="account__email">${escapeHtml(profile.email ?? '')}</p>
      </div>
      <a class="account__item" href="wishlist.html"><i class="fa-regular fa-heart" aria-hidden="true"></i> Sản phẩm yêu thích</a>
      <a class="account__item" href="orders.html"><i class="fa-solid fa-receipt" aria-hidden="true"></i> Đơn hàng của tôi</a>
      <a class="account__item" href="compare.html"><i class="fa-solid fa-code-compare" aria-hidden="true"></i> So sánh sản phẩm</a>
      <a class="account__item" href="cart.html"><i class="fa-solid fa-bag-shopping" aria-hidden="true"></i> Giỏ hàng</a>
      <button class="account__item" type="button" id="sign-out">
        <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i> Đăng xuất
      </button>
    `;

    $('#sign-out')?.addEventListener('click', async () => {
      try {
        await signOut();
        toast.success('Đã đăng xuất', 'Hẹn gặp lại bạn!');
      } catch {
        toast.error('Không thể đăng xuất', 'Vui lòng thử lại.');
      }
    });
  });
}

/* -------------------------------------------------------------- sticky UI */

function bindStickyShadow() {
  const header = $('#site-header-inner');
  if (!header) return;
  const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

/**
 * @param {HTMLElement} mount Placeholder element replaced by the header.
 */
export function renderHeader(mount) {
  if (!mount) return;
  const currentPage = document.body.dataset.page ?? '';
  mount.outerHTML = headerHtml(currentPage);

  bindCounters();
  bindSearch();
  bindMobileMenu();
  bindTheme();
  bindAccount();
  bindStickyShadow();

  $('#cart-toggle')?.addEventListener('click', openCartDrawer);
}

/**
 * pages.test.mjs — renders every page in jsdom and asserts that the expected
 * content and interactions actually work. Catches the class of bug a syntax
 * check cannot: mismatched IDs, selectors that match nothing, handlers that
 * never fire.
 */

import assert from 'node:assert/strict';
import { renderPage, check, report, click, fire, tick } from './helpers/env.mjs';
import { readFileSync } from 'node:fs';
import { ROOT } from './helpers/env.mjs';

// Expectations are derived from the data file so the suite keeps working
// as products are added.
const catalogue = JSON.parse(readFileSync(`${ROOT}data/products.json`, 'utf8'));
const TOTAL = catalogue.products.length;
const PER_PAGE = 12;
const countIn = (category) =>
  catalogue.products.filter((p) => p.category === category).length;

/* ==================================================================== home */
{
  console.log('index.html');
  const { doc, dom } = await renderPage('index.html');

  check('header rendered', () => assert.ok(doc.querySelector('.site-header')));
  check('four nav links', () =>
    assert.equal(doc.querySelectorAll('.nav__list .nav__link').length, 4));
  check('current page marked active', () =>
    assert.ok(doc.querySelector('.nav__link.is-active').textContent.includes('Trang chủ')));
  check('footer rendered', () => assert.ok(doc.querySelector('.site-footer')));
  check('categories rendered from data', () =>
    assert.equal(doc.querySelectorAll('#category-track .category-tile').length, 5));
  check('product tabs rendered', () =>
    assert.ok(doc.querySelectorAll('#product-tabs .tab').length >= 2));
  check('product cards rendered', () =>
    assert.ok(doc.querySelectorAll('#product-panels .product-card').length > 0));
  check('exactly one tab panel visible', () =>
    assert.equal([...doc.querySelectorAll('.tabpanel')].filter((p) => !p.hidden).length, 1));
  check('new-arrivals rail filled', () =>
    assert.ok(doc.querySelectorAll('#new-track .product-card').length > 0));
  check('showcase filled', () =>
    assert.ok(doc.querySelectorAll('#showcase .mini-card').length > 0));
  check('promo cards rendered', () =>
    assert.ok(doc.querySelector('#deal-highlight .promo__card')));
  check('hero stats filled from the catalogue', () => {
    const inStock = catalogue.products.filter((p) => p.stock > 0).length;
    assert.equal(doc.querySelector('#stat-products').textContent, `${inStock}+`);
    assert.match(doc.querySelector('#stat-brands').textContent, /^\d+$/);
    assert.match(doc.querySelector('#stat-rating').textContent, /^\d\.\d/);
  });
  check('loading skeletons replaced', () =>
    assert.equal(doc.querySelectorAll('.skeleton-card').length, 0));
  check('product names are escaped, not raw HTML', () =>
    assert.equal(doc.querySelector('#product-panels script'), null));

  /* --- card actions --- */
  click(doc.querySelector('#product-panels [data-action="add-to-cart"]'));
  check('add-to-cart updates the header badge', () =>
    assert.equal(doc.querySelector('#cart-count').textContent, '1'));
  check('a toast is shown', () => assert.ok(doc.querySelector('.toast-region .toast')));

  const heart = doc.querySelector('#product-panels [data-action="wishlist"]');
  click(heart);
  check('wishlist button reflects saved state', () =>
    assert.equal(heart.getAttribute('aria-pressed'), 'true'));
  check('wishlist badge updates', () =>
    assert.equal(doc.querySelector('#wishlist-count').textContent, '1'));

  /* --- quick view --- */
  click(doc.querySelector('#product-panels [data-action="quick-view"]'));
  check('quick view opens', () =>
    assert.ok(doc.querySelector('.modal.is-open .quick-view-body .product__title')));

  // Regression: the modal is built once and its handler bound once. Opening it
  // a second time used to stack a duplicate listener, adding two units per click.
  click(doc.querySelector('.modal__close'));
  click(doc.querySelectorAll('#product-panels [data-action="quick-view"]')[1]);
  click(doc.querySelector('#qv-add'));
  check('quick view adds exactly one unit on reopen', () =>
    assert.equal(doc.querySelector('#cart-count').textContent, '2'));
  check('quick view closes after adding', () =>
    assert.equal(doc.querySelector('.modal').classList.contains('is-open'), false));

  /* --- compare --- */
  const compareButtons = doc.querySelectorAll('#product-panels [data-action="compare"]');
  click(compareButtons[0]);
  await tick();
  check('compare button becomes pressed', () =>
    assert.equal(compareButtons[0].getAttribute('aria-pressed'), 'true'));
  check('compare tray opens', () =>
    assert.ok(doc.querySelector('.compare-bar.is-open')));

  click(compareButtons[1]);
  await tick();
  check('tray counts both products', () =>
    assert.match(doc.querySelector('.compare-bar__count').textContent, /2\/4/));
  check('tray links to the compare page', () =>
    assert.ok(doc.querySelector('.compare-bar a[href="compare.html"]')));

  /* --- tabs --- */
  const tabs = doc.querySelectorAll('#product-tabs .tab');
  click(tabs[1]);
  check('second tab becomes selected', () =>
    assert.equal(tabs[1].getAttribute('aria-selected'), 'true'));
  check('its panel becomes visible', () =>
    assert.equal(doc.getElementById(tabs[1].getAttribute('aria-controls')).hidden, false));
}

/* ==================================================================== shop */
{
  console.log('\nshop.html');
  const { doc, dom } = await renderPage('shop.html');

  check('all filter groups rendered', () =>
    assert.ok(doc.querySelectorAll('#filter-body .filter-group').length >= 5));
  check('facet counts computed', () =>
    assert.ok(Number(doc.querySelector('#filter-body .filter-list__count').textContent) > 0));
  check('sort options populated', () =>
    assert.ok(doc.querySelectorAll('#sort-select option').length >= 5));
  check('first page shows 12 cards', () =>
    assert.equal(doc.querySelectorAll('#product-grid .product-card').length, 12));
  check('result count reported', () =>
    assert.match(doc.querySelector('#result-count').textContent, new RegExp(String(TOTAL))));
  check('pagination rendered', () =>
    assert.ok(doc.querySelectorAll('#pagination .pagination__btn').length > 0));

  /* --- filtering --- */
  const box = doc.querySelector('#filter-body input[data-filter="category"][value="giay-dep"]');
  box.checked = true;
  fire(box, 'change');
  check('category filter narrows the grid', () =>
    assert.equal(
      doc.querySelectorAll('#product-grid .product-card').length,
      Math.min(PER_PAGE, countIn('giay-dep'))
    ));
  check('active-filter chip appears', () =>
    assert.match(doc.querySelector('#active-filters .chip').textContent, /Giày/));
  check('filter is written to the URL', () =>
    assert.match(dom.window.location.search, /category=giay-dep/));

  /* --- colour facet --- */
  check('colour facet rendered', () =>
    assert.ok(doc.querySelectorAll('.color-facet__item').length >= 3));

  const beforeColour = doc.querySelectorAll('#product-grid .product-card').length;
  const colourBtn = [...doc.querySelectorAll('.color-facet__item')].find(
    (el) => !el.disabled && Number(el.querySelector('.filter-list__count').textContent) < TOTAL
  );
  click(colourBtn);
  check('colour filter narrows the grid', () => {
    const after = doc.querySelectorAll('#product-grid .product-card').length;
    assert.ok(after > 0 && after <= beforeColour);
  });
  check('colour is written to the URL', () =>
    assert.match(dom.window.location.search, /color=/));
  check('colour chip appears', () =>
    assert.ok([...doc.querySelectorAll('#active-filters .chip')].some((c) =>
      c.textContent.includes('Màu'))));
  const colourName = colourBtn.dataset.color;
  click(doc.querySelector(`.color-facet__item[data-color="${colourName}"]`));
  check('clicking the colour again removes it', () =>
    assert.equal(/color=/.test(dom.window.location.search), false));

  /* --- sorting --- */
  const sort = doc.querySelector('#sort-select');
  sort.value = 'price-asc';
  fire(sort, 'change');
  check('sorting reorders the grid', () => {
    const prices = [...doc.querySelectorAll('#product-grid .price__now')].map((el) =>
      Number(el.textContent.replace(/[^\d]/g, ''))
    );
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  /* --- clearing --- */
  click(doc.querySelector('#clear-filters'));
  check('clearing restores all products', () =>
    assert.equal(doc.querySelectorAll('#product-grid .product-card').length, 12));
  check('chips are cleared', () =>
    assert.equal(doc.querySelectorAll('#active-filters .chip').length, 0));

  /* --- pagination --- */
  click(doc.querySelector('#pagination [data-page="2"]'));
  check('page 2 shows a full page', () =>
    assert.equal(
      doc.querySelectorAll('#product-grid .product-card').length,
      Math.min(PER_PAGE, TOTAL - PER_PAGE)
    ));
  check('page 2 recorded in the URL', () =>
    assert.match(dom.window.location.search, /page=2/));
}

/* -------------------------------------------------------- shop, deep link */
{
  console.log('\nshop.html?q=nike');
  const { doc } = await renderPage('shop.html', '?q=nike');
  check('query from the URL is applied', () => {
    const cards = doc.querySelectorAll('#product-grid .product-card');
    assert.ok(cards.length >= 1 && cards.length < Math.min(PER_PAGE, TOTAL));
  });
  check('search chip shown', () =>
    assert.match(doc.querySelector('#active-filters .chip').textContent, /nike/i));
}

{
  console.log('\nshop.html?category=giay-dep&sale=1');
  const { doc } = await renderPage('shop.html', '?category=giay-dep&sale=1');
  check('multiple URL filters applied', () =>
    assert.equal(doc.querySelectorAll('#active-filters .chip').length, 2));
  check('checkbox state restored from the URL', () =>
    assert.equal(
      doc.querySelector('#filter-body input[data-filter="category"][value="giay-dep"]').checked,
      true
    ));
}

/* ================================================================= product */
{
  console.log('\nproduct.html?id=prod-03');
  const { doc } = await renderPage('product.html', '?id=prod-03');

  check('name rendered', () =>
    assert.equal(doc.querySelector('.product__title').textContent.trim(), 'Nike Air Force 1'));
  check('breadcrumb rendered', () =>
    assert.match(doc.querySelector('#breadcrumb .breadcrumb__current').textContent, /Nike/));
  check('gallery thumbnails rendered', () =>
    assert.ok(doc.querySelectorAll('.gallery__thumb').length >= 2));
  check('shoe sizes rendered', () =>
    assert.equal(doc.querySelectorAll('#size-row .size-btn').length, 6));
  check('colour swatches rendered', () =>
    assert.ok(doc.querySelectorAll('#color-row .swatch').length >= 2));
  check('spec table rendered', () =>
    assert.ok(doc.querySelectorAll('#panel-spec .spec-table tr').length >= 5));
  check('related products rendered', () =>
    assert.ok(doc.querySelectorAll('#related-grid .product-card').length > 0));
  check('document title updated', () => assert.match(doc.title, /Nike Air Force 1/));

  /* --- selecting a variant then adding --- */
  const before = Number(doc.querySelector('#cart-count').textContent);
  click(doc.querySelectorAll('#size-row .size-btn')[2]); // size 40
  check('size selection is marked', () =>
    assert.equal(doc.querySelectorAll('#size-row .size-btn')[2].getAttribute('aria-pressed'), 'true'));

  click(doc.querySelector('.stepper__btn[data-step="1"]'));
  check('stepper raises the quantity', () =>
    assert.equal(doc.querySelector('#qty-input').value, '2'));

  click(doc.querySelector('#add-to-cart'));
  check('quantity from the stepper reaches the cart', () =>
    assert.equal(Number(doc.querySelector('#cart-count').textContent), before + 2));
  check('cart drawer opens after adding', () =>
    assert.ok(doc.querySelector('.drawer.is-open')));
  // An earlier page already added this product in another size, so there are
  // two prod-03 lines — one per size. That separation is the point.
  check('drawer has a line for the size just chosen', () => {
    const lines = [...doc.querySelectorAll('.drawer .cart-line')].filter((el) =>
      el.querySelector('a[href*="prod-03"]')
    );
    assert.ok(lines.length >= 1, 'no drawer line for prod-03');
    assert.ok(
      lines.some((el) => el.textContent.includes('40')),
      'no prod-03 line showing size 40'
    );
  });

  /* --- gallery --- */
  const main = doc.querySelector('#main-image');
  const second = doc.querySelectorAll('.gallery__thumb')[1];
  click(second);
  check('thumbnail swaps the main image', () =>
    assert.equal(main.getAttribute('src'), second.dataset.thumb));

  /* --- lightbox --- */
  click(doc.querySelector('#zoom-trigger'));
  check('lightbox opens on the main image', () =>
    assert.ok(doc.querySelector('.lightbox.is-open')));
  const counterText = () => doc.querySelector('.lightbox__counter').textContent;
  check('lightbox opens on the image currently shown', () =>
    assert.equal(counterText(), '2 / 2'));
  click(doc.querySelector('[data-lb="next"]'));
  check('lightbox wraps to the next image', () =>
    assert.equal(counterText(), '1 / 2'));
  click(doc.querySelector('[data-lb="prev"]'));
  check('lightbox steps back', () =>
    assert.equal(counterText(), '2 / 2'));
  click(doc.querySelector('[data-lb="close"]'));
  check('lightbox closes', () =>
    assert.equal(doc.querySelector('.lightbox').classList.contains('is-open'), false));

  /* --- reviews --- */
  click(doc.querySelector('#tab-reviews'));
  check('reviews panel opens', () =>
    assert.equal(doc.querySelector('#panel-reviews').hidden, false));
  check('review form rendered', () => assert.ok(doc.querySelector('#review-form')));
  check('star picker has five stars', () =>
    assert.equal(doc.querySelectorAll('.star-picker__star').length, 5));
  check('no reviews yet', () => assert.ok(doc.querySelector('.reviews__empty')));

  // Submitting without a rating must be refused.
  fire(doc.querySelector('#review-form'), 'submit');
  check('review without a rating is rejected', () =>
    assert.ok(doc.querySelector('#review-error').textContent.length > 0));

  const averageBefore = Number(doc.querySelector('.reviews__average').textContent);
  doc.querySelector('#star-5').checked = true;
  doc.querySelector('#review-name').value = 'Người mua thử';
  doc.querySelector('#review-comment').value = 'Giày đi rất êm, đúng size, giao nhanh.';
  fire(doc.querySelector('#review-form'), 'submit');

  check('review appears in the list', () =>
    assert.equal(doc.querySelectorAll('.review').length, 1));
  check('reviewer name shown', () =>
    assert.match(doc.querySelector('.review__name').textContent, /Người mua thử/));
  check('average rating moves up', () =>
    assert.ok(Number(doc.querySelector('.reviews__average').textContent) >= averageBefore));
  check('header rating count includes it', () =>
    assert.match(doc.querySelector('.product__review-link').textContent, /\d+ đánh giá/));

  click(doc.querySelector('[data-delete-review]'));
  check('review can be deleted', () =>
    assert.ok(doc.querySelector('.reviews__empty')));

  /* --- detail tabs --- */
  click(doc.querySelector('#tab-spec'));
  check('spec tab opens', () =>
    assert.equal(doc.querySelector('#panel-spec').hidden, false));
  check('description tab closes', () =>
    assert.equal(doc.querySelector('#panel-desc').hidden, true));
}

{
  console.log('\nproduct.html?id=khong-ton-tai');
  const { doc } = await renderPage('product.html', '?id=khong-ton-tai');
  check('unknown id shows a not-found state', () =>
    assert.ok(doc.querySelector('#product-root .empty-state')));
  check('does not throw away the page chrome', () =>
    assert.ok(doc.querySelector('.site-header')));
}

/* ==================================================================== cart */
{
  // The product page above added items, so the cart carries over — which also
  // proves the store survives a navigation.
  console.log('\ncart.html (state carried from the product page)');
  const { doc } = await renderPage('cart.html');

  check('cart rows rendered', () =>
    assert.ok(doc.querySelectorAll('.cart-table tbody tr').length >= 1));
  check('summary panel visible', () =>
    assert.equal(doc.querySelector('#cart-summary').hidden, false));
  check('checkout link present', () =>
    assert.ok(doc.querySelector('#cart-summary a[href="checkout.html"]')));

  click(doc.querySelector('#clear-cart'));
  check('clearing empties the cart', () =>
    assert.ok(doc.querySelector('#cart-content .empty-state')));
  check('summary hides when empty', () =>
    assert.equal(doc.querySelector('#cart-summary').hidden, true));
}

/* ================================================================ checkout */
{
  console.log('\ncheckout.html');
  const { doc } = await renderPage('checkout.html');

  check('form present', () => assert.ok(doc.querySelector('#checkout-form')));
  check('all required shipping fields present', () =>
    ['fullName', 'phone', 'city', 'district', 'address'].forEach((name) =>
      assert.ok(doc.querySelector(`[name="${name}"]`), `missing ${name}`)));
  check('three payment methods offered', () =>
    assert.equal(doc.querySelectorAll('input[name="payment"]').length, 3));

  const phone = doc.querySelector('[name="phone"]');
  phone.value = '123';
  fire(phone, 'blur');
  check('invalid phone is flagged', () =>
    assert.equal(phone.getAttribute('aria-invalid'), 'true'));
  check('an error message is shown', () =>
    assert.ok(phone.closest('.field').querySelector('.field__error').textContent.length > 0));

  phone.value = '0912345678';
  fire(phone, 'blur');
  check('valid phone clears the error', () =>
    assert.equal(phone.getAttribute('aria-invalid'), 'false'));

  const email = doc.querySelector('[name="email"]');
  email.value = 'khong-phai-email';
  fire(email, 'blur');
  check('invalid email flagged', () =>
    assert.equal(email.getAttribute('aria-invalid'), 'true'));
  email.value = '';
  fire(email, 'blur');
  check('empty email allowed (optional field)', () =>
    assert.equal(email.getAttribute('aria-invalid'), 'false'));

  const bank = doc.querySelector('input[name="payment"][value="bank"]');
  bank.checked = true;
  fire(bank, 'change');
  check('bank transfer reveals the QR panel', () => {
    const detail = doc.querySelector('#payment-detail');
    assert.equal(detail.hidden, false);
    assert.ok(detail.querySelector('img'));
  });

  const cod = doc.querySelector('input[name="payment"][value="cod"]');
  cod.checked = true;
  fire(cod, 'change');
  check('COD hides the payment panel', () =>
    assert.equal(doc.querySelector('#payment-detail').hidden, true));
}

/* ================================================================ wishlist */
{
  console.log('\nwishlist.html');
  const { doc } = await renderPage('wishlist.html');

  check('saved product listed', () =>
    assert.equal(doc.querySelectorAll('#wishlist-grid .product-card').length, 1));
  check('bulk actions visible', () =>
    assert.equal(doc.querySelector('#wishlist-actions').hidden, false));
  check('count label updated', () =>
    assert.match(doc.querySelector('#wishlist-count-label').textContent, /1 sản phẩm/));

  click(doc.querySelector('#clear-wishlist'));
  check('clearing shows the empty state', () =>
    assert.ok(doc.querySelector('#wishlist-grid .empty-state')));
  check('bulk actions hide again', () =>
    assert.equal(doc.querySelector('#wishlist-actions').hidden, true));
}

/* =========================================================== order success */
{
  console.log('\norder-success.html (no order in session)');
  const { doc } = await renderPage('order-success.html');
  check('shows a not-found state rather than crashing', () =>
    assert.ok(doc.querySelector('#order-root .empty-state')));
}

/* ==================================================================== auth */
{
  console.log('\nlogin.html');
  const { doc } = await renderPage('login.html');
  check('login form present', () => assert.ok(doc.querySelector('#login-form')));
  check('the stray unused username field is gone', () =>
    assert.equal(doc.querySelector('#login-form #user'), null));
  check('password reveal button present', () => assert.ok(doc.querySelector('#toggle-password')));

  const pw = doc.querySelector('#password');
  click(doc.querySelector('#toggle-password'));
  check('reveal switches the input type', () => assert.equal(pw.type, 'text'));
  click(doc.querySelector('#toggle-password'));
  check('reveal toggles back', () => assert.equal(pw.type, 'password'));
}

{
  console.log('\nregister.html');
  const { doc } = await renderPage('register.html');

  check('register form present', () => assert.ok(doc.querySelector('#register-form')));
  // The old form let the visitor pick "admin" for themselves.
  check('no self-service role selector', () => assert.equal(doc.querySelector('#role'), null));
  check('no admin option anywhere on the page', () =>
    assert.equal(/admin/i.test(doc.body.innerHTML), false));
  check('terms checkbox present', () => assert.ok(doc.querySelector('#terms')));

  const pw = doc.querySelector('#password');
  pw.value = 'abc';
  fire(pw, 'input');
  check('weak password shown as weak', () =>
    assert.ok(doc.querySelectorAll('.pw-meter__bar.is-weak').length >= 1));

  pw.value = 'Abc12345!';
  fire(pw, 'input');
  check('strong password shown as strong', () =>
    assert.ok(doc.querySelectorAll('.pw-meter__bar.is-strong').length >= 3));

  // Mismatched confirmation must be reported without contacting Firebase.
  doc.querySelector('#username').value = 'Test';
  doc.querySelector('#email').value = 'test@example.com';
  doc.querySelector('#confirm').value = 'khac-han';
  fire(doc.querySelector('#register-form'), 'submit');
  check('mismatched confirmation is flagged', () =>
    assert.equal(doc.querySelector('#confirm').getAttribute('aria-invalid'), 'true'));
}

/* =================================================================== about */
{
  console.log('\nabout.html');
  const { doc } = await renderPage('about.html');
  check('team cards rendered', () => assert.equal(doc.querySelectorAll('.team__card').length, 3));
  check('policy anchors present', () =>
    ['giao-hang', 'doi-tra', 'bao-mat', 'dieu-khoan'].forEach((id) =>
      assert.ok(doc.getElementById(id), `missing #${id}`)));
  check('shares the site header', () => assert.ok(doc.querySelector('.site-header')));
  check('shares the site footer', () => assert.ok(doc.querySelector('.site-footer')));
  check('milestone figures filled from the catalogue', () => {
    const inStock = catalogue.products.filter((p) => p.stock > 0).length;
    assert.equal(doc.querySelector('#ms-products').textContent, `${inStock}+`);
    assert.notEqual(doc.querySelector('#ms-brands').textContent, '—');
  });
}

/* ================================================================= compare */
{
  // The home-page block selected two products for comparison.
  console.log('');
  console.log('compare.html');
  const { doc } = await renderPage('compare.html');

  check('comparison table rendered', () => assert.ok(doc.querySelector('.compare-table')));
  check('one column per selected product', () =>
    assert.equal(doc.querySelectorAll('.compare-col').length, 2));
  check('count label updated', () =>
    assert.match(doc.querySelector('#compare-count').textContent, /2 sản phẩm/));
  check('page actions visible', () =>
    assert.equal(doc.querySelector('#compare-actions').hidden, false));
  check('the cheaper price is highlighted', () =>
    assert.ok(doc.querySelector('.compare-table__best')));
  check('rows cover price, rating and stock', () => {
    const labels = [...doc.querySelectorAll('.compare-table tbody th')].map((el) =>
      el.textContent.trim()
    );
    ['Giá bán', 'Đánh giá', 'Tồn kho', 'Thương hiệu'].forEach((label) =>
      assert.ok(labels.includes(label), `missing row ${label}`));
  });

  const before = doc.querySelectorAll('.compare-col').length;
  click(doc.querySelector('.compare-col__remove'));
  check('removing a column updates the table', () =>
    assert.equal(doc.querySelectorAll('.compare-col').length, before - 1));

  click(doc.querySelector('#clear-compare'));
  check('clearing shows the empty state', () =>
    assert.ok(doc.querySelector('#compare-root .empty-state')));
  check('tray closes when nothing is selected', () =>
    assert.equal(doc.querySelector('.compare-bar')?.classList.contains('is-open') ?? false, false));
}

/* ===================================================================== 404 */
{
  console.log('');
  console.log('404.html');
  const { doc } = await renderPage('404.html');
  check('404 page renders', () => assert.ok(doc.querySelector('.notfound__code')));
  check('search form points at the shop', () =>
    assert.equal(doc.querySelector('.notfound__search').getAttribute('action'), 'shop.html'));
  check('still has the site header', () => assert.ok(doc.querySelector('.site-header')));
  check('still has the site footer', () => assert.ok(doc.querySelector('.site-footer')));
}

report('pages.test.mjs');

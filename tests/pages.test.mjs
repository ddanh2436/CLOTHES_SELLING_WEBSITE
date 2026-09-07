/**
 * pages.test.mjs — renders every page in jsdom and asserts that the expected
 * content and interactions actually work. Catches the class of bug a syntax
 * check cannot: mismatched IDs, selectors that match nothing, handlers that
 * never fire.
 */

import assert from 'node:assert/strict';
import { renderPage, check, report, click, fire } from './helpers/env.mjs';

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
    assert.match(doc.querySelector('#result-count').textContent, /24/));
  check('pagination rendered', () =>
    assert.ok(doc.querySelectorAll('#pagination .pagination__btn').length > 0));

  /* --- filtering --- */
  const box = doc.querySelector('#filter-body input[data-filter="category"][value="giay-dep"]');
  box.checked = true;
  fire(box, 'change');
  check('category filter narrows the grid', () =>
    assert.equal(doc.querySelectorAll('#product-grid .product-card').length, 4));
  check('active-filter chip appears', () =>
    assert.match(doc.querySelector('#active-filters .chip').textContent, /Giày/));
  check('filter is written to the URL', () =>
    assert.match(dom.window.location.search, /category=giay-dep/));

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
  check('page 2 shows the rest', () =>
    assert.equal(doc.querySelectorAll('#product-grid .product-card').length, 12));
  check('page 2 recorded in the URL', () =>
    assert.match(dom.window.location.search, /page=2/));
}

/* -------------------------------------------------------- shop, deep link */
{
  console.log('\nshop.html?q=nike');
  const { doc } = await renderPage('shop.html', '?q=nike');
  check('query from the URL is applied', () => {
    const cards = doc.querySelectorAll('#product-grid .product-card');
    assert.ok(cards.length >= 1 && cards.length < 24);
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
}

report('pages.test.mjs');

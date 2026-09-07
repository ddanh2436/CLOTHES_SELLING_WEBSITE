/**
 * cart.test.mjs — the cart page with a pre-seeded cart.
 *
 * Runs in its own process: the cart store reads localStorage the first time
 * its module is evaluated, and Node caches modules for the life of a process,
 * so the storage has to be seeded before the first import. (A browser
 * re-evaluates the whole module graph on every navigation.)
 */

import assert from 'node:assert/strict';
import { createDom, useWindow, bootApp, check, report, click, fire } from './helpers/env.mjs';

const { dom } = createDom('cart.html');
const window = useWindow(dom);

window.localStorage.setItem(
  'shopvn:cart',
  JSON.stringify({
    lines: [
      {
        key: 'prod-01::M::Kem',
        id: 'prod-01',
        name: 'Colorful Pattern Shirts',
        image: 'img/product-1-1.png',
        price: 280000,
        size: 'M',
        color: 'Kem',
        quantity: 2,
        stock: 24,
      },
      {
        key: 'prod-03::40::Trắng',
        id: 'prod-03',
        name: 'Nike Air Force 1',
        image: 'img/Nike (2).png',
        price: 2999000,
        size: '40',
        color: 'Trắng',
        quantity: 1,
        stock: 9,
      },
    ],
    coupon: null,
  })
);

await bootApp();
const doc = window.document;

console.log('cart.html (2 lines seeded)');

check('both rows rendered', () =>
  assert.equal(doc.querySelectorAll('.cart-table tbody tr').length, 2));

check('line total is price x quantity', () =>
  assert.match(doc.querySelector('.cart-table tbody tr td:nth-child(4)').textContent, /560\.000/));

check('chosen variant shown on the line', () =>
  assert.match(doc.querySelector('.cart-table__product').textContent, /Kem/));

check('summary panel visible', () =>
  assert.equal(doc.querySelector('#cart-summary').hidden, false));

check('header badge counts units, not lines', () =>
  assert.equal(doc.querySelector('#cart-count').textContent, '3'));

check('subtotal is correct', () =>
  assert.match(doc.querySelector('#cart-summary').textContent, /3\.559\.000/));

check('free shipping applies above the threshold', () =>
  assert.match(doc.querySelector('#cart-summary').textContent, /Miễn phí/));

/* --------------------------------------------------------- interactions */

click(doc.querySelector('.cart-table tbody tr .stepper__btn[data-step="1"]'));
check('stepper increments the quantity', () =>
  assert.equal(doc.querySelector('#cart-count').textContent, '4'));
check('line total follows the stepper', () =>
  assert.match(doc.querySelector('.cart-table tbody tr td:nth-child(4)').textContent, /840\.000/));

const qty = doc.querySelector('.cart-table tbody tr [data-qty]');
qty.value = '5';
fire(qty, 'change');
check('typing a quantity is applied', () =>
  assert.equal(doc.querySelector('#cart-count').textContent, '6'));

// Stock ceiling: line 2 (Nike) has stock 9.
const nikeQty = doc.querySelectorAll('.cart-table tbody tr [data-qty]')[1];
nikeQty.value = '999';
fire(nikeQty, 'change');
check('quantity is clamped to available stock', () =>
  assert.equal(doc.querySelectorAll('.cart-table tbody tr [data-qty]')[1].value, '9'));

/* -------------------------------------------------------------- coupons */

doc.querySelector('#coupon-input').value = 'KHONGTONTAI';
click(doc.querySelector('#coupon-apply'));
check('unknown coupon is rejected', () =>
  assert.equal(doc.querySelector('#cart-summary .summary__discount'), null));

doc.querySelector('#coupon-input').value = 'chaoban';
click(doc.querySelector('#coupon-apply'));
check('valid coupon applies (case-insensitive)', () =>
  assert.match(doc.querySelector('#cart-summary').textContent, /CHAOBAN/));
check('a discount line appears', () =>
  assert.ok(doc.querySelector('#cart-summary .summary__discount')));

click(doc.querySelector('#coupon-remove'));
check('coupon can be removed', () =>
  assert.equal(doc.querySelector('#cart-summary .summary__discount'), null));

/* -------------------------------------------------------------- removal */

click(doc.querySelector('.cart-table tbody tr [data-remove]'));
check('one row removed', () =>
  assert.equal(doc.querySelectorAll('.cart-table tbody tr').length, 1));

click(doc.querySelector('.cart-table tbody tr [data-remove]'));
check('empty state returns', () => assert.ok(doc.querySelector('#cart-content .empty-state')));
check('summary hides again', () =>
  assert.equal(doc.querySelector('#cart-summary').hidden, true));
check('badge returns to 0', () =>
  assert.equal(doc.querySelector('#cart-count').textContent, '0'));

report('cart.test.mjs');

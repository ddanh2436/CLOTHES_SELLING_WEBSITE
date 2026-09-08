/**
 * orders.test.mjs — order history with pre-seeded orders.
 *
 * Own process, for the same reason as cart.test.mjs: the stores read
 * localStorage when their module is first evaluated.
 */

import assert from 'node:assert/strict';
import { createDom, useWindow, bootApp, check, report, click, fire, tick } from './helpers/env.mjs';

const { dom } = createDom('orders.html');
const window = useWindow(dom);

const order = (code, createdAt, status, lines, total) => ({
  code,
  createdAt,
  status,
  customer: {
    fullName: 'Trần Thị B',
    phone: '0912345678',
    email: '',
    address: '12 Lê Lợi',
    district: 'Quận 1',
    city: 'TP. Hồ Chí Minh',
    note: '',
  },
  payment: { method: 'cod', label: 'Thanh toán khi nhận hàng (COD)' },
  lines,
  totals: { subtotal: total, discount: 0, shipping: 0, total, coupon: null },
});

window.localStorage.setItem(
  'shopvn:orders',
  JSON.stringify([
    order('DH-AAAA1111', Date.parse('2026-09-01T10:00:00Z'), 'pending', [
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
    ], 560000),
    order('DH-BBBB2222', Date.parse('2026-08-20T10:00:00Z'), 'done', [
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
    ], 2999000),
  ])
);

await bootApp();
const doc = window.document;

console.log('orders.html (2 orders seeded)');

check('both orders listed', () =>
  assert.equal(doc.querySelectorAll('.order-card').length, 2));

check('order code shown', () =>
  assert.match(doc.querySelector('.order-card__code').textContent, /DH-AAAA1111/));

check('total shown', () =>
  assert.match(doc.querySelector('.order-card__total').textContent, /560\.000/));

check('status badge reflects the order status', () =>
  assert.match(doc.querySelector('.order-card .badge').textContent, /Chờ xác nhận/));

check('completed order shows its own status', () =>
  assert.match(
    doc.querySelectorAll('.order-card')[1].querySelector('.badge').textContent,
    /Hoàn thành/
  ));

check('summary counts the orders', () =>
  assert.match(doc.querySelector('#orders-summary').textContent, /2\/2/));

check('tools are visible when there is history', () =>
  assert.equal(doc.querySelector('#orders-tools').hidden, false));

/* ------------------------------------------------------------ detail view */

check('detail starts collapsed', () =>
  assert.equal(doc.querySelector('.order-card__detail').hidden, true));

click(doc.querySelector('[data-toggle]'));
check('detail expands', () =>
  assert.equal(doc.querySelector('.order-card__detail').hidden, false));
check('shipping address shown in the detail', () =>
  assert.match(doc.querySelector('.order-card__meta').textContent, /Lê Lợi/));
check('variant shown on the line', () =>
  assert.match(doc.querySelector('.order-card__detail').textContent, /Kem/));

click(doc.querySelector('[data-toggle]'));
check('detail collapses again', () =>
  assert.equal(doc.querySelector('.order-card__detail').hidden, true));

/* --------------------------------------------------------------- look-up */

const search = doc.querySelector('#order-search');
search.value = 'DH-BBBB2222';
fire(search, 'input');
await tick(300);
check('lookup by order code filters the list', () =>
  assert.equal(doc.querySelectorAll('.order-card').length, 1));
check('the matching order is the one shown', () =>
  assert.match(doc.querySelector('.order-card__code').textContent, /DH-BBBB2222/));

search.value = 'nike';
fire(search, 'input');
await tick(300);
check('lookup by product name works', () =>
  assert.equal(doc.querySelectorAll('.order-card').length, 1));

search.value = 'khong-co-gi';
fire(search, 'input');
await tick(300);
check('no match shows an empty state', () =>
  assert.ok(doc.querySelector('#orders-root .empty-state')));

search.value = '';
fire(search, 'input');
await tick(300);
check('clearing the query restores the list', () =>
  assert.equal(doc.querySelectorAll('.order-card').length, 2));

/* -------------------------------------------------------------- re-order */

check('cart starts empty', () =>
  assert.equal(doc.querySelector('#cart-count').textContent, '0'));

click(doc.querySelector('[data-reorder]'));
check('re-ordering refills the cart with the original quantity', () =>
  assert.equal(doc.querySelector('#cart-count').textContent, '2'));

/* ---------------------------------------------------------------- clearing */

click(doc.querySelector('#clear-orders'));
check('history can be cleared', () =>
  assert.ok(doc.querySelector('#orders-root .empty-state')));
check('tools hide when there is no history', () =>
  assert.equal(doc.querySelector('#orders-tools').hidden, true));

report('orders.test.mjs');

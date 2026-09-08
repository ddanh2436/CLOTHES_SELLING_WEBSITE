/**
 * Smoke test for the pure-logic modules: cart pricing, coupons, catalogue
 * filtering and formatting. Runs in Node with a minimal browser shim.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/* ------------------------------------------------ minimal browser globals */
class MemoryStorage {
  #map = new Map();
  getItem(k) { return this.#map.has(k) ? this.#map.get(k) : null; }
  setItem(k, v) { this.#map.set(k, String(v)); }
  removeItem(k) { this.#map.delete(k); }
}

globalThis.window = {
  localStorage: new MemoryStorage(),
  sessionStorage: new MemoryStorage(),
  addEventListener() {},
  matchMedia: () => ({ matches: false, addEventListener() {} }),
};
globalThis.localStorage = window.localStorage;
globalThis.document = { documentElement: { dataset: {}, style: {} } };

// catalog.js fetches data/products.json; serve it from disk.
globalThis.fetch = async (url) => {
  const path = decodeURIComponent(new URL(url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
  const body = readFileSync(path, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(body) };
};

const load = (rel) => import(pathToFileURL(`${ROOT}${rel}`).href);

/* ---------------------------------------------------------------- format */
const fmt = await load('assets/js/core/format.js');

assert.equal(fmt.discountPercent(280000, 400000), 30);
assert.equal(fmt.discountPercent(400000, 400000), 0, 'no discount when equal');
assert.equal(fmt.discountPercent(400000, null), 0, 'no discount without oldPrice');
assert.equal(fmt.parseNumberInput('1.200.000'), 1200000);
assert.equal(fmt.parseNumberInput('abc'), null);
assert.equal(fmt.normalizeText('Áo Sơ Mi ĐỎ'), 'ao so mi do');
assert.match(fmt.generateOrderCode(), /^DH-[A-Z2-9]{8}$/);
console.log('format.js ok');

/* --------------------------------------------------------------- catalog */
const catalogApi = await load('assets/js/data/catalog.js');
const catalog = await catalogApi.loadCatalog();

const raw = JSON.parse(readFileSync(`${ROOT}data/products.json`, 'utf8'));
assert.equal(catalog.products.length, raw.products.length);
assert.ok(catalog.products.length >= 24, 'catalogue should not shrink');
assert.ok(catalog.brands.length > 5);
assert.ok(catalog.byId.get('prod-01'));
assert.equal(catalog.byId.get('prod-01').categoryName, 'Quần áo');

const cheap = catalogApi.queryProducts(catalog.products, { maxPrice: 300000 });
assert.ok(cheap.every((p) => p.price <= 300000), 'maxPrice filter');
assert.ok(cheap.length > 0);

const nike = catalogApi.queryProducts(catalog.products, { brands: ['Nike'] });
assert.ok(nike.every((p) => p.brand === 'Nike'));

const sorted = catalogApi.queryProducts(catalog.products, { sort: 'price-asc' });
for (let i = 1; i < sorted.length; i += 1) {
  assert.ok(sorted[i].price >= sorted[i - 1].price, 'price-asc ordering');
}

// Diacritic-insensitive search must still find the product.
const found = catalogApi.queryProducts(catalog.products, { query: 'giay' });
assert.ok(found.length > 0, 'accent-free query matches "Giày dép"');

const combined = catalogApi.queryProducts(catalog.products, {
  categories: ['quan-ao'],
  onSaleOnly: true,
  minRating: 4,
});
assert.ok(combined.every((p) => p.category === 'quan-ao' && p.discount > 0 && p.rating >= 4));
console.log('catalog.js ok — ' + catalog.products.length + ' products indexed');

/* ------------------------------------------------------------------ cart */
const cart = await load('assets/js/features/cart.js');
const p1 = catalog.byId.get('prod-01'); // 280.000
const p3 = catalog.byId.get('prod-03'); // 2.999.000, stock 9

cart.clearCart();
assert.equal(cart.getCount(), 0);
assert.equal(cart.getTotals().total, 0, 'empty cart charges no shipping');

cart.addItem(p1, { quantity: 2, size: 'M' });
assert.equal(cart.getCount(), 2);
assert.equal(cart.getSubtotal(), 560000);

// Same product, different size => a separate line (the old cart merged these).
cart.addItem(p1, { quantity: 1, size: 'L' });
assert.equal(cart.getCart().lines.length, 2, 'variant creates its own line');
assert.equal(cart.getCount(), 3);

// Same product AND same size => merges.
cart.addItem(p1, { quantity: 1, size: 'M' });
assert.equal(cart.getCart().lines.length, 2, 'identical variant merges');
assert.equal(cart.getCount(), 4);

// Stock ceiling is enforced.
const over = cart.addItem(p3, { quantity: 999 });
assert.equal(cart.getCart().lines.find((l) => l.id === 'prod-03').quantity, p3.stock);
assert.equal(over.ok, true);
const again = cart.addItem(p3, { quantity: 5 });
assert.equal(again.ok, false, 'cannot exceed stock');
assert.equal(again.reason, 'stock-limit');

// Shipping: free above the threshold.
let totals = cart.getTotals();
assert.ok(totals.subtotal > 500000);
assert.equal(totals.shipping, 0, 'free shipping over threshold');

cart.clearCart();
cart.addItem(p1, { quantity: 1 }); // 280.000 < 500.000
totals = cart.getTotals();
assert.equal(totals.shipping, 30000, 'shipping charged below threshold');
assert.equal(totals.freeShippingGap, 220000);
assert.equal(totals.total, 310000);

// Coupons.
assert.equal(cart.applyCoupon('KHONGCO').ok, false, 'unknown coupon rejected');
assert.equal(cart.applyCoupon('SALE50K').ok, false, 'minimum spend enforced');

assert.equal(cart.applyCoupon('chaoban').ok, true, 'coupon code is case-insensitive');
totals = cart.getTotals();
assert.equal(totals.discount, 28000, '10% of 280.000');
assert.equal(totals.total, 280000 - 28000 + 30000);

cart.applyCoupon('FREESHIP');
totals = cart.getTotals();
assert.equal(totals.shipping, 0, 'FREESHIP waives shipping');
assert.equal(totals.discount, 0);

cart.removeCoupon();
assert.equal(cart.getTotals().discount, 0);

// Quantity edits and removal.
const key = cart.getCart().lines[0].key;
cart.setQuantity(key, 5);
assert.equal(cart.getCount(), 5);
cart.setQuantity(key, 0);
assert.equal(cart.getCart().lines.length, 0, 'quantity 0 removes the line');

/* Carts written by the OLD site must not crash the new one. */
window.localStorage.setItem(
  'shopvn:cart',
  JSON.stringify([{ name: 'Colorful Pattern Shirts', price: '280.000', quantity: 2 }])
);
const cart2 = await import(
  pathToFileURL(`${ROOT}assets/js/features/cart.js`).href + '?v=2'
);
assert.equal(cart2.getCart().lines.length, 0, 'legacy string-price lines are discarded');
console.log('cart.js ok');

/* -------------------------------------------------------------- wishlist */
const wish = await load('assets/js/features/wishlist.js');
wish.clear();
assert.equal(wish.has('prod-01'), false);
assert.equal(wish.toggle('prod-01'), true);
assert.equal(wish.has('prod-01'), true);
assert.equal(wish.getCount(), 1);
assert.equal(wish.toggle('prod-01'), false);
assert.equal(wish.getCount(), 0);
console.log('wishlist.js ok');

/* --------------------------------------------------------------- compare */
const compare = await load('assets/js/features/compare.js');
compare.clear();
assert.equal(compare.getCount(), 0);
assert.equal(compare.toggle('prod-01').added, true);
assert.equal(compare.has('prod-01'), true);
assert.equal(compare.toggle('prod-01').added, false, 'toggling twice removes');
assert.equal(compare.getCount(), 0);

['prod-01', 'prod-02', 'prod-03', 'prod-04'].forEach((id) => compare.toggle(id));
assert.equal(compare.getCount(), compare.MAX_COMPARE);

const overflow = compare.toggle('prod-05');
assert.equal(overflow.ok, false, 'cannot exceed the compare limit');
assert.equal(overflow.reason, 'full');

compare.remove('prod-01');
assert.equal(compare.getCount(), 3);
assert.equal(compare.toggle('prod-05').added, true, 'a freed slot can be reused');
compare.clear();
assert.equal(compare.getCount(), 0);
console.log('compare.js ok');

/* --------------------------------------------------------------- reviews */
const reviewsApi = await load('assets/js/features/reviews.js');
const target = catalog.byId.get('prod-01');

assert.deepEqual(reviewsApi.getReviews(target.id), []);

// Validation.
assert.equal(reviewsApi.addReview(target.id, { rating: 0, name: 'A', comment: 'abcdef' }).ok, false);
assert.equal(reviewsApi.addReview(target.id, { rating: 6, name: 'A', comment: 'abcdef' }).ok, false);
assert.equal(reviewsApi.addReview(target.id, { rating: 5, name: '  ', comment: 'abcdef' }).ok, false);
assert.equal(reviewsApi.addReview(target.id, { rating: 5, name: 'A', comment: 'x' }).ok, false);

const baseline = reviewsApi.getRatingSummary(target);
assert.equal(baseline.total, target.reviewCount);
assert.equal(baseline.local, 0);

assert.equal(
  reviewsApi.addReview(target.id, { rating: 5, name: 'Lan', comment: 'Ao dep, vai mat.' }).ok,
  true
);

const after = reviewsApi.getRatingSummary(target);
assert.equal(after.total, baseline.total + 1);
assert.equal(after.local, 1);
assert.ok(after.average >= baseline.average, 'a 5-star review cannot lower the average');
assert.equal(after.distribution[4], 1, '5-star bucket counted');

// One review must not swing an average built on many existing ratings.
assert.ok(Math.abs(after.average - baseline.average) < 0.5);

// Reviews are stored per product.
assert.equal(reviewsApi.getReviews('prod-02').length, 0);

const [written] = reviewsApi.getReviews(target.id);
reviewsApi.removeReview(target.id, written.id);
assert.equal(reviewsApi.getReviews(target.id).length, 0);
console.log('reviews.js ok');

console.log('\nAll logic tests passed.');

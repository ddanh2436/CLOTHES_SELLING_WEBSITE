/**
 * catalog.js — the single source of truth for product data.
 *
 * Previously the catalogue existed in three incompatible places: hard-coded
 * markup in index.html, hard-coded markup in shop.html, and a Firebase
 * Realtime Database read in details.js — so a price change had to be made 26
 * times and could still disagree with itself. Every screen now reads here.
 */

import { normalizeText, discountPercent } from '../core/format.js';

const DATA_URL = new URL('../../../data/products.json', import.meta.url);

/** Promise cache: concurrent callers share one network request. */
let catalogPromise = null;

async function fetchCatalog() {
  const response = await fetch(DATA_URL);
  if (!response.ok) {
    throw new Error(`Không tải được dữ liệu sản phẩm (HTTP ${response.status})`);
  }
  const raw = await response.json();

  const categories = raw.categories ?? [];
  const tags = raw.tags ?? [];
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const tagNames = new Map(tags.map((t) => [t.id, t.name]));

  const products = (raw.products ?? []).map((product) => ({
    ...product,
    categoryName: categoryNames.get(product.category) ?? product.category,
    tagNames: (product.tags ?? []).map((id) => tagNames.get(id) ?? id),
    discount: discountPercent(product.price, product.oldPrice),
    inStock: (product.stock ?? 0) > 0,
    // Pre-computed once so filtering/searching never re-normalises per keystroke.
    searchIndex: normalizeText(
      [product.name, product.brand, categoryNames.get(product.category), product.description].join(' ')
    ),
  }));

  const brands = [...new Set(products.map((p) => p.brand))].sort((a, b) =>
    a.localeCompare(b, 'vi')
  );

  // Distinct colours, keyed by name so the same shade is offered once.
  const colorMap = new Map();
  products.forEach((product) => {
    (product.colors ?? []).forEach((color) => {
      if (!colorMap.has(color.name)) colorMap.set(color.name, color);
    });
  });
  const colors = [...colorMap.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  return {
    products,
    categories,
    tags,
    brands,
    colors,
    byId: new Map(products.map((p) => [p.id, p])),
    priceBounds: {
      min: Math.min(...products.map((p) => p.price)),
      max: Math.max(...products.map((p) => p.price)),
    },
  };
}

export function loadCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetchCatalog().catch((error) => {
      // Do not cache a failure — let the next caller retry.
      catalogPromise = null;
      throw error;
    });
  }
  return catalogPromise;
}

export async function getProduct(id) {
  const { byId } = await loadCatalog();
  return byId.get(id) ?? null;
}

export async function getProductsByTag(tag, limit = Infinity) {
  const { products } = await loadCatalog();
  return products.filter((p) => p.tags.includes(tag)).slice(0, limit);
}

/** Same category first, then same brand, never the product itself. */
export async function getRelated(product, limit = 4) {
  const { products } = await loadCatalog();
  const scored = products
    .filter((p) => p.id !== product.id)
    .map((p) => ({
      product: p,
      score: (p.category === product.category ? 2 : 0) + (p.brand === product.brand ? 1 : 0),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((entry) => entry.product);
}

export const SORTS = {
  featured: { label: 'Nổi bật', compare: null },
  'price-asc': { label: 'Giá: thấp đến cao', compare: (a, b) => a.price - b.price },
  'price-desc': { label: 'Giá: cao đến thấp', compare: (a, b) => b.price - a.price },
  'name-asc': { label: 'Tên: A đến Z', compare: (a, b) => a.name.localeCompare(b.name, 'vi') },
  rating: { label: 'Đánh giá cao nhất', compare: (a, b) => b.rating - a.rating },
  discount: { label: 'Giảm giá nhiều nhất', compare: (a, b) => b.discount - a.discount },
};

/**
 * Filter + sort in one pass over the catalogue.
 *
 * @param {Array} products
 * @param {object} criteria
 * @param {string[]} [criteria.categories]
 * @param {string[]} [criteria.brands]
 * @param {string[]} [criteria.colors]
 * @param {number}   [criteria.minPrice]
 * @param {number}   [criteria.maxPrice]
 * @param {number}   [criteria.minRating]
 * @param {boolean}  [criteria.inStockOnly]
 * @param {boolean}  [criteria.onSaleOnly]
 * @param {string}   [criteria.query]
 * @param {string}   [criteria.sort]
 */
export function queryProducts(products, criteria = {}) {
  const {
    categories = [],
    brands = [],
    colors = [],
    minPrice = null,
    maxPrice = null,
    minRating = 0,
    inStockOnly = false,
    onSaleOnly = false,
    query = '',
    sort = 'featured',
  } = criteria;

  const terms = normalizeText(query).split(/\s+/).filter(Boolean);

  let result = products.filter((product) => {
    if (categories.length && !categories.includes(product.category)) return false;
    if (brands.length && !brands.includes(product.brand)) return false;
    if (
      colors.length &&
      !(product.colors ?? []).some((color) => colors.includes(color.name))
    ) {
      return false;
    }
    if (minPrice != null && product.price < minPrice) return false;
    if (maxPrice != null && product.price > maxPrice) return false;
    if (minRating && product.rating < minRating) return false;
    if (inStockOnly && !product.inStock) return false;
    if (onSaleOnly && product.discount <= 0) return false;
    if (terms.length && !terms.every((term) => product.searchIndex.includes(term))) return false;
    return true;
  });

  const comparator = SORTS[sort]?.compare;
  if (comparator) {
    result = [...result].sort(comparator);
  }
  return result;
}

/** Lightweight search used by the header autocomplete. */
export async function searchProducts(query, limit = 6) {
  if (!query.trim()) return [];
  const { products } = await loadCatalog();
  return queryProducts(products, { query }).slice(0, limit);
}

/**
 * about.js — fills the milestone figures from the catalogue.
 *
 * These numbers used to be typed into the HTML, so they quietly went stale
 * every time a product was added.
 */

import { $ } from '../core/dom.js';
import { formatNumber } from '../core/format.js';
import { loadCatalog } from '../data/catalog.js';

export async function init() {
  if (!$('#ms-products')) return;

  const { products, brands, categories } = await loadCatalog();
  const inStock = products.filter((product) => product.inStock).length;

  $('#ms-products').textContent = `${formatNumber(inStock)}+`;
  $('#ms-brands').textContent = formatNumber(brands.length);

  const categoryCount = $('#ms-categories');
  if (categoryCount) categoryCount.textContent = formatNumber(categories.length);
}

/**
 * reviews.js — customer reviews, stored per browser.
 *
 * The star ratings in the catalogue were decorative numbers with no way for a
 * shopper to contribute. Reviews written here are local to the visitor's
 * browser (there is no backend); they are merged with the catalogue's baseline
 * rating so the displayed average moves when a review is added.
 */

import { readJson, writeJson } from '../core/storage.js';

const KEY = 'reviews';

/** @returns {Object<string, Array>} all reviews, keyed by product id. */
function readAll() {
  const stored = readJson(KEY, {});
  return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
}

/** @returns {Array<{id, rating, name, comment, createdAt}>} newest first. */
export function getReviews(productId) {
  const list = readAll()[productId];
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * @param {string} productId
 * @param {{rating: number, name: string, comment: string}} review
 * @returns {{ok: boolean, message?: string}}
 */
export function addReview(productId, { rating, name, comment }) {
  const score = Number(rating);
  if (!Number.isFinite(score) || score < 1 || score > 5) {
    return { ok: false, message: 'Vui lòng chọn số sao từ 1 đến 5.' };
  }
  if (!String(name ?? '').trim()) {
    return { ok: false, message: 'Vui lòng nhập tên của bạn.' };
  }
  if (String(comment ?? '').trim().length < 5) {
    return { ok: false, message: 'Nhận xét cần ít nhất 5 ký tự.' };
  }

  const all = readAll();
  const list = Array.isArray(all[productId]) ? all[productId] : [];

  list.push({
    id: `rv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    rating: Math.round(score),
    name: String(name).trim().slice(0, 60),
    comment: String(comment).trim().slice(0, 800),
    createdAt: Date.now(),
  });

  all[productId] = list;
  writeJson(KEY, all);
  return { ok: true };
}

export function removeReview(productId, reviewId) {
  const all = readAll();
  if (!Array.isArray(all[productId])) return;
  all[productId] = all[productId].filter((review) => review.id !== reviewId);
  writeJson(KEY, all);
}

/**
 * Combine the catalogue's baseline rating with locally written reviews, so a
 * single new review does not swing the average of a product with 400 ratings.
 *
 * @returns {{average: number, total: number, local: number, distribution: number[]}}
 */
export function getRatingSummary(product) {
  const local = getReviews(product.id);
  const baseCount = Number(product.reviewCount) || 0;
  const baseRating = Number(product.rating) || 0;

  const total = baseCount + local.length;
  const sum = baseRating * baseCount + local.reduce((acc, review) => acc + review.rating, 0);

  // distribution[0] is the count of 1-star reviews (local only — the baseline
  // has no breakdown).
  const distribution = [0, 0, 0, 0, 0];
  local.forEach((review) => {
    distribution[review.rating - 1] += 1;
  });

  return {
    average: total ? Number((sum / total).toFixed(1)) : 0,
    total,
    local: local.length,
    distribution,
  };
}

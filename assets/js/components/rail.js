/**
 * rail.js — horizontal carousel built on CSS scroll-snap.
 *
 * Replaces Swiper (a ~150 KB CDN dependency the old site loaded on every page
 * to slide two rows). Native scrolling also keeps touch, trackpad and keyboard
 * behaviour that a JS carousel has to reimplement.
 */

import { $ } from '../core/dom.js';

export function initRail(root) {
  if (!root) return;
  const track = $('.rail__track', root);
  const prev = $('[data-rail="prev"]', root);
  const next = $('[data-rail="next"]', root);
  if (!track) return;

  const step = () => Math.max(240, track.clientWidth * 0.8);

  const sync = () => {
    if (!prev || !next) return;
    const maxScroll = track.scrollWidth - track.clientWidth - 1;
    prev.disabled = track.scrollLeft <= 0;
    next.disabled = track.scrollLeft >= maxScroll;
  };

  prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));

  track.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}

export function initAllRails(scope = document) {
  scope.querySelectorAll('.rail').forEach(initRail);
}

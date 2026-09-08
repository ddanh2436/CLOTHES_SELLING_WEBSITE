/**
 * lightbox.js — full-screen image viewer for the product gallery.
 *
 * Built once and reused, with keyboard support (arrows to move, Escape to
 * close) and focus restored to whatever opened it.
 */

import { $, lockScroll, trapFocus } from '../core/dom.js';

let node;
let releaseFocus = null;
const state = { images: [], index: 0, label: '' };

function paint() {
  if (!node) return;
  const image = $('.lightbox__img', node);
  const counter = $('.lightbox__counter', node);
  const multiple = state.images.length > 1;

  image.src = state.images[state.index] ?? '';
  image.alt = `${state.label} — ảnh ${state.index + 1}`;
  counter.textContent = `${state.index + 1} / ${state.images.length}`;
  counter.hidden = !multiple;

  $('[data-lb="prev"]', node).hidden = !multiple;
  $('[data-lb="next"]', node).hidden = !multiple;
}

function step(delta) {
  if (state.images.length < 2) return;
  state.index = (state.index + delta + state.images.length) % state.images.length;
  paint();
}

function ensure() {
  if (node && document.body.contains(node)) return node;

  node = document.createElement('div');
  node.className = 'lightbox';
  node.setAttribute('role', 'dialog');
  node.setAttribute('aria-modal', 'true');
  node.setAttribute('aria-label', 'Xem ảnh sản phẩm');
  node.innerHTML = `
    <button class="lightbox__close" type="button" data-lb="close" aria-label="Đóng">
      <i class="fa-solid fa-xmark" aria-hidden="true"></i>
    </button>
    <button class="lightbox__nav lightbox__nav--prev" type="button" data-lb="prev" aria-label="Ảnh trước">
      <i class="fa-solid fa-chevron-left" aria-hidden="true"></i>
    </button>
    <figure class="lightbox__figure">
      <img class="lightbox__img" src="" alt="">
      <figcaption class="lightbox__counter"></figcaption>
    </figure>
    <button class="lightbox__nav lightbox__nav--next" type="button" data-lb="next" aria-label="Ảnh sau">
      <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
    </button>
  `;

  node.addEventListener('click', (event) => {
    const action = event.target.closest('[data-lb]')?.dataset.lb;
    if (action === 'close') closeLightbox();
    else if (action === 'prev') step(-1);
    else if (action === 'next') step(1);
    // Clicking the backdrop (but not the picture) closes.
    else if (event.target === node) closeLightbox();
  });

  document.addEventListener('keydown', (event) => {
    if (!node.classList.contains('is-open')) return;
    if (event.key === 'Escape') closeLightbox();
    else if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
  });

  document.body.append(node);
  return node;
}

export function closeLightbox() {
  if (!node?.classList.contains('is-open')) return;
  node.classList.remove('is-open');
  lockScroll(false);
  releaseFocus?.();
  releaseFocus = null;
}

/**
 * @param {string[]} images
 * @param {number} startIndex
 * @param {string} label Product name, used for the alt text.
 */
export function openLightbox(images, startIndex = 0, label = '') {
  const list = (images ?? []).filter(Boolean);
  if (!list.length) return;

  const target = ensure();
  state.images = list;
  state.index = Math.max(0, Math.min(list.length - 1, startIndex));
  // Assigned to img.alt as a property, so it must stay unescaped.
  state.label = label;
  paint();

  target.classList.add('is-open');
  lockScroll(true);
  releaseFocus = trapFocus(target);
}

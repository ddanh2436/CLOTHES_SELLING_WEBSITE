/**
 * env.mjs — a minimal browser environment for the tests.
 *
 * The site itself needs no build step and no dependencies; jsdom is a
 * development-only tool so the pages can be rendered and asserted on in CI or
 * from the terminal.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM, VirtualConsole } from 'jsdom';

/** Absolute path to the repository root. */
export const ROOT = fileURLToPath(new URL('../../', import.meta.url));

const failures = [];
let renderSeq = 0;

/** Serve local files to `fetch()` so catalog.js can load data/products.json. */
function installFetch() {
  globalThis.fetch = async (url) => {
    const path = decodeURIComponent(new URL(url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
    const body = readFileSync(path, 'utf8');
    return { ok: true, status: 200, json: async () => JSON.parse(body) };
  };
}

/** Point the module-level browser globals at a given jsdom window. */
export function useWindow(dom) {
  const { window } = dom;

  globalThis.window = window;
  globalThis.document = window.document;
  globalThis.localStorage = window.localStorage;
  globalThis.sessionStorage = window.sessionStorage;
  globalThis.HTMLElement = window.HTMLElement;
  globalThis.Element = window.Element;
  globalThis.Node = window.Node;
  globalThis.CustomEvent = window.CustomEvent;
  globalThis.FormData = window.FormData;
  globalThis.getComputedStyle = window.getComputedStyle.bind(window);

  // jsdom implements neither of these, and both are called during rendering.
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.scrollTo = () => {};
  window.confirm = () => true;
  window.Element.prototype.scrollIntoView = () => {};
  window.Element.prototype.scrollBy = () => {};

  installFetch();
  return window;
}

export function createDom(file, search = '') {
  const html = readFileSync(`${ROOT}${file}`, 'utf8');
  const virtualConsole = new VirtualConsole();
  const errors = [];
  virtualConsole.on('jsdomError', (error) => errors.push(error.message));
  virtualConsole.on('error', (...args) => errors.push(args.join(' ')));

  const dom = new JSDOM(html, {
    url: `http://localhost/${file}${search}`,
    pretendToBeVisual: true,
    virtualConsole,
  });

  return { dom, errors };
}

/**
 * Load a page and run app.js against it.
 *
 * Note: only app.js is cache-busted. Node caches the rest of the module graph
 * for the life of the process, which mirrors a single-page-app more than it
 * does real navigation — so state written by an earlier page is still there.
 * Tests that need a pristine store run in their own process (see cart.test.mjs).
 */
export async function renderPage(file, search = '') {
  const { dom, errors } = createDom(file, search);
  useWindow(dom);

  await import(pathToFileURL(`${ROOT}assets/js/app.js`).href + `?run=${++renderSeq}`);
  await new Promise((resolve) => setTimeout(resolve, 350));

  errors.forEach((error) => console.log('    [console] ' + String(error).slice(0, 200)));
  return { dom, doc: dom.window.document, errors };
}

export async function bootApp() {
  await import(pathToFileURL(`${ROOT}assets/js/app.js`).href + `?run=${++renderSeq}`);
  await new Promise((resolve) => setTimeout(resolve, 350));
}

export function check(name, fn) {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
    console.log(`  FAIL ${name}: ${error.message}`);
  }
}

export function report(label) {
  console.log('\n' + '='.repeat(56));
  if (failures.length) {
    console.log(`${label}: ${failures.length} failure(s)`);
    failures.forEach((failure) => console.log('  - ' + failure));
    process.exitCode = 1;
  } else {
    console.log(`${label}: all checks passed.`);
  }
}

/** Let pending promises settle (used for UI that renders after an await). */
export const tick = (ms = 60) => new Promise((resolve) => setTimeout(resolve, ms));

export const click = (element) =>
  element.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));

export const fire = (element, type) =>
  element.dispatchEvent(new window.Event(type, { bubbles: true }));

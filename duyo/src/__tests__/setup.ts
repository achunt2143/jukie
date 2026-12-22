import { vi } from 'vitest';

// jsdom has no layout, canvas or media queries. Remochi measures text on a canvas and
// observes sizes; these stubs stand in for the browser APIs, they do not model them.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as { ResizeObserver?: unknown }).ResizeObserver ??= ResizeObserverStub;

HTMLCanvasElement.prototype.getContext = (() => ({
  font: '',
  measureText: (text: string) => ({ width: text.length * 8 }),
  fillRect() {},
  clearRect() {},
  beginPath() {},
  closePath() {},
  moveTo() {},
  lineTo() {},
  arc() {},
  arcTo() {},
  quadraticCurveTo() {},
  bezierCurveTo() {},
  rect() {},
  clip() {},
  fill() {},
  stroke() {},
  save() {},
  restore() {},
  scale() {},
  translate() {},
  rotate() {},
  drawImage() {},
  createLinearGradient: () => ({ addColorStop() {} }),
  createRadialGradient: () => ({ addColorStop() {} }),
  getImageData: () => ({ data: [] }),
  setTransform() {},
})) as unknown as typeof HTMLCanvasElement.prototype.getContext;

window.matchMedia ??= ((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
})) as unknown as typeof window.matchMedia;

Element.prototype.scrollIntoView ??= () => {};
Element.prototype.setPointerCapture ??= () => {};
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;

// Duyo redraws from outside React's own events, so the tests wait for the page (vi.waitFor)
// instead of wrapping every change in act().
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = false;

// A token is needed to configure MusicKit, but the tests run against dev/mock-musickit.js.
vi.stubEnv('VITE_MUSICKIT_DEV_TOKEN', 'test-token');

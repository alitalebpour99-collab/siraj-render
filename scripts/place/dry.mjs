// A film of the place look without a browser: its geometry, camera and plates are worked out frame by frame, nothing is
// drawn. So a plate over the Quran's text is found in seconds, before the server draws for two hours.
import { onQuran } from "../../src/place/kit.js";

/** As wide as letters may get (0.44 of their height on average; measured in Garamond: 0.42), so that a plate is never judged too small. */
const context = () => {
  const own = { font: "10px x", measureText: (s) => ({ width: [...String(s)].filter((c) => !/[\u064b-\u065f\u0670]/.test(c)).length * Number(/(\d+(?:\.\d+)?)px/.exec(own.font)?.[1] ?? 10) * 0.44 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) };
  return new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
};
/** Runs `make(data)` with a stand-in for the page; `each(t, points, film)` sees the Quran text of every frame `step` apart. */
export function dryRun(make, data, each = () => {}, { step = 3, from = 0, to = Infinity } = {}) {
  const before = globalThis.document;
  globalThis.SIRAJ_DRY = true;
  globalThis.document = { createElement: () => { const c = context(); return { width: 0, height: 0, getContext: () => c, style: {}, addEventListener() {} }; } };
  try {
    const film = make(data), n = Math.min(to, Math.floor(film.seconds * 30)), faults = [];
    for (let f = from; f < n; f += step) {
      try { film.frame(f, 1); } catch (e) { faults.push(`${(f / 30).toFixed(1)} s: ${e.message}`); }
      each(f / 30, film.text(), film);
    }
    return { frames: Math.ceil((n - from) / step), faults };
  } finally {
    delete globalThis.SIRAJ_DRY;
    globalThis.document = before;
  }
}
export { onQuran };

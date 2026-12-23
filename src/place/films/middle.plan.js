// What of «middle» is needed without a picture: the pages it opens, the places it was drawn for, and its clock.
export const PAGES = 604;
/** The film is drawn on this clock (seconds): where each line of the voice began and ended when it was directed. */
const DRAWN = { hook: [0.25, 3.95], verses: [4.35, 8.2], words: [8.65, 13.3], letters: [13.75, 20.8], end: [21.25, 23.2] };
const GAP = 0.44;
export const TAIL = 0.5;
/** The places the camera and the leaves were directed for: a job with others must be directed anew. */
export const DIRECTED = { byVerse: ["26:186", "26:187"], byWord: "18:77", byLetter: "18:73" };
/** The pages whose text the film shows (the open pairs and the leaves that fly by). */
export const SHOWN = [101, 102, 299, 300, 301, 302, 303, 304, 373, 374, 375, 376];

/** The lines of a voice, one after the other with a breath between: `lines` = [{ id, seconds, words: [{ text, start, end }] }]. */
export function placed(lines) {
  let at = DRAWN.hook[0];
  return lines.map((l) => {
    const w = l.words.map((x) => [x.text, at + x.start, at + x.end]);
    const out = { id: l.id, at, w };
    at = w.at(-1)[2] + GAP;
    return out;
  });
}
export const secondsOf = (L) => L.at(-1).w.at(-1)[2] + TAIL;

/** From the voice's clock to the film's: piecewise linear through the start and the end of each line. */
export function warp(L) {
  const pts = [[0, 0]];
  for (const l of L) pts.push([l.at, DRAWN[l.id][0]], [l.w.at(-1)[2], DRAWN[l.id][1]]);
  return (t) => {
    let k = 1;
    while (k < pts.length - 1 && t > pts[k][0]) k++;
    const [a, b] = [pts[k - 1], pts[k]];
    return b[1] + (t - b[0]) * (t > b[0] ? 1 : (b[1] - a[1]) / (b[0] - a[0]));
  };
}
/** When a line's counter lands, on the film's clock: as its number begins to be said, so eye and ear agree. */
export function landAt(L, id) {
  const l = L.find((x) => x.id === id);
  return warp(L)((l.w.find((w) => /^\d/.test(w[0])) ?? l.w.at(-1))[1]) + 0.2;
}
/** The flights of the leaves, on the film's clock. The first is under way in the first picture, the second begins while
 *  the question still stands (no empty picture, 23 Dec); the last begins on the last words, so the film runs into itself. */
export const FLIGHTS = [[-0.75, 2.0], [2.75, 4.95], [8.35, 10.2], [21.95, 23.75]];
/** How often a picture is drawn: twice (a soft blur) while leaves fly, once else. On the server each drawing costs 5 s. */
export const passes = (t) => (FLIGHTS.some(([a, b]) => t > a && t < b) ? 2 : 1);
/** When a leaf lands, in seconds of the film's clock: [time, how loud]. The page sound is laid there. */
export const LEAVES = FLIGHTS.flatMap(([a, b]) => Array.from({ length: 11 }, (_, i) => a + (i * (b - a - 0.95)) / 10 + 0.5).filter((t) => t > 0.05 && t < DRAWN.end[1] + TAIL - 0.1));

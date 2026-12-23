// What of «middle» is needed without a picture: the pages it opens, the places it was drawn for, and its clock.
export const PAGES = 604;
/** The film is drawn on this clock (seconds): where each line of the voice began and ended when it was directed. */
const DRAWN = { hook: [0.25, 3.733], verses: [4.15, 10.094], words: [10.55, 16.494], letters: [16.95, 22.43], end: [22.9, 27.1] };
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
/** The flights of the leaves, on the film's clock. The first is under way in the first picture; the last begins on the
 *  last word and takes the book back to where the first picture finds it, so the film runs into itself. */
export const FLIGHTS = [[-0.75, 2.35], [3.75, 6.05], [10.15, 12.25], [26.15, 27.95]];
/** How often a picture is drawn: twice (a soft blur) while leaves fly, once else. On the server each drawing costs 5 s. */
export const passes = (t) => (FLIGHTS.some(([a, b]) => t > a && t < b) ? 2 : 1);
/** When a leaf lands, in seconds of the film's clock: [time, how loud]. The page sound is laid there. */
export const LEAVES = FLIGHTS.flatMap(([a, b]) => Array.from({ length: 11 }, (_, i) => a + (i * (b - a - 0.95)) / 10 + 0.5).filter((t) => t > 0.05 && t < DRAWN.end[1] + TAIL - 0.1));

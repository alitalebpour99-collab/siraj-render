// The place look (22 Dec 2026): the film follows the voice, the leaves are heard where they land, and a check that could
// not run holds the film. Run: node --experimental-strip-types --test scripts/place.test.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import * as middle from "../src/place/films/middle.plan.js";
import { create } from "../src/place/films/middle.js";
import { onQuran, plateProblem } from "../src/place/kit.js";
import { dryRun } from "./place/dry.mjs";
import { coresFor } from "./cores.mjs";
import { hasArabic, DRAW_MAX_MIN, drawingStops, drawMinutes, isPlace, placeGate, soundFirst, spokenLines, twoLooks } from "./place/run.mjs";

const line = (id, seconds, n = 6) => ({ id, seconds, words: Array.from({ length: n }, (_, i) => ({ text: `w${i}`, start: (seconds * i) / n, end: (seconds * (i + 1)) / n })) });
const voice = (k) => ["hook", "verses", "words", "letters", "end"].map((id, i) => line(id, [3.7, 3.9, 4.6, 7, 2][i] * k));

test("a slower or a quicker voice moves the picture with it: each line meets its own scene", () => {
  for (const k of [0.8, 1, 1.3]) {
    const L = middle.placed(voice(k));
    const back = middle.warp(L);
    const starts = [0.25, 4.35, 8.65, 13.75, 21.25];
    L.forEach((l, i) => assert.ok(Math.abs(back(l.at) - starts[i]) < 1e-6, `${l.id} at ${k}`));
    for (let t = 0, last = -1; t < middle.secondsOf(L); t += 0.05) { const x = back(t); assert.ok(x > last); last = x; }
    for (let i = 1; i < L.length; i++) assert.ok(L[i].at - L[i - 1].w.at(-1)[2] >= 0.3, "a breath between two lines");
  }
});

test("a counter lands as its number is said, for a quick and a slow voice", () => {
  for (const k of [0.8, 1, 1.3]) {
    const v = voice(k);
    v[2].words[4].text = "38,900";
    v[2].words[5].text = "77,800.";
    const L = middle.placed(v), at = middle.warp(L)(L[2].w[4][1]);
    assert.ok(Math.abs(middle.landAt(L, "words") - at - 0.2) < 1e-6);
    assert.ok(middle.landAt(L, "words") < middle.warp(L)(L[2].w[5][1]) + 0.2, "before the second number");
  }
});

test("the film runs into itself: leaves fly in the first picture and again on the last word, and are drawn twice only then", () => {
  assert.equal(middle.passes(0), 2);
  const end = 23.2 + middle.TAIL;
  assert.equal(middle.passes(end - 0.1), 2);
  assert.equal(middle.passes(7), 1);
  const [from, to] = middle.FLIGHTS.at(-1);
  assert.ok(from < 23.2 && to > end, "it begins before the last word ends and is still flying in the last picture");
  assert.ok(middle.FLIGHTS[1][0] < 3.95, "the pages turn again while the question still stands: no empty picture");
  assert.ok(middle.LEAVES.every((t) => t > 0 && t < end), "no page is heard after the film");
  // the cost: on the server one drawing is 5.6 s (measured, 23 Dec), and the film has to be done well inside the limit
  let drawn = 0;
  for (let f = 0; f < end * 30; f++) drawn += middle.passes(f / 30);
  assert.ok((drawn * 5.6) / 60 < DRAW_MAX_MIN * 0.75, `${Math.round((drawn * 5.6) / 60)} minutes`);
});

test("23 December: the sound is heard before anything is drawn, and a voice nobody understands costs no drawing", async () => {
  const laid = [], lay = (m) => { laid.push(m); return { file: `mix${laid.length}`, leaves: 1 }; };
  const says = (...v) => { let i = 0; return async (q) => { assert.equal(q.media, `mix${i + 1}`); return { verdict: v[i++], problems: [{ second: 15, expected: "77,800", heard: "800" }] }; }; };
  const ask = (hear, over = {}) => { laid.length = 0; return soundFirst({ lay, script: "x", lang: "en", arabic: false, hear, ...over }); };
  assert.equal((await ask(says("pass"))).file, "mix1");
  assert.equal((await ask(says("fail", "pass"))).file, "mix2", "the mix that was understood goes into the film");
  assert.ok(laid[1].humDb < laid[0].humDb && laid[1].paperDb < laid[0].paperDb, "each next mix is quieter under the voice");
  await assert.rejects(ask(says("fail", "fail", "fail")), /nothing was drawn.*77,800/);
  assert.equal(laid.length, 3, "three tries, not more");
  assert.equal((await ask(says("could_not_run"))).tries, 1, "no answer is no verdict: the gate on the finished film decides");
  assert.equal((await ask(async () => assert.fail("not asked"), { arabic: true })).tries, 0, "with a recitation a person listens");
});

test("22 December: a film that needs 220 minutes is stopped early, one that needs 95 is not", () => {
  assert.equal(drawMinutes(60, 0.05), null, "too early to tell");
  assert.ok(drawMinutes(33 * 60, 0.15) > DRAW_MAX_MIN);
  assert.ok(drawMinutes(14 * 60, 0.15) < DRAW_MAX_MIN);
});

test("24 December: a first forecast that is far too high does not stop a film; the clock and a hopeless pace do", () => {
  // 23 Dec, a film that was done after 76 minutes: what was forecast at each tenth
  for (const [at, told] of [[0.2, 112], [0.3, 116], [0.4, 112], [0.5, 110], [0.9, 84]]) assert.equal(drawingStops(told * 60 * at, at), false, `${at}`);
  assert.equal(drawingStops(150 * 60 * 0.121, 0.121), false, "24 Dec: stopped at 12 % for 150 minutes");
  assert.equal(drawingStops(DRAW_MAX_MIN * 60, 0.9), true, "the limit itself stays");
  assert.equal(drawingStops(240 * 60 * 0.3, 0.3), true, "hopeless: no need to wait for the limit");
});

test("a render stays on as many cores as it may use, the least busy ones", () => {
  assert.deepEqual(coresFor("250000 100000", [0.1, 0.9, 0.8, 0.2, 0.3, 0.7, 0.1, 0.1]), [1, 2, 5]);
  assert.equal(coresFor("max 100000", [1, 1, 1, 1]), null);
  assert.equal(coresFor("400000 100000", [1, 1, 1, 1]), null);
  assert.equal(coresFor(undefined, [1, 1]), null);
});

test("only the film that was directed is drawn in this look, and only in its language", () => {
  const p = { kind: "insight", lang: "en", format: "middle", episode: "three" };
  assert.equal(isPlace(p, {}), true);
  assert.equal(isPlace({ ...p, lang: "fa" }, {}), false);
  assert.equal(isPlace({ ...p, format: "only" }, {}), false);
  assert.equal(isPlace(p, { SIRAJ_PLACE: "off" }), false);
});

test("letters stand where a phone shows them, and never on one another", () => {
  assert.equal(plateProblem([65, 1448, 915, 1552]), null);
  assert.match(plateProblem([10, 300, 500, 500]), /outside/);
  assert.match(plateProblem([100, 120, 500, 300]), /outside/);
  assert.match(plateProblem([200, 1448, 1000, 1552]), /buttons/);
  assert.match(plateProblem([100, 300, 500, 500], [[400, 450, 900, 700]]), /another plate/);
});

test("a voice without a time for every word is refused, not guessed", () => {
  const say = [{ id: "hook", say: "one two three" }];
  assert.throws(() => spokenLines(say, { lines: [{ id: "hook", file: "x", seconds: 1, words: [[0, 1]] }] }), /a time for each/);
  assert.deepEqual(spokenLines(say, { lines: [{ id: "hook", file: "x", seconds: 1, words: [[0, 300], [350, 600], [610, 990]] }] })[0].words[1], { text: "two", start: 0.35, end: 0.6 }, "the service counts in milliseconds");
  assert.throws(() => spokenLines(say, { lines: [] }), /has the line hook/);
});

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "place-"));
const clip = (name, src) => { const f = path.join(dir, name); execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", src, "-t", "4", "-pix_fmt", "yuv420p", f]); return f; };
const good = { hear: async () => ({ verdict: "pass", score: 0.97 }), look: async () => ({ score: 8.8, person: false }) };
const gate = (file, over = {}) => placeGate({ file, seconds: 4, script: "a", lang: "en", arabic: false, sheet: path.join(dir, "s.jpg"), ...good, ...over });

test("the gate: passes a moving film; holds it when a check fails, crashes or did not run", async () => {
  const moving = clip("m.mp4", "testsrc2=s=270x480:r=30");
  assert.equal((await gate(moving)).pass, true);
  assert.match((await gate(moving)).sha256, /^[0-9a-f]{64}$/);
  for (const over of [{ hear: async () => ({ verdict: "could_not_run", why: ["listener is not set up"] }) }, { hear: async () => ({ verdict: "fail" }) }, { hear: async () => { throw new Error("x"); } }, { look: async () => { throw new Error("x"); } }, { look: async () => ({ score: null }) }, { look: async () => ({ score: 8.4 }) }, { look: async () => ({ score: 9, person: true }) }])
    assert.equal((await gate(moving, over)).pass, false);
  assert.equal((await gate(clip("s.mp4", "color=c=beige:s=270x480:r=30"))).pass, false);
});

test("when the first judge refuses, the second gives both looks; half an answer or no judge is never a pass", async () => {
  const says = (...l) => { let i = 0; return async () => { const x = l[i++]; if (x instanceof Error) throw x; return { score: x, person_depicted: false, issues: [] }; }; };
  assert.deepEqual((({ score, by }) => ({ score, by }))(await twoLooks([["a", says(new Error("403"))], ["b", says(9, 8.6)]])), { score: 8.6, by: "b" });
  assert.equal((await twoLooks([["a", says(8.1, 9)], ["b", says(9.5, 9.5)]])).score, 8.1, "a low score is an answer, the second judge is not asked");
  assert.equal((await twoLooks([["a", says(9, new Error("403"))], ["b", says(8, 8.8)]])).score, 8, "looks of two judges are not mixed");
  await assert.rejects(twoLooks([["a", says(new Error("403"))], ["b", null]]), /no picture judge/);
  for (const bad of [null, "9", 11, NaN]) await assert.rejects(twoLooks([["a", says(9, bad)]]), /no picture judge/);
});

test("the listener is told every time whether there is Arabic; a recitation always waits for a person", async () => {
  const moving = path.join(dir, "m.mp4"), asked = [];
  const by_hand = { verdict: "could_not_run", final: true, by_hand: [{ text: "" }], narration: { verdict: "pass" } };
  const held = await gate(moving, { arabic: true, narration: "n.wav", hear: async (q) => { asked.push(q); return by_hand; } });
  assert.equal(held.pass, false);
  assert.equal(held.heard.next, "hold");
  assert.match(held.hard.join(" "), /خودتان گوش کنید/);
  assert.deepEqual([asked[0].arabic, asked[0].narration], [true, "n.wav"]);
  await assert.rejects(gate(moving, { arabic: undefined }), /true or false/);
  const wrong = await gate(moving, { hear: async () => ({ verdict: "fail", problems: [{ second: 3, expected: "cave", heard: "gave" }] }) });
  assert.match(wrong.hard.join(" "), /cave.*gave/);
  assert.deepEqual([hasArabic({}, "the word وليتلطف", "en"), hasArabic({}, "plain", "en"), hasArabic({ RECITES: true }, "x", "fa"), hasArabic({}, "سلام", "fa")], [true, false, true, false]);
});

// 25 Dec 2026: in the first film of this look the counter plate and the captions lay on lines of the page.
test("no plate and no caption ever lies on the text of the Quran: every frame, quick and slow voice", () => {
  // stand-in pages: only the place of the text block matters here, not its words
  const page = (s, a, n) => [s, a, Array.from({ length: n }, () => "\u0628\u0628\u0628\u0628").join(" ")];
  const pageText = Object.fromEntries(middle.SHOWN.map((p) => [p, [page(2, p, 110)]]));
  pageText[302] = [page(18, 76, 20), page(18, 77, 24), page(18, 78, 60)];
  pageText[301] = [page(18, 70, 70), page(18, 73, 10), page(18, 74, 25)];
  pageText[375] = [page(26, 185, 12), page(26, 186, 9), page(26, 187, 11), page(26, 188, 80)];
  const said = { hook: "The Quran has three middles. Which one? It depends what you count.", verses: "By verses, it lies between verse 186 and verse 187 of Surah 26.", words: "By words, it is this one: word 38,900 of 77,800.", letters: "By letters, it is this one: letter 165,355. Each count has", end: "its own rule. Counted from the Tanzil text." };
  for (const k of [0.8, 1, 1.3]) {
    const lines = middle.placed(Object.entries(said).map(([id, text], i) => { const w = text.split(" "), sec = [3.7, 3.9, 4.6, 7, 2.6][i] * k; return { id, seconds: sec, words: w.map((x, j) => ({ text: x, start: (sec * j) / w.length, end: (sec * (j + 1)) / w.length })) }; }));
    const data = { numbers: { verses: 6236, words: 77800, letters: 330709, byVerse: ["26:186", "26:187"], byWord: "18:77", wordAt: 38900, byLetter: "18:73", letterAt: 165355 }, inVerse: { word: 9, letter: 19 }, pageText, marks: { verses: 375, words: 302, letters: 301 }, lines };
    let seen = 0;
    const run = dryRun(create, data, (t, points) => { seen += points.length > 100 ? 1 : 0; });
    assert.equal(seen, run.frames, "the text is looked for in every frame");
    assert.deepEqual(run.faults, [], `voice at ${k}`);
  }
});

test("a plate on a line of the page is a fault, one beside it is not", () => {
  const text = [[400, 900], [470, 900], [400, 975]];
  assert.equal(onQuran([300, 850, 500, 950], text), true);
  assert.equal(onQuran([300, 700, 500, 880], text), false);
});

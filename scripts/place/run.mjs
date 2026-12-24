// One film of the place look, end to end, after fetch and voice:
//   1. the numbers of the job are the ones the film was directed for, else it is not drawn;
//   2. the voice's lines are laid out with their word times, the picture follows them;
//   3. the sound is laid (sound.mjs), levelled to −14 LUFS and heard by the listener BEFORE anything is drawn: a voice
//      that is not understood must not cost 80 minutes of drawing; then drawn frame by frame (Remotion, src/place/);
//   4. the gate, on the finished file: nothing still for more than 2.5 s, Whisper hears the script, the picture judge gives
//      8.5 or more, no figure. A check that could not run counts as failed. A film that did not pass is HELD, with its
//      reasons; and every Siraj film waits for Ali's tap in any case (the service's approval mode).
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { makeCancelSignal, renderMedia, selectComposition } from "@remotion/renderer";
import * as middle from "../../src/place/films/middle.plan.js";
import { claudeJudge, contactSheet, grayFrames, stillness } from "../chiragh/qa.mjs";
import { gemini, jsonIn, textOf } from "../chiragh/vertex.mjs";
import { levelFilter, loudness, meets } from "../finish.mjs";
import { DataChanged, check, same } from "../lib.mjs";
import { manifestOf } from "../manifest.mjs";
import { checkSpoken, nextStep, panelList } from "./listener-client.mjs";
import { drawInParts, standAside } from "./parts.mjs";
import { mix } from "./sound.mjs";

/** Minutes of drawing alone. The server's hard limit for a job is 240, the time it stands aside for others included. */
export const DRAW_MAX_MIN = 150;
/** Minutes the whole drawing will take, told from the pictures drawn so far; null while it is too early to tell. */
export const drawMinutes = (seconds, progress) => (progress < 0.12 ? null : seconds / 60 / progress);
/**
 * Whether drawing stops now. What the first pictures tell is far too high: on 23 Dec 2026 a film that took 76 minutes was
 * told as 112 at 20 % and 110 at half (starting up counts, and the first scenes are the heavy ones), and on 24 Dec the next one was stopped
 * at 12 % for «150 minutes». So the clock itself decides at DRAW_MAX_MIN, and a forecast stops the drawing only from
 * 30 % on and when it is hopeless even after that error (half as much again as the limit).
 */
export const drawingStops = (seconds, progress) => seconds / 60 >= DRAW_MAX_MIN || (progress >= 0.3 && drawMinutes(seconds, progress) > 1.5 * DRAW_MAX_MIN);

export const PASS_SCORE = 8.5;
const STILL_MAX = 2.5;
const FPS = 30;
const readJson = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);

/** The films there are, with their clock; English only until a Persian one is directed. */
const PLANS = { "middle/three": { plan: middle, langs: ["en"], coverAt: 2.9 } };
const keyOf = (p) => `${p?.format}/${p?.episode}`;
export const isPlace = (p, env = process.env) => env.SIRAJ_PLACE !== "off" && p?.kind === "insight" && Boolean(PLANS[keyOf(p)]?.langs.includes(p.lang));

/** The voice's lines with the text of each word (the service gives its times in milliseconds): the caption shows what is said, when it is said. */
export function spokenLines(narration, voice) {
  return narration.map((n) => {
    const v = voice.lines.find((l) => l.id === n.id);
    check(v?.file, `the voice has the line ${n.id}`);
    const words = n.say.trim().split(/\s+/);
    check(v.words?.length === words.length, `line ${n.id}: a time for each of its ${words.length} words`);
    return { id: n.id, file: v.file, seconds: v.seconds, words: words.map((text, i) => ({ text, start: v.words[i][0] / 1000, end: v.words[i][1] / 1000 })) };
  });
}

const CRITERIA = ["hook: the first frame shows the book in motion and the question can be read at once", "object: one real object carries the whole idea; what happens to it shows what is being said", "movement: the camera and the object move calmly the whole time; nothing stands still like a slide", "legible: every plate and caption is large and clear on a phone, nothing is cut off, nothing covers something important", "light: warm, believable light and materials, like a calm studio film; nothing looks like a toy", "frame: the whole tall picture is used well, no large dead area", "ending: the three answers can be compared at a glance", "respect: calm and respectful; no person, face or figure"];
const LOOK_SCHEMA = { type: "object", additionalProperties: false, required: ["score", "person_depicted", "issues"], properties: { score: { type: "number" }, person_depicted: { type: "boolean" }, issues: { type: "array", items: { type: "string" } } } };
/**
 * Two looks by one judge, the lower one counts: a film that passes only once has not passed. The trial credit's Gemini
 * refuses for days at a time (403, 22 and 23 Dec 2026), so the next judge then gives both looks, on the same criteria
 * and the same pass mark. No judge, or half an answer, is no score, and a film without a score is held.
 */
export async function twoLooks(judges) {
  const why = [];
  for (const [by, ask] of judges) {
    if (!ask) continue;
    try {
      const looks = [await ask(), await ask()];
      const scores = looks.map((l) => (typeof l?.score === "number" && l.score >= 0 && l.score <= 10 ? l.score : NaN));
      if (scores.some(Number.isNaN) || looks.some((l) => typeof l.person_depicted !== "boolean")) throw new Error("half an answer");
      console.log(`place judge: ${by}, ${scores.join(" and ")}`);
      return { score: Math.min(...scores), looks: scores, by, person: looks.some((l) => l.person_depicted), issues: [...new Set(looks.flatMap((l) => l.issues ?? []))].slice(0, 6) };
    } catch (e) {
      why.push(`${by}: ${String(e.message).slice(0, 80)}`);
      console.log(`place judge: ${why.at(-1)}`);
    }
  }
  throw new Error(`no picture judge answered (${why.join("; ") || "none is set up"})`);
}
async function judge(sheet) {
  const style = path.resolve("refs", "place-style.jpg");
  const image = (f) => ({ inlineData: { mimeType: "image/jpeg", data: fs.readFileSync(f).toString("base64") } });
  const parts = [{ text: "Image 1: frames of a film whose look the owner approved (its framing may be improved on)." }, image(style), { text: "Image 2: a contact sheet of a NEW film, one frame a second, left to right, top to bottom." }, image(sheet), { text: `You are a strict short-video art director. Score the NEW film from 0 to 10 with one decimal: 10 is the best explainer Reels there are, 8.5 is good enough to publish, under 7 is weak. Do not round up.\n${CRITERIA.map((c, i) => `${i + 1}. ${c}`).join("\n")}\nReturn JSON only: {"score": number, "person_depicted": boolean, "issues": [short strings]}` }];
  return twoLooks([
    ["gemini-3.5-flash", async () => jsonIn(textOf(await gemini("gemini-3.5-flash", { contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", maxOutputTokens: 6000 } }, { what: "place-judge", tries: 5 })))],
    ["claude-opus-5-5", process.env.ANTHROPIC_API_KEY ? () => claudeJudge(parts, LOOK_SCHEMA) : null],
  ]);
}

/** Whether a film has Arabic in its sound: its plan says it recites (RECITES), or an English or German script holds Arabic letters. */
export const hasArabic = (plan, script, lang) => plan?.RECITES === true || (lang !== "fa" && /[\u0600-\u06ff]/.test(script));

/** `arabic` must be said, true or false; with a recitation, `narration` is the narrator's sound alone, and a person listens in any case. */
export async function placeGate({ file, seconds, script, lang, arabic, narration, sheet, hear = checkSpoken, look = judge }) {
  const hard = [];
  if (typeof arabic !== "boolean") throw new Error("placeGate: arabic is true or false, said every time");
  const still = stillness(grayFrames(file, 10, 270, 480), 10);
  if (still.longest > STILL_MAX) hard.push(`تصویر ${still.longest} ثانیه بی‌حرکت مانده (ثانیهٔ ${still.at})`);
  contactSheet(file, seconds, sheet);
  const heard = await hear({ project: "siraj", lang, script, media: file, arabic, narration, waitMinutes: 40 }).catch((e) => ({ verdict: "could_not_run", why: [String(e.message)] }));
  const places = heard.verdict === "pass" ? [] : panelList(heard).slice(0, 5).map((x) => x.line);
  if (heard.verdict !== "pass") hard.push(heard.verdict === "fail" ? `صدای گوینده با متن یکی نیست${places.length ? `: ${places.join("؛ ")}` : ""}` : arabic ? places.join("؛ ") : "شنیدن صدا اجرا نشد");
  let seen = { score: null, why: "" };
  try {
    seen = await look(sheet);
  } catch (error) {
    seen.why = String(error.message).slice(0, 120);
  }
  if (!Number.isFinite(seen.score)) hard.push("داوری تصویر اجرا نشد");
  else if (seen.score < PASS_SCORE) hard.push(`نمرهٔ تصویر ${seen.score} است`);
  if (seen.person) hard.push("داور در تصویر آدم یا پیکره دید");
  // the result belongs to exactly this file
  return { pass: hard.length === 0, hard, still, heard: { verdict: heard.verdict, score: heard.score ?? null, why: heard.why ?? [], next: nextStep(heard).do, places }, seen, sha256: crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex") };
}

/** How the sound is laid, from full to quiet: the same voice, with less under it when the listener does not understand it. */
export const MIXES = [{ humDb: -20, paperDb: -13 }, { humDb: -26, paperDb: -18 }, { humDb: -34, paperDb: -24 }];
/**
 * The finished sound is heard before a picture is drawn. `lay(mix)` writes it and returns the file. Passed: draw. Wrong
 * words in all three mixes: the film is not drawn (the voice line itself must be made again). A listener that did not
 * answer says nothing about the voice: draw, the gate asks again on the finished file and holds the film if it must.
 */
export async function soundFirst({ lay, script, lang, arabic, hear = checkSpoken }) {
  if (arabic) return { ...lay(MIXES[0]), tries: 0 };
  const said = [];
  for (const [i, m] of MIXES.entries()) {
    const laid = lay(m);
    const heard = await hear({ project: "siraj", lang, script, media: laid.file, arabic, waitMinutes: 40 }).catch((e) => ({ verdict: "could_not_run", why: [String(e.message)] }));
    console.log(`place sound ${i + 1}: ${heard.verdict}`);
    if (heard.verdict !== "fail") return { ...laid, tries: i + 1 };
    said.push(panelList(heard).slice(0, 2).map((x) => x.line).join("; "));
  }
  throw new Error(`the voice was not understood in ${MIXES.length} mixes, nothing was drawn: ${said.at(-1)}`);
}

export async function placeJob(job, { stills = false } = {}) {
  const props = readJson(path.join("props", `${job.id}.json`));
  const voice = readJson(path.join("public", "voice", job.id, "manifest.json"));
  check(props && voice?.lines?.length, `props and voice of ${job.id}`);
  const { plan, coverAt } = PLANS[keyOf(props)];
  for (const [k, v] of Object.entries(plan.DIRECTED)) if (!same(props.numbers[k], v)) throw new DataChanged(`the film was directed for another ${k}`);
  for (const p of plan.SHOWN) check(props.data.pageText?.[p]?.length, `the text of page ${p}`);
  const spoken = spokenLines(props.narration, voice);
  const lines = plan.placed(spoken);
  const seconds = Math.round(plan.secondsOf(lines) * FPS) / FPS;
  const inputProps = { film: keyOf(props), seconds, data: { numbers: props.numbers, inVerse: props.data.inVerse, pageText: props.data.pageText, marks: Object.fromEntries(props.data.marks.map((x) => [x.id, x.page])), lines } };

  const out = path.resolve("out");
  fs.mkdirSync(path.join(out, "frames"), { recursive: true });
  const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public"), outDir: path.resolve("bundle"), enableCaching: false });
  const common = { serveUrl, inputProps, timeoutInMilliseconds: 180000, chromiumOptions: { gl: process.env.RENDER_GL || "swangle" }, logLevel: "warn" };
  const composition = await selectComposition({ ...common, id: "place" });
  const total = composition.durationInFrames;
  const draw = async (output, frameRange, before = null) => {
    const n = frameRange[1] - frameRange[0] + 1;
    let last = before ? Math.floor((before.pictures / total) * 10) : 10, slow = null;
    if (before && !before.pictures) last = -1;
    const began = Date.now(), { cancelSignal, cancel } = makeCancelSignal();
    const onProgress = ({ progress: part }) => {
      if (!before) return;
      const progress = (before.pictures + part * n) / total, spent = before.seconds + (Date.now() - began) / 1000;
      const step = Math.floor(progress * 10), min = drawMinutes(spent, progress);
      if (step > last) console.log(`${job.id}: ${step * 10}%${min ? `, ${Math.round(min)} min in all` : ""}`);
      last = Math.max(last, step);
      // hours of drawing that nobody would receive: stop now, not at the limit
      if (min && drawingStops(spent, progress) && !slow) { slow = min; cancel(); }
    };
    try {
      return await renderMedia({ ...common, composition, codec: "h264", crf: 16, x264Preset: "veryfast", pixelFormat: "yuv420p", imageFormat: "jpeg", jpegQuality: 94, muted: true, concurrency: 1, outputLocation: output, cancelSignal, frameRange, onProgress });
    } catch (e) {
      throw slow ? new Error(`drawing would take ${Math.round(slow)} minutes, the limit is ${DRAW_MAX_MIN}`) : e;
    }
  };
  if (stills) {
    const marks = (process.env.AT ?? "0,2.9,5.9,7.6,12.2,16.8,20.2,23").split(",").map((s) => Math.min(composition.durationInFrames - 1, Math.round(Number(s) * FPS)));
    for (const f of marks) {
      const one = path.join(out, "frames", `${job.id}-${String(f).padStart(4, "0")}`);
      await draw(`${one}.mp4`, [f, f]);
      execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `${one}.mp4`, "-frames:v", "1", "-q:v", "3", `${one}.jpg`]);
      fs.rmSync(`${one}.mp4`);
    }
    return null;
  }
  // the film's clock back to the voice's: a leaf lands when the picture shows it
  const warp = plan.warp(lines);
  const at = (t) => { let a = 0, b = seconds; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (warp(c) < t) a = c; else b = c; } return a; };
  const wav = path.join(out, `${job.id}.wav`), tone = path.join(out, `${job.id}.m4a`), script = props.narration.map((n) => n.say).join(" ");
  let loud;
  const lay = (m) => {
    const laid = mix({ lines: spoken.map((l, i) => ({ file: path.join("public", l.file), at: lines[i].at })), leaves: plan.LEAVES.map((t) => ({ at: at(t) })), hum: path.resolve("public", "place", "hum.mp3"), seconds, out: wav, ...m });
    for (const tp of [-1.5, -2.5]) {
      execFileSync("ffmpeg", ["-y", "-v", "error", "-i", wav, "-af", levelFilter(wav, tp), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", tone]);
      loud = loudness(tone);
      if (meets(loud)) break;
    }
    check(meets(loud), `the sound's level (${loud.lufs} LUFS, ${loud.tp} dBTP)`);
    return { ...laid, file: tone };
  };
  const laid = await soundFirst({ lay, script, lang: props.lang, arabic: hasArabic(plan, script, props.lang) });

  const mute = path.join(out, `${job.id}.mute.mp4`);
  const drawn = await drawInParts({ draw, total, output: mute });
  console.log(`${job.id}: drawn in ${Math.round(drawn.minutes)} min, ${drawn.parts} parts`);
  await standAside();
  const file = path.join(out, `${job.id}.mp4`);
  // the very sound that was heard goes into the film, not a second encoding of it
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", mute, "-i", tone, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-maxrate", "5500k", "-bufsize", "11000k", "-pix_fmt", "yuv420p", "-profile:v", "high", "-c:a", "copy", "-shortest", "-movflags", "+faststart", file]);
  loud = loudness(file);
  check(meets(loud), `the sound's level (${loud.lufs} LUFS, ${loud.tp} dBTP)`);
  for (const f of [mute, wav, tone]) fs.rmSync(f, { force: true });
  execFileSync("ffmpeg", ["-y", "-v", "error", "-ss", String(Math.min(coverAt, lines[0].w.at(-1)[1])), "-i", file, "-frames:v", "1", "-q:v", "2", path.join(out, `${job.id}-cover.jpg`)]);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(out, `${job.id}-cover.jpg`), "-vf", "crop=1080:1350:0:236", "-q:v", "2", path.join(out, `${job.id}-grid.jpg`)]);

  const gate = await placeGate({ file, seconds, script, lang: props.lang, arabic: hasArabic(plan, script, props.lang), narration: laid.narrator, sheet: path.join(out, `${job.id}-sheet1fps.jpg`) });
  fs.writeFileSync(path.join(out, `${job.id}.qa.json`), `${JSON.stringify(gate, null, 1)}\n`);
  const manifest = {
    ...manifestOf(props, voice, null, seconds),
    // the level was measured above (placeJob stops otherwise); every plate of every frame was checked while it was
    // drawn (src/place/kit.js: a plate outside the safe part, or on another plate, stops the render)
    checks: { audio: true, safeFrame: true },
    qa: { style: "place", pass: gate.pass, hold: !gate.pass, score: gate.seen.score ?? null, tries: 1, reasons: gate.hard.slice(0, 6), fingerprint: { style: "place", film: keyOf(props) }, template: keyOf(props), shots: 9, longestStillS: gate.still.longest, judge: { by: gate.seen.by ?? null, looks: gate.seen.looks ?? [], issues: (gate.seen.issues ?? []).map((x) => String(x).slice(0, 160)) }, spoken: gate.heard, sha256: gate.sha256 },
  };
  fs.writeFileSync(path.join(out, `${job.id}.manifest.json`), `${JSON.stringify(manifest, null, 1)}\n`);
  console.log(`${job.id}: place film ${gate.pass ? "passed" : `HELD: ${gate.hard.join("; ")}`}, score ${gate.seen.score ?? "none"}, ${seconds.toFixed(2)} s, ${laid.leaves} leaves heard, ${loud.lufs} LUFS`);
  return manifest;
}

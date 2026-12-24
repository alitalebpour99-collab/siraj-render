// The film is drawn in parts of about ten minutes and joined, so that it can give way between two parts (24 Dec 2026: a
// video of Soheil stood still for 39 minutes behind a held film of ours that had two more hours to go). The render
// worker writes $WORK/give-way while another render waits or runs; we answer with $WORK/gave-way, draw nothing and hold
// no browser until give-way is gone. Without a worker nobody asks, and the parts simply follow each other.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export const PART_MIN = 10;
const FIRST = 60, LEAST = 30, MOST = 240;
/** The next part, [from, to] both drawn: as many pictures as ten minutes hold at the speed so far; no crumb is left for the end. */
export function nextPart(from, total, secondsEach = null) {
  const n = secondsEach ? Math.min(MOST, Math.max(LEAST, Math.floor((PART_MIN * 60) / secondsEach))) : FIRST;
  return [from, total - from - n < LEAST ? total - 1 : from + n - 1];
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Stands aside while the worker asks for it; returns the milliseconds it stood. */
export async function standAside(work = process.env.WORK, { every = 3000, now = Date.now } = {}) {
  const ask = work && path.join(work, "give-way"), t = now();
  if (!ask || !fs.existsSync(ask)) return 0;
  console.log("standing aside: another render goes first");
  fs.writeFileSync(path.join(work, "gave-way"), "");
  while (fs.existsSync(ask)) await wait(every);
  console.log(`drawing goes on after ${Math.round((now() - t) / 60000)} min`);
  return now() - t;
}
const frames = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f], { encoding: "utf8" }).trim().replace(/\D/g, ""));
/**
 * Draws pictures 0..total-1 into `output`. `draw(file, [from, to], before)` draws one part; `before` tells it what is done:
 * {pictures, seconds}, the seconds of drawing alone, without the time stood aside.
 */
export async function drawInParts({ draw, total, output, aside = standAside, now = Date.now }) {
  const parts = [];
  let done = 0, seconds = 0;
  while (done < total) {
    await aside();
    const range = nextPart(done, total, done ? seconds / done : null), file = `${output}.part${parts.length}.mp4`, t = now();
    await draw(file, range, { pictures: done, seconds });
    seconds += (now() - t) / 1000;
    const n = frames(file);
    if (n !== range[1] - range[0] + 1) throw new Error(`part ${parts.length} has ${n} pictures, not ${range[1] - range[0] + 1}`);
    parts.push(file);
    done = range[1] + 1;
  }
  const list = `${output}.txt`;
  fs.writeFileSync(list, parts.map((f) => `file '${path.resolve(f)}'\n`).join(""));
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", output]);
  for (const f of [...parts, list]) fs.rmSync(f, { force: true });
  if (frames(output) !== total) throw new Error(`the joined film has ${frames(output)} pictures, not ${total}`);
  return { parts: parts.length, minutes: seconds / 60 };
}

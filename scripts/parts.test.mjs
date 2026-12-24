import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { drawInParts, nextPart, standAside } from "./place/parts.mjs";

test("the parts cover every picture once, and none is longer than a quarter of an hour at the speed measured", () => {
  for (const each of [5.6, 8, 12]) for (const total of [823, 61, 20]) {
    let from = 0, n = 0;
    while (from < total) { const [a, b] = nextPart(from, total, from ? each : null); assert.equal(a, from); assert.ok(b >= a && b < total); assert.ok(((b - a + 1) * each) / 60 <= 18.1); if (from) assert.ok(((b - a + 1) * each) / 60 <= 16); from = b + 1; n++; }
    assert.ok(n < 25);
  }
});
test("a film drawn in parts is the same film: every picture there, in order, once", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "parts-")), out = path.join(dir, "film.mp4");
  // picture n is a grey of its own, drawn as Remotion's encoder is asked to (x264, yuv420p)
  const draw = async (file, [a, b]) => execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `color=black:s=64x64:r=30,geq=lum='16+mod(N+${a},200)':cb=128:cr=128`, "-frames:v", String(b - a + 1), "-c:v", "libx264", "-preset", "veryfast", "-crf", "1", "-pix_fmt", "yuv420p", file]);
  const r = await drawInParts({ draw, total: 150, output: out, aside: async () => 0 });
  assert.ok(r.parts >= 2);
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", out, "-vf", "scale=1:1", "-f", "rawvideo", "-pix_fmt", "gray", "-"]);
  assert.equal(raw.length, 150);
  for (let i = 1; i < 150; i++) assert.ok(raw[i] >= raw[i - 1] && raw[i] - raw[i - 1] <= 3, `picture ${i}`);
  assert.deepEqual(fs.readdirSync(dir), ["film.mp4"], "no part is left behind");
  fs.rmSync(dir, { recursive: true });
});
test("a part that came out short stops the film", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "parts-"));
  const draw = async (file) => execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=black:s=64x64:r=30", "-frames:v", "5", file]);
  await assert.rejects(drawInParts({ draw, total: 100, output: path.join(dir, "f.mp4"), aside: async () => 0 }), /has 5 pictures, not 60/);
  fs.rmSync(dir, { recursive: true });
});
test("asked to give way it says so and waits; nobody asking, it goes straight on", async () => {
  const w = fs.mkdtempSync(path.join(os.tmpdir(), "aside-")), ask = path.join(w, "give-way");
  assert.equal(await standAside(w), 0);
  assert.equal(await standAside(undefined), 0);
  fs.writeFileSync(ask, "");
  const go = standAside(w, { every: 10 });
  await new Promise((r) => setTimeout(r, 40));
  assert.ok(fs.existsSync(path.join(w, "gave-way")));
  fs.rmSync(ask);
  assert.ok((await go) >= 30);
  fs.rmSync(w, { recursive: true });
});

// The sound of a place film: the narrator, a soft page where each leaf lands, and very low wordless humming under the
// voice (siraj-a, our own; allowed by Ali on 18 Dec 2026). No music, no recitation. Written as one WAV; the paper is
// computed here from noise, always the same for the same film.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const RATE = 48000;
const read = (file, extra = []) => {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", file, ...extra, "-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"], { maxBuffer: 1 << 28 });
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const rms = (x) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / Math.max(1, x.length));

/** One leaf: a dry sweep of paper through the air, then its soft fall. */
export function leaf(seed) {
  let s = seed * 7919 + 1;
  const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647) * 2 - 1;
  const n = Math.round(RATE * 0.42);
  const out = new Float32Array(n);
  let lo = 0, hi = 0, thud = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const w = rnd();
    // two one-pole filters make a band that opens as the leaf comes over (900 Hz to 4 kHz)
    const open = 0.1 + 0.32 * Math.min(1, t / 0.26);
    lo += open * (w - lo);
    hi += 0.09 * (lo - hi);
    const sweep = Math.sin(Math.PI * Math.min(1, t / 0.3)) ** 2 * (0.75 + 0.25 * Math.sin(t * 190 + seed));
    thud += 0.03 * (w - thud);
    const fall = t > 0.27 ? Math.exp(-(t - 0.27) / 0.035) : 0;
    out[i] = (lo - hi) * sweep * 0.8 + thud * fall * 1.6;
  }
  return out;
}

/** lines: [{ file, at }], leaves: [{ at, gain }] (seconds). Returns what it laid down, for the log. */
export function mix({ lines, leaves, hum, seconds, out, humDb = -20, paperDb = -13 }) {
  const n = Math.round(seconds * RATE);
  const voice = new Float32Array(n);
  let spoken = 0, energy = 0;
  for (const l of lines) {
    const x = read(l.file);
    const at = Math.round(l.at * RATE);
    for (let i = 0; i < x.length && at + i < n; i++) voice[at + i] += x[i];
    energy += x.reduce((a, v) => a + v * v, 0);
    spoken += x.length;
  }
  const level = Math.sqrt(energy / spoken);
  const bus = Float32Array.from(voice);
  const paperLevel = level * 10 ** (paperDb / 20);
  leaves.forEach((p, k) => {
    const x = leaf(k + 1);
    const g = (paperLevel / rms(x)) * (p.gain ?? 1) * (0.8 + 0.2 * Math.sin(k * 2.4));
    const at = Math.round((p.at - 0.27) * RATE);
    for (let i = 0; i < x.length; i++) if (at + i >= 0 && at + i < n) bus[at + i] += x[i] * g;
  });
  if (hum) {
    const x = read(hum);
    // well under the voice (20 dB by default), in and out over a second and a half
    const g = (level * 10 ** (humDb / 20)) / rms(x.subarray(0, Math.min(n, x.length)));
    for (let i = 0; i < n; i++) bus[i] += x[i % x.length] * g * Math.min(1, i / (1.5 * RATE), (n - i) / (1.5 * RATE));
  }
  const raw = Buffer.from(bus.buffer);
  fs.writeFileSync(`${out}.f32`, raw);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(RATE), "-ac", "1", "-i", `${out}.f32`, "-ac", "2", "-c:a", "pcm_f32le", out]);
  fs.rmSync(`${out}.f32`);
  return { lines: lines.length, leaves: leaves.length, hum: Boolean(hum) };
}

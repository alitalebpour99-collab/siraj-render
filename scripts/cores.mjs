// The server gives a render a part of its processor (docker's cpu limit), but the drawing program sees every core and
// starts a thread for each. Eight threads on two and a half cores mostly wait and spin: measured on the server on
// 23 Dec 2026, a picture took 13 s of clock with eight cores in sight and 10 s with three. So this process, and all it
// starts, is kept to as many cores as it may really use, the least busy ones.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

/** The cores to stay on, or null when there is nothing to do. `max` = cgroup's cpu.max, `idle` = the idle share of each core. */
export function coresFor(max, idle) {
  const [quota, period] = String(max ?? "").trim().split(/\s+/).map(Number);
  if (!(quota > 0) || !(period > 0)) return null;
  const n = Math.ceil(quota / period);
  if (n >= idle.length) return null;
  return idle.map((share, core) => ({ share, core })).sort((a, b) => b.share - a.share || b.core - a.core).slice(0, n).map((x) => x.core).sort((a, b) => a - b);
}

const times = () => fs.readFileSync("/proc/stat", "utf8").split("\n").filter((l) => /^cpu\d/.test(l)).map((l) => l.split(/\s+/).slice(1).map(Number));
/** Keeps this process to its share. Never stops a render: without the tools it says so and all stays as it was. */
export async function stayOnShare({ log = console.log } = {}) {
  try {
    if (process.platform !== "linux") return null;
    const max = fs.readFileSync("/sys/fs/cgroup/cpu.max", "utf8");
    const a = times();
    await new Promise((r) => setTimeout(r, 1500));
    const b = times();
    const cores = coresFor(max, b.map((v, i) => { const all = v.reduce((x, y) => x + y, 0) - a[i].reduce((x, y) => x + y, 0); return all > 0 ? (v[3] + v[4] - a[i][3] - a[i][4]) / all : 1; }));
    if (!cores) return null;
    const r = spawnSync("taskset", ["-a", "-p", "-c", cores.join(","), String(process.pid)], { stdio: "ignore" });
    log(r.status === 0 ? `cores: stays on ${cores.join(",")} (limit ${max.trim()})` : "cores: taskset did not run, all cores in sight");
    return r.status === 0 ? cores : null;
  } catch (e) {
    log(`cores: not set (${String(e.message).slice(0, 80)})`);
    return null;
  }
}

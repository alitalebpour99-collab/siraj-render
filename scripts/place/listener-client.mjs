// Copy this file into a bot. Node 20+, no dependencies. Needs LISTENER_URL and LISTENER_SECRET, and ffmpeg.
//   const r = await checkSpoken({ project: 'iforia', lang: 'en', script, media: '/path/final.mp4', tries: job.listenTries ?? 0 });
//   save r with the job (r.verdict, r.why, r.score, r.diffs, r.tries, r.checkedAt, r.fileHash, r.scriptHash), then right before posting:  if (!mayPost(r, { script, media })) hold
// It never throws. Every answer that is not «pass» means HOLD.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const MAX_TRIES = 3;
export const RETRY_AFTER_MS = [10, 30, 90].map((m) => m * 60e3);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 32);
/** Full sha256 of the very file that will be posted. */
export function fileHash(file) {
  const h = crypto.createHash('sha256'), fd = fs.openSync(file, 'r'), b = Buffer.alloc(1 << 20);
  try { for (let n; (n = fs.readSync(fd, b, 0, b.length, null)) > 0; ) h.update(b.subarray(0, n)); } finally { fs.closeSync(fd); }
  return h.digest('hex');
}
const soundOf = (media, out) => new Promise((ok, no) => {
  const p = spawn('ffmpeg', ['-v', 'error', '-nostdin', '-y', '-threads', '1', '-i', media, '-map', '0:a:0', '-ac', '1', '-ar', '16000', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', out], { stdio: 'ignore' });
  const t = setTimeout(() => p.kill('SIGKILL'), 120_000);
  p.on('error', no); p.on('close', (c) => { clearTimeout(t); c === 0 ? ok() : no(new Error('no sound could be read')); });
});

export async function checkSpoken({ project, lang, script, media, aliases, tries = 0, waitMinutes = 70, url = process.env.LISTENER_URL, secret = process.env.LISTENER_SECRET, fetcher = fetch, sound = soundOf, pause = sleep }) {
  const base = { project, lang, scriptHash: sha(String(script ?? '')), pronunciation: 'not_checked' };
  const end = (r, n = tries + 1) => ({ ...base, ...r, tries: n, checkedAt: new Date().toISOString(), final: r.verdict !== 'could_not_run' || n >= MAX_TRIES, retryAfterMs: r.verdict === 'could_not_run' && n < MAX_TRIES ? RETRY_AFTER_MS[n - 1] : null });
  const cannot = (why) => end({ verdict: 'could_not_run', why: [why] });
  if (tries >= MAX_TRIES) return end({ verdict: 'could_not_run', why: ['no tries left'] }, tries);
  if (!url || !secret) return cannot('listener is not set up');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'say-'));
  try {
    base.fileHash = fileHash(media);
    const f = path.join(dir, 'a.mp3'); await sound(media, f);
    if (fileHash(media) !== base.fileHash) return cannot('the file changed during the check');
    const audio = fs.readFileSync(f); base.audioHash = sha(audio);
    const headers = { authorization: `Bearer ${secret}`, 'content-type': 'application/json' };
    const call = async (p, o = {}) => { const r = await fetcher(url.replace(/\/$/, '') + p, { ...o, headers, redirect: 'error', signal: AbortSignal.timeout(60_000) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
    const a = await call('/v1/jobs', { method: 'POST', body: JSON.stringify({ project, lang, script, aliases, audio_b64: audio.toString('base64') }) });
    if (a.status !== 202) return cannot(`listener said ${a.status}${a.body.error ? ' ' + a.body.error : ''}`);
    let j = a.body, misses = 0; const until = Date.now() + waitMinutes * 60e3;
    while (j.state !== 'done') {
      if (Date.now() > until) return cannot(`no answer in time${j.waiting_for ? ': ' + j.waiting_for : ''}`);
      await pause(10_000);
      const g = await call('/v1/jobs/' + a.body.id).catch(() => ({ status: 0 }));
      if (g.status === 200) { j = g.body; misses = 0; } else if (g.status === 404 || ++misses > 6) return cannot('listener restarted or cannot be reached');
    }
    const r = j.result;
    return ['pass', 'fail', 'could_not_run'].includes(r?.verdict) ? end(r) : cannot('answer not understood');
  } catch (e) { return cannot(e?.name === 'TimeoutError' ? 'listener timed out' : e?.message === 'no sound could be read' ? e.message : 'listener cannot be reached'); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
/** The only question before posting. The pass counts for this exact file and this exact script; anything missing or unreadable = false. */
export function mayPost(r, { script, media } = {}) {
  try { return r?.verdict === 'pass' && Boolean(r.fileHash) && r.scriptHash === sha(String(script)) && r.fileHash === fileHash(media); } catch { return false; }
}

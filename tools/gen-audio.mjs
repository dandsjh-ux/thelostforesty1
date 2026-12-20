// Makes every narration line and word with OpenRouter's free HeyGen Turbo voice. Skips clips that already exist.
// Usage: set OPENROUTER_API_KEY, then   node tools/gen-audio.mjs [ids]     (ids remake just those clips)
// The single sounds (audio/ph_*.mp3) come from Anomaly Store. Record your own over them if you like: same file names.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LINES, WORDS } from '../js/data.js';

const OUT = process.env.OUT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'audio');
const key = process.env.OPENROUTER_API_KEY;
if (!key) throw new Error('OPENROUTER_API_KEY not set');
const only = process.argv[2] && process.argv.slice(2);
// A voice says very short words badly on their own, so each word is spoken in a phrase and cut out after the pause.
// For a stubborn word, set PHRASE (X is the word), such as  PHRASE="Can you read this? X."
const PHRASE = w => (process.env.PHRASE || 'This is the word... X.').replace('X', w);
function lastWord(pcm) {
  const s = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1), W = 441, e = [];
  for (let i = 0; i + W <= s.length; i += W) { let q = 0; for (let j = i; j < i + W; j++) q += s[j] * s[j]; e.push(Math.sqrt(q / W)); }
  const loud = Math.max(...e) * 0.035; let best = [0, 0], run = null, first = e.findIndex(v => v > loud), last = e.length - 1; while (last > 0 && e[last] < loud) last--;
  for (let i = first; i <= last; i++) { if (e[i] < loud) run ??= i; else if (run !== null) { if (i - run > best[1] - best[0]) best = [run, i]; run = null; } }
  const gap = best[1] - best[0]; if (gap < 14) throw new Error('no clear pause (' + gap * 10 + ' ms)');
  return Buffer.from(pcm.subarray(Math.max(0, best[1] - 4) * W * 2));
}
const jobs = [
  ...Object.entries(LINES).map(([id, text]) => ({ id, text, f: 'atempo=0.92' })),
  ...Object.keys(WORDS).map(w => ({ id: 'w_' + w, text: PHRASE(w), f: 'atempo=0.88', word: true })),
].filter(j => only ? only.includes(j.id) : !fs.existsSync(path.join(OUT, j.id + '.mp3')));
console.log(jobs.length, 'clips to make');

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function tts(text) {
  for (let a = 0; a < 8; a++) {
    try {
      const r = await fetch('https://openrouter.ai/api/v1/audio/speech', {
        method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'heygen/heygen-voice-1-turbo:free', input: text, voice: 'nadine', response_format: 'pcm' }),
      });
      if (r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 4000) return b; }
      else {
        const msg = (await r.text()).slice(0, 300);
        console.log('retry', JSON.stringify(text), r.status, msg);
        if (r.status === 400) text = text.endsWith('!') ? text.replace(/!$/, '?') : text.replace(/[.?]*$/, '!');
      }
    } catch (e) { console.log('error', e.message); }
    await sleep(6000 * (a + 1));
  }
  throw new Error('gave up on ' + text);
}
const TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse';
const failed = [];
await Promise.all([0, 1, 2].map(async () => {
  while (jobs.length) {
    const j = jobs.shift();
    try {
      const tmp = path.join(OUT, j.id + '.pcm');
      let pcm = await tts(j.text); if (j.word) pcm = lastWord(pcm); fs.writeFileSync(tmp, pcm);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '44100', '-ac', '1', '-i', tmp,
        '-filter:a', `${j.f},${TRIM},loudnorm=I=-17:TP=-1.5,apad=pad_dur=0.1`, '-ar', '24000', '-ac', '1', '-b:a', '48k', path.join(OUT, j.id + '.mp3')]);
      fs.unlinkSync(tmp);
      console.log('ok', j.id);
    } catch (e) { failed.push(j.id); console.log('FAILED', j.id, e.message); }
  }
}));
console.log('done. failed:', failed.join(' ') || 'none');

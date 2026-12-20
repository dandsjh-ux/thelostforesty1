// Testing only: plays the game by itself through the same taps a child would make.
// In the browser console:  const b = await import('/tools/autoplay.js'); await b.play(3)   (chapter 3)
import * as THREE from 'three';
import { CHAPTERS } from '../js/story.js';
import { along, lengthOf, nearest } from '../js/util.js';
const G = window.__G;
export const log = [];
export function bot(opts = {}) {
  const st = { tap: 0, wrong: opts.wrong || 0, touch: opts.touch || 0 };
  const tapAt = (x, y) => { G.input.taps.push({ x, y }); G.input.x = x; G.input.y = y; };
  const tapPos = p => { const s = G.toScreen(p.clone()); if (!s.ok || s.x < 0 || s.y < 0 || s.x > innerWidth || s.y > innerHeight) { log.push('OFFSCREEN target ' + JSON.stringify([Math.round(s.x), Math.round(s.y), s.ok]) + ' ch' + G.chapter); } tapAt(s.x, s.y); };
  return dt => {
    st.tap -= dt; const h = G.ui.hintNow, I = G.input; I.down = false; I.any = 0; G.grab = false;
    if (G.goal && G.free) { const R = G.route, n = nearest(R, G.kid.pos.x, G.kid.pos.z), p = along(R, Math.min(lengthOf(R), n.s + 2.5)); const s = G.toScreen(new THREE.Vector3(p.x, 0, p.z)); if (s.ok) { I.down = true; I.x = s.x; I.y = s.y; } }
    if (G.asking && !G.asking.busy() && st.tap < 0) { st.tap = 0.8; const a = G.asking; let s = a.signs.find(q => q.word === a.target); if (st.wrong > 0) { st.wrong--; s = a.signs.find(q => q.word !== a.target); } tapPos(s.center()); const hit = G.hit(G.input.x, G.input.y); log.push('tap ' + s.word + (hit ? '' : ' MISS')); return; }
    if (h === 'rub' || h === 'round') I.dragDist += 900 * dt;
    if (h === 'press' || (G.ui.meterOn === '🤫')) { I.down = true; I.any = 1; }
    const eye = document.getElementById('eye').className; if (eye === 'shut' || eye === 'warn' || (eye === 'open' && st.caught === undefined && opts.caught)) { I.down = eye !== 'warn'; }
    if (h === 'off' && st.touch > 0) { st.touch -= dt; I.any = 1; }
    for (const e of G.extraEyes) if (e.to > 0 && G.world.torch.intensity > 0) { const s = G.toScreen(e.g.position.clone()); I.down = true; I.x = s.x; I.y = s.y; }
    if (st.tap < 0 && G.onTap) { st.tap = 0.3; tapAt(innerWidth / 2, innerHeight / 2); return; }
    if (st.tap < 0 && !G.asking && !G.goal && G.targets.size) { st.tap = 0.5; const card = [...document.querySelectorAll('#card button')].map(b => b.textContent).join(''); const T = [...G.targets]; let t = T[0]; if (card && !document.getElementById('card').classList.contains('hidden')) { const names = opts.items || ['nuts', 'log', 'plum', 'rock', 'shell']; const left = names.filter(n => !(opts.done ||= new Set()).has(n)); t = T[left.indexOf(card)] || T[0]; } tapPos(t.pos()); }
  };
}
let fin, err, b, opt, t0;
export function begin(n, o = {}) { // start chapter n
  G.manual = true; G.sound.init(); G.sound.setMuted(true); for (const [id, h] of [['title', 1], ['hud', 0], ['end', 1]]) document.getElementById(id).classList.toggle('hidden', !!h);
  fin = err = null; opt = o; G.chapter = n - 1; b = bot(o); t0 = G.time; CHAPTERS[n - 1].run(G).then(() => { fin = 'done'; }, e => { err = e; });
}
export async function go(until, max = 500, dt = 1 / 30) { // play on until until(G) is true or the chapter ends
  for (let t = 0; t < max && !fin && !err; t += dt) {
    const w = G.words.size; b(dt); G.update(dt); for (let i = 0; i < 4; i++) await 0;
    if (Math.round(t / dt) % 6 === 0) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
    if (G.words.size !== w) opt.done?.add([...G.words.keys()].pop()); if (until && until(G, t)) break;
  }
  G.render(); if (err) return 'ERROR ' + err.stack;
  return `${fin || 'paused'} at ${(G.time - t0).toFixed(0)}s  words:${[...G.words].map(([w, f]) => w + (f ? '' : '*')).join(',')}  log:${log.splice(0).join(' | ')}`;
}
export const play = (n, o) => { begin(n, o); return go(); };

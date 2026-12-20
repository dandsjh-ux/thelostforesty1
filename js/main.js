// Screens and buttons: title, picking a child, chapter buttons, pause, the word card, and the words at the end.
import { Game } from './game.js';
import { Sound } from './audio.js';
import { CHAPTERS } from './story.js';
import { Kid } from './actors.js';
import { LINES, PHONEMES, WORDS, parts } from './data.js';
import { V } from './util.js';

const $ = id => document.getElementById(id), show = (id, on) => $(id).classList.toggle('hidden', !on);
const Q = new URLSearchParams(location.search), KEY = 'lostforest1';
let store = {}; try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };

const ui = {
  fadeV: 1, captions: !!store.captions, hintNow: null,
  fade(v, color = '#05060c') { this.fadeV = v; const f = $('fade'); f.style.opacity = v; f.style.background = color; },
  caption(id) { const t = this.captions && LINES[id]; $('caption').textContent = t || ''; show('caption', !!t); },
  stars(n) { $('stars').lastElementChild.textContent = n; $('stars').classList.remove('pop'); void $('stars').offsetWidth; $('stars').classList.add('pop'); },
  badge(name, on) { $('b-' + name).classList.toggle('on', on); },
  pulse(on) { $('badges').classList.toggle('pulse', on); },
  meter(v, icon) { this.meterOn = v === null ? null : icon; show('meter', v !== null); if (v !== null) { $('fill').style.width = v * 100 + '%'; $('micon').textContent = icon; } },
  eye(state) { show('eye', !!state); if (state) $('eye').className = state; },
  hint(kind) { if (kind === this.hintNow) return; this.hintNow = kind; $('hint').className = kind ? 'h-' + kind : 'hidden'; $('hint').firstElementChild.textContent = kind === 'off' ? '✋' : '👆'; },
  // a big word card; each letter group is a button that says its sound
  card(word, onSound) {
    const c = $('card'); c.innerHTML = ''; show('card', !!word); if (!word) return null; c.className = 'in';
    const els = parts(word).map(p => { const b = document.createElement('button'); b.textContent = p.g; b.className = p.g.length > 1 ? 'two' : ''; b.onclick = () => { onSound(p.ph); b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 350); }; c.append(b); return b; });
    return { light(i) { els.forEach((e, j) => e.classList.toggle('lit', i === j)); }, right() { c.classList.add('right'); } };
  },
};

const sound = new Sound(), G = new Game($('c'), ui, sound);
window.__G = G;
G.save = () => { store.words = [...G.words]; save(); };

const wanted = i => Promise.resolve(sound.preload(i));
let running = false;
async function play(from) {
  if (running) return; running = true; show('title', false); show('hud', true); ui.fade(1);
  for (let i = from; i < CHAPTERS.length; i++) {
    store.at = i; store.max = Math.max(store.max || 0, i); save(); G.chapter = i; await CHAPTERS[i].run(G); if (i < CHAPTERS.length - 1) await G.fade(1, 0.7);
  }
  store.max = CHAPTERS.length; store.at = 0; save(); ending();
}
function ending() {
  show('hud', false); show('end', true); const box = $('words'); box.innerHTML = '';
  for (const [w, first] of G.words) if (WORDS[w]) { const b = document.createElement('button'); b.textContent = w; b.className = first ? '' : 'again'; b.onclick = () => sound.play('w_' + w); box.append(b); }
  $('count').textContent = '⭐ ' + G.words.size; sound.fx('big'); G.say('h9');
}
// two children stand in front of you: tap one
async function pickKid() {
  show('title', false); ui.fade(1); const a = new Kid('a'), b = new Kid('b'); G.kid.g.visible = G.pup.g.visible = false; a.place(-0.95, 3.5, -0.95, 9); b.place(0.95, 3.5, 0.95, 9); G.scene.add(a.g, b.g); G.others = [a, b]; a.setPose('wave');
  G.shot(V(0, 1.45, 7.6), V(0, 0.72, 3.5), { cut: true }); await G.fade(0, 0.6); G.say('pick'); let look = null; ui.hint('tap'); const offs = [[a, 'a'], [b, 'b']].map(([k, n]) => G.target(() => V(k.pos.x, 0.8, k.pos.z), 0.95, () => { look ||= n; k.setPose('cheer'); }));
  let t = 0; const stop = G.loop(dt => { if ((t += dt) > 10) { t = 0; G.say('pick'); } }); await G.until(() => look); stop(); offs.forEach(f => f()); ui.hint(null); sound.fx('good'); await G.wait(1); await G.fade(1, 0.5); G.scene.remove(a.g, b.g); G.others = null; G.setKid(look); store.look = look; save();
}
function title() {
  G.kid.cap.visible = true; G.kid.place(0.9, -1, 0.2, 8); G.pup.pos.set(-0.3, 0, -0.6); G.pup.follow = null; G.pup.yaw = 0.1; G.world.setMood('late', 0); G.shot(V(-3.4, 2.1, 7.4), V(0.4, 1.5, -3), { cut: true }); G.kid.setPose('wave');
  G.loop(() => { G.shotPos.x = -3.4 + Math.sin(G.time * 0.16) * 1.6; }); ui.fade(0); show('load', false); show('title', true);
  const row = $('chapters'); row.innerHTML = ''; const max = Math.min(store.max || 0, CHAPTERS.length - 1);
  if (store.max > 0) CHAPTERS.forEach((c, i) => { const b = document.createElement('button'); b.textContent = c.icon; b.setAttribute('aria-label', 'Chapter ' + (i + 1)); b.disabled = i > max; if (i === store.at) b.className = 'here'; b.onclick = () => begin(i); row.append(b); });
}
async function begin(i) {
  if (running) return; sound.init(); sound.fx('good'); G.loops.clear(); if (store.look) G.setKid(store.look); G.words = new Map(i > 0 ? store.words || [] : []); G.ui.stars(G.words.size);
  if (i === 0) { await pickKid(); } play(i);
}

$('play').onclick = () => begin(0);
$('again').onclick = () => location.reload();
$('speak').onclick = () => { sound.fx('tap'); G.repeat?.(); };
$('pause').onclick = () => { G.paused = true; show('menu', true); sound.ctx?.suspend(); };
$('go').onclick = () => { G.paused = false; show('menu', false); sound.ctx?.resume(); };
$('home').onclick = () => location.reload();
const toggles = () => { $('snd').textContent = sound.muted ? '🔇' : '🔊'; $('cap').classList.toggle('on', ui.captions); };
$('snd').onclick = () => { sound.setMuted(!sound.muted); toggles(); }; $('cap').onclick = () => { ui.captions = store.captions = !ui.captions; save(); toggles(); }; toggles();
document.addEventListener('visibilitychange', () => { if (!sound.ctx || G.paused) return; if (document.hidden) sound.ctx.suspend(); else sound.ctx.resume(); });

// testing help: ?chapter=3 ?speed=4 ?mute ?fps, and __step(seconds) to run the game by hand
G.speed = +Q.get('speed') || 1; if (Q.has('mute')) { sound.setMuted(true); toggles(); }
window.__step = async (secs, dt = 1 / 30) => { G.manual = true; for (let t = 0; t < secs; t += dt) { G.update(dt); await 0; await 0; await 0; if (Math.round(t / dt) % 10 === 0) await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } G.render(); };

await Promise.all([document.fonts.load('700 100px Andika', 'abc'), document.fonts.load('400 30px Andika', 'abc')]).catch(() => {});
wanted([...Object.keys(LINES), ...Object.keys(WORDS).map(w => 'w_' + w), ...PHONEMES.map(p => 'ph_' + p)]);
G.start(); title();
if (Q.has('chapter')) { store.max = CHAPTERS.length; const n = +Q.get('chapter') - 1; if (Q.has('auto')) { sound.init(); G.loops.clear(); if (store.look) G.setKid(store.look); play(n); } else title(); }

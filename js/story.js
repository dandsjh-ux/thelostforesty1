// The story, chapters 1 to 4 (day). Chapters 5 to 8 are in night.js.
// Each chapter sets its own scene first, so any chapter can be started from the title.
import * as THREE from 'three';
import { CAMP, LINES2D, POND } from './world.js';
import { Eyes, makeCap } from './actors.js';
import { Kit, V, ball, clamp, cone, cyl, glow, ico, lerp, rand } from './util.js';
import { eyes, dark, run, home } from './night.js';

export const campZone = { x: CAMP.x, z: CAMP.z, r: 10.5 };

// props and people as they should be at the start of chapter i
export function setup(G, i, mood) {
  const p = G.world.props, k = G.kid;
  G.hush(); G.loops.clear(); G.targets.clear(); G.extraEyes.clear(); G.waits = []; G.spook = 0; G.scare = undefined; G.sound.beat = 0; G.repeat = null; G.route = null; G.beacon.visible = false; G.onTap = null; G.shake = 0;
  G.ui.card(null); G.ui.meter(null); G.ui.eye(null); G.ui.hint(null);
  k.setPose(''); k.lamp.visible = false; k.g.visible = true; k.pos.y = 0; k.cap.visible = i === 0; k.pack.visible = i > 0; k.speed = 0; G.dest = null; G.free = false;
  G.pup.g.visible = true; G.pup.setPose(''); G.pup.pos.y = 0; G.pup.follow = k; G.pup.off.set(0.95, 0, -0.35);
  const h = G.hob; h.g.visible = false; h.setKind(false); h.setPose(''); h.shut(0); h.mouthOpen(0); h.speed = 0; h.pos.y = 0;
  p.mat.visible = p.cloth.visible = i > 1; p.mat.scale.z = p.cloth.scale.y = 1; G.world.pegs.forEach(q => { q.visible = i > 1; q.position.y = -0.05; }); p.door.visible = false;
  const lit = i > 3 && i < 7; p.logs.visible = i > 3; p.flames.visible = lit; G.world.fireLevel = lit ? 1 : 0; p.pot.visible = i > 3 && i < 7; p.thorns.position.y = 0; G.world.torch.intensity = 0;
  G.world.colliders = G.world.colliders.filter(c => !c.tent); if (i > 1) G.world.colliders.push({ x: p.tent.position.x, z: p.tent.position.z, r: 2.1, tent: 1 });
  ['tent', 'food', 'fire'].forEach((b, j) => G.ui.badge(b, i > j + 1));
  G.world.setMood(mood, 0);
}
export const put = (G, x, z, fx, fz) => { G.kid.place(x, z, fx, fz); G.pup.pos.set(x + 0.9, 0, z + 0.2); G.pup.yaw = G.pup.g.rotation.y = G.kid.yaw; G.heading = G.kid.yaw; };

// ---------------------------------------------------------------- 1. lost
async function lost(G) {
  setup(G, 0, 'day'); const k = G.kid, M = LINES2D.main; put(G, 0, 6, 0, 0);
  G.shot(V(-5, 7.5, 15), V(0, 1.4, 0), { cut: true }); await G.fade(0, 1.2); G.shot(V(2.1, 1.9, 1.6), V(0.2, 0.8, 6), { k: 0.9 }); k.face(1.5, 2);
  await G.say('a1'); await G.wait(0.2);
  // the wind takes the cap
  G.sound.fx('whoosh'); G.shot(V(3.4, 2.4, 10.5), V(-2.5, 1.9, 1), { k: 1.8 }); k.face(-5, -4); k.setPose('reach');
  const cap = makeCap(); G.scene.add(cap); const a = k.cap.getWorldPosition(V()), b = V(-8, 3.4, -10); k.cap.visible = false;
  const fly = G.tween(2.6, u => { cap.position.lerpVectors(a, b, u); cap.position.y += Math.sin(u * Math.PI) * 2.2 + Math.sin(u * 14) * 0.25; cap.rotation.set(u * 9, u * 12, 0); }).then(() => G.scene.remove(cap));
  await Promise.all([fly, G.say('a2')]); k.setPose('scared');
  // first look from the trees
  const e = new Eyes('#ffc72e', 0.24, 0.66, true); e.g.position.set(-5.6, 2.5, -8.4); G.scene.add(e.g); G.extraEyes.add(e); G.shot(V(1.5, 2.1, 4.2), V(-6.5, 2.6, -9), { k: 1.6 }); G.scare = 0.8; e.to = 1; G.sound.fx('rustle', { pan: -0.5 });
  await G.wait(1.1); await G.say('a3'); e.to = 0; await G.wait(0.5); G.extraEyes.delete(e); G.scene.remove(e.g); G.scare = undefined; k.setPose('');
  // learn to walk
  G.zone({ pts: M.slice(0, 19), r: 2.3 }); G.ui.hint('hold'); G.say('a4');
  await G.goTo(0, -9.5, { line: 'a4', route: M, r: 2, onWalk: () => { if (k.pos.z < 2) G.ui.hint(null); } }); G.ui.hint(null);
  G.frame({ x: 0.2, z: -15 }, 0, 7.1); await G.say('a5');
  await G.choose({ words: ['bag', 'bug', 'big'], at: G.row(0.2, -15, 0, 3, 2.5), style: 'crate', prompt: 'p_tap', stand: { x: -2.9, z: -11.6 }, onRight: async s => { await openBox(G, s); k.pack.visible = true; G.burst(V(k.pos.x, 1, k.pos.z)); } });
  await G.say('a6');
  // two paths
  G.zone({ pts: M.slice(10, 27), r: 2.6 }); await G.goTo(1.8, -26.2, { route: M, line: 'a4' });
  const ask = () => G.frame({ x: 1.6, z: -31.5 }, 0, 8.5); ask(); await G.say('a7');
  await G.choose({ words: ['camp', 'bog'], at: [{ x: 4.6, z: -31.5 }, { x: -1.7, z: -31.5 }], keep: true, prompt: 'p_way', stand: { x: 1.5, z: -28.2 }, camera: ask, onWrong: async () => { // splash, into the bog
    await G.walk(-3.4, -32.8, 4.5); G.sound.fx('splash'); G.burst(V(k.pos.x, 0.3, k.pos.z), '#8a6a3a', 18, 3); k.setPose('scared'); await G.wait(0.9); k.setPose(''); await G.walk(1.5, -28.2, 4.5); k.face(1.5, -32); } });
  G.zone({ pts: M.slice(20), r: 2.8 }, campZone); await G.goTo(9, -43.5, { route: M, line: 'a4' });
  G.shot(V(10, 8.5, -33), V(10, 0.5, -49), { k: 1.1 }); await G.say('a8'); G.ui.pulse(true); await G.say('a9'); G.ui.pulse(false);
}
async function openBox(G, s) { G.sound.fx('open'); await G.tween(0.45, u => { s.lid.rotation.x = -u * 1.7; }); G.burst(s.center().add(V(0, 0.5, 0)), '#ffe27a', 14, 3); }

// ---------------------------------------------------------------- 2. tent
async function tent(G) {
  setup(G, 1, 'late'); const k = G.kid, p = G.world.props, T = p.tent.position; put(G, 10, -43.5, 10, -50); G.camFollow(true); G.zone(campZone); await G.fade(0); await G.say('b1');
  for (const [x, z, words] of [[12.5, -57, ['tent', 'ten', 'map']], [18.6, -43.6, ['mat', 'map', 'mop']], [5, -41.4, ['pegs', 'pigs', 'pen']]]) {
    const ry = Math.atan2(CAMP.x - x, CAMP.z - z), fx = Math.sin(ry), fz = Math.cos(ry); await G.goTo(x + fx * 3.6, z + fz * 3.6, { line: 'b1' });
    await G.choose({ words, at: G.row(x, z, ry, 3, 2.4), ry, style: 'crate', prompt: 'p_box', stand: { x: x + fx * 3.2 - fz * 3, z: z + fz * 3.2 + fx * 3 }, onRight: s => openBox(G, s) });
  }
  await G.goTo(T.x + 4.2, T.z + 0.6, { r: 1.6, line: 'b1' }); G.shot(V(T.x + 7.4, 3.6, T.z + 4.6), V(T.x + 0.3, 0.7, T.z)); k.face(T.x, T.z); G.pup.follow = null; G.move(G.pup, T.x + 3.4, T.z + 3.2, 3).then(() => { G.pup.face(T.x, T.z); G.pup.setPose('sit'); });
  // n taps anywhere, each one runs step(count)
  const taps = (n, step) => new Promise(res => { let c = 0; G.onTap = () => { if (++c <= n) step(c); if (c === n) { G.onTap = null; res(); } }; });
  G.ui.hint('tap'); G.say('b2'); G.repeat = () => G.say('b2');
  await taps(1, () => { p.mat.visible = true; p.mat.scale.z = 0.05; G.sound.fx('cloth'); k.setPose('reach'); G.tween(0.5, u => { p.mat.scale.z = Math.max(0.05, u); }); }); await G.wait(0.8); k.setPose('');
  G.say('b3'); G.repeat = () => G.say('b3'); let h = 0.03; p.cloth.scale.y = h;
  await taps(3, c => { p.cloth.visible = true; G.sound.fx('cloth'); k.setPose('reach'); const h0 = h; h = c / 3; G.tween(0.5, u => { p.cloth.scale.y = lerp(h0, c / 3, u) * (1 + Math.sin(u * Math.PI) * 0.12); }); }); await G.wait(0.7); p.cloth.scale.y = 1; k.setPose(''); G.burst(V(T.x, 2.2, T.z)); G.ui.hint(null);
  G.world.colliders.push({ x: T.x, z: T.z, r: 2.1, tent: 1 }); G.say('b4'); G.repeat = () => G.say('b4');
  for (const [i, peg] of G.world.pegs.entries()) {
    if (i === 2) G.shot(V(T.x - 6.0, 4.2, T.z + 4.8), V(T.x - 0.6, 0.5, T.z));
    peg.visible = true; peg.position.y = 0.3; const w = peg.getWorldPosition(V()), cd = G.shotPos.clone().sub(w).setY(0).normalize(), side = V(-cd.z, 0, cd.x); if (side.dot(w.clone().sub(T)) < 0) side.negate(); // stand beside the peg, not in front of it
    G.beacon.position.set(w.x, -0.9, w.z); G.beacon.visible = true; await G.walk(w.x + side.x * 0.85, w.z + side.z * 0.85, 5.5); k.face(w.x, w.z);
    let c = 0; const off = G.target(w.clone().add(V(0, 0.3, 0)), 0.8, () => { if (c > 2) return; c++; k.setPose('hammer'); G.sound.fx('bang'); peg.position.y = 0.3 - c * 0.115; G.shake = 0.12; G.burst(peg.getWorldPosition(V()), '#ffe9a8', 5, 1.6); }); await G.until(() => c > 2); off(); await G.wait(0.3);
  }
  G.beacon.visible = false; G.repeat = null; k.setPose('cheer'); G.pup.setPose('cheer'); G.sound.fx('big'); G.ui.badge('tent', true); G.shot(V(T.x + 8, 3.2, T.z + 3.5), V(T.x, 0.9, T.z), { k: 1.6 }); await G.say('b5'); G.pup.setPose('');
}

// ---------------------------------------------------------------- 3. food
const drop = () => cone(0.14, 0.75, 8).rotateX(Math.PI);
export const ITEMS = {
  nuts: () => { const q = new Kit(); for (const [x, y, z] of [[0, 0.2, 0.2], [-0.32, 0.2, -0.1], [0.32, 0.2, -0.12], [0, 0.56, 0]]) q.add(ball(0.24, 12), '#a9682f', { pos: [x, y, z], scale: [0.9, 1.1, 0.9], top: '#d18f4a' }).add(new THREE.SphereGeometry(0.25, 12, 6, 0, 7, 0, 1.3), '#6a4522', { pos: [x, y + 0.07, z], scale: [1, 0.85, 1] }).add(cyl(0.025, 0.03, 0.12, 5), '#54381d', { pos: [x, y + 0.32, z] }); return q; },
  log: () => new Kit().add(cyl(0.3, 0.32, 1.7, 12), '#6d4a2b', { pos: [0, 0.32, 0], rot: [0, 0.3, Math.PI / 2], top: '#95693f' }).add(cyl(0.25, 0.25, 1.73, 12), '#e2bf8b', { pos: [0, 0.32, 0], rot: [0, 0.3, Math.PI / 2] }).add(cyl(0.06, 0.09, 0.35, 6), '#7c5633', { pos: [0.2, 0.68, 0], rot: [0.2, 0, -0.4] }),
  plum: () => new Kit().add(ball(0.42, 18), '#5b2a86', { pos: [0, 0.42, 0], top: '#9a56c4' }).add(cyl(0.03, 0.035, 0.28, 6), '#5d4327', { pos: [0.02, 0.92, 0], rot: [0, 0, -0.2] }).add(ball(0.16, 8), '#6fae3f', { pos: [0.2, 0.95, 0], scale: [1.2, 0.25, 0.7], rot: [0, 0, 0.3] }),
  rock: () => new Kit().add(ico(0.6, 1), '#80868c', { pos: [0, 0.36, 0], scale: [1.15, 0.8, 1], top: '#b9bfc4', flat: true, bump: 0.3 }),
  shell: () => { const q = new Kit(); for (let i = -3; i <= 3; i++) q.add(drop(), i % 2 ? '#ffb9a3' : '#ffe0cf', { pos: [Math.sin(i * 0.36) * 0.34, 0.42 + Math.cos(i * 0.36) * 0.1, 0], rot: [0.15, 0, -i * 0.36], scale: [1, 1, 0.8] }); return q.add(ball(0.16, 10), '#ffb9a3', { pos: [0, 0.12, 0], scale: [1.4, 0.7, 0.8] }); },
};
async function food(G) {
  setup(G, 2, 'late'); const k = G.kid, T = G.world.props.tent.position; put(G, T.x + 3.8, T.z + 1.5, 10, -50); G.zone(campZone);
  const spots = { nuts: [15.4, -55.5], log: [17.6, -43.4], plum: [3.8, -41.8], rock: [6, -56.4], shell: [19.2, -51.8] }, it = {};
  for (const w in ITEMS) {
    const m = ITEMS[w]().mesh(), [x, z] = spots[w]; m.position.set(x, 0.28, z); m.scale.setScalar(1.9);
    const st = new Kit().add(cyl(1.05, 1.15, 0.3, 14), '#7a5433', { pos: [0, 0.14, 0], top: '#a97c4c' }).mesh(); st.position.set(x, 0, z); G.scene.add(m, st); it[w] = { m, st };
  }
  // a high camera, so the whole camp and all the things are in view
  const wide = G.cam.aspect < 1 ? 1.45 : G.cam.aspect < 1.5 ? 1.12 : 1; G.shot(V(11, 12.5 * wide, -49 + 17.5 * wide), V(11, 0, -49.2), { cut: true }); await G.fade(0); await G.say('c1');
  let line = 'c2';
  for (const w of ['nuts', 'log', 'plum']) { await findIt(G, w, it, line); line = 'c_next'; }
  G.ui.card(null); await G.praise(); for (const o of Object.values(it)) G.scene.remove(o.m, o.st);
  // the pond
  G.say('c3'); G.zone(campZone, { pts: LINES2D.pond, r: 2.4 }); await G.goTo(19.6, -50, { line: 'c3', r: 1.6, route: [[k.pos.x, k.pos.z], [13.8, -51.5], [19.6, -50]] });
  const cx = 17.6, cz = -49.8, sea = () => G.shot(V(cx, 4.0, cz), V(26.6, -0.2, -51), { k: 2.4 }); sea(); await G.walk(19.9, -46.9, 4); k.face(28, -51); await G.say('c4');
  for (const words of [['fish', 'dish', 'fin'], ['chop', 'shop', 'hop'], ['shell', 'sell', 'bell']]) {
    k.setPose('reach');
    await G.choose({ words, prompt: 'p_fish', style: 'fish', scale: 1.25, tints: ['#ff9d42', '#6fc3f2', '#ffd84d'], camera: sea, at: [-54.3, -50.9, -47.5].map((z, i) => { const x = i === 1 ? 26.6 : 25.4; return { x, z, y: 0.35, ry: Math.atan2(cx - x, cz - z) }; }),
      bob: (ss, t) => ss.forEach((s, i) => { s.g.position.y = 0.42 + Math.sin(t * 2 + i * 2) * 0.12; s.g.position.z = s.home.z + Math.sin(t * 0.7 + i * 2.1) * 0.32; s.g.rotation.z = Math.sin(t * 2.4 + i) * 0.05; }),
      onRight: async s => { // the fish jumps out to you
        G.sound.fx('splash'); G.burst(s.center(), '#bfe9ff', 18, 3.4); const a = s.g.position.clone(), b = V(k.pos.x, 1, k.pos.z); await G.tween(0.8, u => { s.g.position.lerpVectors(a, b, u); s.g.position.y += Math.sin(u * Math.PI) * 2.6; s.g.scale.setScalar(1.25 * (1 - u * 0.85)); }); s.g.visible = false; } });
  }
  G.ui.badge('food', true); G.sound.fx('big'); k.setPose(''); await G.wait(0.6);
  // two eyes rise out of the water
  const H = G.hob; H.place(POND.x + 2.5, POND.z, k.pos.x, k.pos.z); H.pos.y = -4.6; H.g.visible = true; G.world.setMood('dusk', 5); G.scare = 0.9; G.sound.fx('bubble'); G.shot(V(18.4, 2.1, -48.6), V(30, 0.4, -51), { k: 1.3 });
  G.tween(2.6, u => { H.pos.y = lerp(-4.6, -2.32, u); }); await G.wait(1.2); await G.say('c5'); k.setPose('scared'); G.pup.setPose('scared'); H.shut(1); await G.wait(0.35); H.shut(0); await G.wait(1.3); G.sound.fx('growl', { vol: 0.14 }); await G.wait(0.8);
  G.tween(1.4, u => { H.pos.y = lerp(-2.32, -4.8, u); }); G.sound.fx('bubble'); await G.wait(1.5); H.g.visible = false; G.scare = undefined; k.setPose(''); G.pup.setPose(''); G.say('c6');
  await G.goTo(12.6, -45.4, { line: 'c6', route: [[k.pos.x, k.pos.z], [17.5, -49.2], [14.2, -45.6], [12.6, -45.4]], r: 2.2 });
}
// read the word on the card, then find the thing it names
async function findIt(G, w, it, line) {
  const k = G.kid; G.free = true; let miss = 0, got = false, busy = false, idle = 0;
  const card = G.ui.card(w, ph => { if (!busy) G.sound.play('ph_' + ph); }); G.sound.fx('pop'); G.say(line);
  G.repeat = () => { if (!busy) G.say(line).then(ok => { if (ok && miss && !busy) G.soundOut(w, card); }); };
  const tap = async (n, o) => {
    if (busy || got) return; busy = true; G.hush(); const x = o.m.position.x, z = o.m.position.z, dx = k.pos.x - x, dz = k.pos.z - z, d = Math.hypot(dx, dz) || 1;
    if (d > 1.6) await G.walk(x + dx / d * 1.35, z + dz / d * 1.35, 5.6); k.face(x, z); k.setPose('reach'); await G.wait(0.25);
    if (n === w) {
      G.sound.fx('good'); G.burst(V(x, 1, z), '#a8ff8a', 16, 3); k.setPose('cheer'); G.learned(w, miss === 0); card.right();
      G.tween(0.7, u => { o.m.position.y = 0.28 + u * 1.7; o.m.scale.setScalar(1.9 * (1 - u * 0.99)); }).then(() => { o.m.visible = o.st.visible = false; }); await G.soundOut(w, card); got = true;
    } else {
      miss++; G.words.set(w, false); G.sound.fx('bad'); await G.say('no_obj', 'w_' + n); k.setPose(''); if (miss >= 2) { it[w].hop = true; await G.say('help'); } else await G.say('again'); await G.soundOut(w, card);
    }
    busy = false; idle = 0;
  };
  const offs = Object.entries(it).filter(([, o]) => o.m.visible).map(([n, o]) => G.target(() => V(o.m.position.x, 1, o.m.position.z), 1.5, () => tap(n, o)));
  const stop = G.loop(dt => {
    idle += dt; if (k.speed > 0.5) idle = Math.min(idle, 4); if (!busy && idle > 13) { idle = 0; G.say('again').then(ok => ok && !busy && G.soundOut(w, card)); }
    for (const o of Object.values(it)) { o.m.rotation.y += dt * 0.5; if (o.hop && o.m.visible && !got) o.m.position.y = 0.28 + Math.abs(Math.sin(G.time * 4)) * 0.5; }
  });
  await G.until(() => got); stop(); offs.forEach(f => f()); G.free = false; G.dest = null; G.repeat = null; await G.wait(0.2);
}

// ---------------------------------------------------------------- 4. fire and cooking
async function cook(G) {
  setup(G, 3, 'dusk'); const k = G.kid, p = G.world.props; put(G, 12.6, -44.6, CAMP.x, CAMP.z); G.zone(campZone); p.logs.visible = true; G.shot(V(10.6, 2.9, -42.4), V(9.7, 0.6, -48), { cut: true }); await G.fade(0); G.say('d1'); await G.walk(8.1, -47.6, 3.2); k.face(CAMP.x, CAMP.z); await G.wait(1.6);
  G.say('d2'); G.repeat = () => G.say('d2'); G.ui.hint('rub'); k.setPose('rub');
  let heat = 0, sm = 0, idle = 0; const puffs = [];
  const stop = G.loop(dt => {
    const d = G.input.dragDist + G.input.taps.length * 40; idle += dt;
    if (d > 2) { idle = 0; heat = Math.min(1, heat + d / 3600); if ((sm += d) > 110) { sm = 0; G.sound.fx('rub'); const s = glow(heat > 0.6 ? '#ff9a3a' : '#9a8f88', 0.5, 0.45); s.position.set(CAMP.x + rand(-0.2, 0.2), 0.5, CAMP.z + rand(-0.2, 0.2)); s.t = 0; G.scene.add(s); puffs.push(s); } } else heat = Math.max(0, heat - dt * 0.012);
    if (idle > 9) { idle = 0; G.say('d2'); }
    puffs.forEach(s => { s.t += dt; s.position.y += dt * 1.1; s.scale.setScalar(0.5 + s.t); s.material.opacity = Math.max(0, 0.45 - s.t * 0.3); }); G.ui.meter(heat, '🔥');
  });
  await G.until(() => heat >= 1); G.ui.hint(null); stop(); puffs.forEach(s => G.scene.remove(s)); G.ui.meter(null); G.hush(); G.repeat = null;
  G.sound.fx('whoomp'); p.flames.visible = true; G.tween(1.2, u => { G.world.fireLevel = u; }); G.burst(V(CAMP.x, 0.8, CAMP.z), '#ffb03a', 24, 4); k.setPose('cheer'); G.pup.setPose('cheer'); await G.say('d3'); G.ui.badge('fire', true); G.sound.fx('big'); G.pup.setPose('');
  // soup
  const soup = c => { p.soup.material.color.copy(c); p.soup.material.emissive.copy(c); }; p.pot.visible = true; soup(new THREE.Color('#7fb0c9')); G.sound.fx('pop'); await G.say('d4');
  const veg = { corn: () => new Kit().add(ball(0.2, 12), '#ffd23d', { scale: [0.8, 1.7, 0.8], top: '#ffe98a' }).add(cone(0.16, 0.4, 6), '#6fae3f', { pos: [0, -0.3, 0] }), leek: () => new Kit().add(cyl(0.1, 0.1, 0.6, 10), '#f4f7e4').add(cone(0.2, 0.6, 6), '#5fa244', { pos: [0, 0.5, 0], rot: [Math.PI, 0, 0] }) };
  for (const [words, color] of [[['corn', 'mud', 'moss'], '#e8c55a'], [['leek', 'milk', 'mud', 'moss'], '#d9a441']]) {
    await G.choose({ words, style: 'jar', scale: 1.7, prompt: 'p_pot', at: G.row(10, -44.9, 0, words.length, 2.0), camera: () => G.frame({ x: 10, z: -44.9 }, 0, 2 * words.length, { up: 3.3, lookY: 0.75 }),
      onRight: async s => { const m = veg[s.word]().mesh(), a = s.center().add(V(0, 0.8, 0)), b = V(CAMP.x, 1.1, CAMP.z); G.scene.add(m); await G.tween(0.9, u => { m.position.lerpVectors(a, b, u); m.position.y += Math.sin(u * Math.PI) * 1.7; m.rotation.x = u * 7; }); G.scene.remove(m); G.sound.fx('plop'); G.sound.fx('bubble'); G.burst(b, color, 10, 1.8); const c0 = p.soup.material.color.clone(), c1 = new THREE.Color(color), c = new THREE.Color(); G.tween(1, u => soup(c.copy(c0).lerp(c1, u))); } });
  }
  G.shot(V(10.2, 3.5, -45.6), V(10, 0.95, -48.1)); G.say('d5'); G.repeat = () => G.say('d5'); G.ui.hint('round'); let st = 0, ang = 0, b = 0; idle = 0;
  const s2 = G.loop(dt => {
    const d = Math.min(120, G.input.dragDist) + G.input.taps.length * 30; idle += dt; if (d > 2) { idle = 0; st = Math.min(1, st + d / 3800); ang += d * 0.011; if ((b += d) > 420) { b = 0; G.sound.fx('bubble'); } }
    if (idle > 9) { idle = 0; G.say('d5'); } p.spoon.position.set(Math.cos(ang) * 0.22, 1.0, Math.sin(ang) * 0.22); G.ui.meter(st, '🍲');
  });
  await G.until(() => st >= 1); s2(); G.ui.hint(null); G.ui.meter(null); G.repeat = null; G.hush(); G.sound.fx('good'); G.world.setMood('night', 9);
  k.place(8, -50.2, CAMP.x, CAMP.z); G.shot(V(12.6, 2, -44.6), V(8.8, 0.7, -49.4), { k: 1.5 }); k.setPose('sit'); G.pup.setPose('sit'); G.sound.fx('eat'); await G.say('d6'); G.sound.fx('eat'); await G.wait(1.4);
}

export const CHAPTERS = [{ icon: '🎒', run: lost }, { icon: '⛺', run: tent }, { icon: '🐟', run: food }, { icon: '🔥', run: cook }, { icon: '🔦', run: eyes }, { icon: '🏮', run: dark }, { icon: '👣', run }, { icon: '🏡', run: home }];

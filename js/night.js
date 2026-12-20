// The story, chapters 5 to 8: eyes in the dark, finding Pip, the chase, and going home.
import * as THREE from 'three';
import { DEN, HOBSEAT, LINES2D, STONES } from './world.js';
import { Eyes, Kid, critter, makeCap } from './actors.js';
import { Kit, V, along, clamp, cyl, damp, glow, lengthOf, lerp, nearest, rand, smooth } from './util.js';
import { ITEMS, campZone, put, setup } from './story.js';

// ---------------------------------------------------------------- 5. eyes in the dark
export async function eyes(G) {
  setup(G, 4, 'night'); const k = G.kid, H = G.hob, W = G.world, T = W.props.tent.position; put(G, 10.4, -52, 10, -60); k.setPose('sit'); G.pup.setPose('sit'); G.shot(V(6.6, 1.9, -55.6), V(10, 0.8, -50.5), { cut: true }); await G.fade(0, 1); await G.say('e1');
  G.sound.fx('twig', { pan: -0.6 }); G.scare = 0.7; k.setPose('scared'); G.pup.setPose('scared'); await G.wait(0.5); await G.say('e2'); G.sound.fx('rustle', { pan: 0.6 });
  // shine the torch
  k.face(10, -60); k.setPose('torch'); const back = G.cam.aspect < 1 ? 1.8 : 0; G.shot(V(10.9, 2.5, -49.3 + back), V(9.6, 1.75, -60), { k: 1.8 }); W.setMood('deep', 2); W.torch.angle = 0.2;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 9, 20, 1, true).translate(0, -4.5, 0), new THREE.MeshBasicMaterial({ color: '#fff2c4', transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const spot = glow('#fff2c4', 3.2, 0.28), aim = V(9.6, 1, -59.5), hand = V(10.75, 1.15, -52.5), da = V(), db = V(); let on = true; G.scene.add(beam, spot);
  const stop = G.loop(dt => {
    const i = G.input, ax = i.axis(); if (i.down) aim.lerp(G.aim(i.x, i.y, 10.2 + back), damp(14, dt)); aim.x += ax.x * dt * 5; aim.y = Math.max(0.1, aim.y + ax.y * dt * 5);
    W.torch.position.copy(hand); W.torch.target.position.copy(aim); spot.position.copy(aim); beam.position.copy(hand); beam.quaternion.setFromUnitVectors(V(0, -1, 0), da.copy(aim).sub(hand).normalize()); W.torch.intensity = on ? 260 + Math.sin(G.time * 31) * 8 : 0; beam.visible = spot.visible = on; k.face(aim.x, aim.z);
  });
  // resolves once the light has rested on the eyes for a moment
  const shineOn = async (e, secs) => { let lit = 0, idle = 0; const off = G.loop(dt => { lit = da.copy(aim).sub(hand).normalize().angleTo(db.copy(e.g.position).sub(hand).normalize()) < 0.17 ? lit + dt : 0; if ((idle += dt) > 12) { idle = 0; G.say('e3'); } }); await G.until(() => lit > secs); off(); G.ui.hint(null); G.extraEyes.delete(e); G.scene.remove(e.g); };
  const peek = (x, y, z, size, gap, col) => { const e = new Eyes(col, size, gap); e.g.position.set(x, y, z); G.scene.add(e.g); G.extraEyes.add(e); e.to = 1; return e; };
  G.ui.hint('slide'); G.say('e3'); G.repeat = () => G.say('e3');
  const stump = new Kit().add(cyl(0.3, 0.4, 1.7, 9), '#5b4028', { pos: [0, 0.85, 0], top: '#8a6239' }).mesh(); stump.position.set(6.3, 0, -58.6); G.scene.add(stump); const bits = [stump];
  for (const [kind, x, y, z, fx, pan] of [['owl', 6.3, 1.7, -58.6, 'owl', -0.6], ['rabbit', 13.6, 0, -58.2, 'squeak', 0.6], ['frog', 8.9, 0, -58, 'frog', -0.1]]) {
    const c = critter(kind); c.position.set(x, y, z); c.rotation.y = Math.atan2(10.9 - x, -49.3 - z); c.scale.setScalar(1.35); c.visible = false; G.scene.add(c); bits.push(c);
    const e = peek(x, y + c.eyeY * 1.35, z + 0.4, 0.11, 0.3, '#ffe27a'); G.sound.fx('rustle', { pan }); await shineOn(e, 0.35);
    c.visible = true; G.sound.fx(fx); G.burst(V(x, y + 0.8, z), '#fff6c9', 8, 1.6); G.tween(0.5, u => { c.position.y = y + Math.sin(u * Math.PI) * 0.5; }); await G.say('e_' + kind); await G.wait(0.3);
  }
  // and one more ...
  G.scare = 1; G.sound.beat = 78; const hx = 10.2, hz = -60.6, big = peek(hx, 2.75, hz + 1.2, 0.24, 0.62, '#ffc72e'); G.sound.fx('growl', { vol: 0.16 }); G.shot(V(10.7, 2.1, -50 + back), V(10.1, 2.2, -60), { k: 0.8 }); await G.say('e4'); G.ui.hint('slide'); await shineOn(big, 0.4); G.repeat = null;
  H.place(hx, hz, 10.5, -50); H.g.visible = true; H.setPose('roar'); H.mouthOpen(1); G.sound.fx('sting'); G.sound.fx('roar'); G.shake = 1.5; k.setPose('scared'); G.pup.setPose('scared'); G.sound.beat = 130; await G.wait(1.5); H.setPose('reach');
  const flicker = G.loop(() => { on = Math.sin(G.time * 40) > -0.2; }); G.say('e5'); await G.wait(1.3); flicker(); on = false; H.g.visible = false; await G.wait(0.5); stop(); W.torch.intensity = 0; G.scene.remove(beam, spot, ...bits);
  // into the tent, and shut it
  k.setPose(''); G.pup.setPose(''); W.setMood('night', 1); G.shot(V(T.x + 9.5, 3, T.z + 1.2), V(T.x + 1, 0.9, T.z), { k: 2 }); await G.walk(T.x + 4.5, T.z - 2.6, 7); await G.walk(T.x + 2.4, T.z, 6); k.place(T.x + 0.6, T.z, T.x + 5, T.z); G.pup.follow = null; G.pup.speed = 0; G.pup.place(T.x + 0.5, T.z + 0.8, T.x + 5, T.z); k.setPose('scared');
  await G.choose({ words: ['zip', 'zap', 'sip'], prompt: 'p_zip', fast: true, scale: 0.85, at: G.row(T.x + 3.4, T.z, Math.PI / 2, 3, 2.1), ry: Math.PI / 2, camera: () => G.frame({ x: T.x + 3.4, z: T.z }, Math.PI / 2, 6.4, { up: 2.5, lookY: 1.1 }), onRight: async () => { W.props.door.visible = true; G.sound.fx('zip'); await G.wait(0.5); } });
  await G.fade(1, 0.6); await shadows(G); k.setPose(''); await G.say('e7'); await G.fade(1, 0.8);
}

// inside the tent: hands off the screen while a shadow goes by
async function shadows(G) {
  const k = G.kid, room = inside(G); k.place(room.x - 0.9, 2.9, room.x - 0.4, -3); k.setPose('crouch'); G.pup.place(room.x + 0.55, 2.8, room.x, -3); G.pup.setPose('scared'); G.world.setMood('night', 0); G.scare = 1; G.sound.beat = 84; G.shot(V(room.x, 1.75, 6.6), V(room.x, 1.75, 0), { cut: true }); await G.fade(0, 0.8); await G.say('e6');
  let pr = 0, cool = 0, touched = 0, stepT = 0, sniff = 0;
  const stop = G.loop(dt => {
    const touch = G.input.any > 0 || G.input.keys.size > 0, pause = pr > 0.46 && pr < 0.58; cool -= dt;
    if (touch) { touched = 1.2; if (cool < 0) { cool = 3.4; G.say('e_moved'); G.sound.fx('growl', { vol: 0.3 }); G.shake = 0.5; } } else if ((touched -= dt) < 0) pr = Math.min(1, pr + dt / (pause ? 34 : 10.5));
    if (!pause && touched < 0 && (stepT += dt) > 0.85) { stepT = 0; G.sound.fx('thud', { vol: 0.5, pan: lerp(-0.8, 0.8, pr) }); G.shake = Math.max(G.shake, 0.16); }
    if (pr > [0.47, 0.53, 9][sniff]) { sniff++; G.sound.fx('sniff'); }
    const stare = touched > 0 || pause ? 0.85 : 0; room.shadow.position.x = lerp(-6.6, 6.6, pr); room.shadow.position.y = 1.95 + Math.abs(Math.sin(pr * 40)) * 0.08; room.glow.forEach(g => { g.material.opacity += (stare - g.material.opacity) * damp(5, dt); }); room.hand.material.opacity += ((pause ? 0.7 : 0) - room.hand.material.opacity) * damp(4, dt); G.ui.hint(touch ? null : 'off');
  });
  await G.until(() => pr >= 1); stop(); G.ui.hint(null); G.sound.beat = 0; G.scare = 0.3; await G.wait(0.6); G.until(() => G.ui.fadeV >= 1).then(() => G.scene.remove(room.g));
}
// a lit cloth wall with the Hob's shadow on it, built far away from the forest
function inside(G) {
  const x0 = 300, g = new THREE.Group(); g.position.set(x0, 0, 0); G.scene.add(g);
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const plane = (w, h, map, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ fog: false, map, ...o })); g.add(m); return m; }, see = { transparent: true, depthWrite: false };
  plane(16, 7, tex(1024, 448, (x, w, h) => {
    const q = x.createRadialGradient(w * 0.5, h * 0.3, 20, w * 0.5, h * 0.4, w * 0.55); q.addColorStop(0, '#f1a35a'); q.addColorStop(0.5, '#a85a2c'); q.addColorStop(1, '#2c1620'); x.fillStyle = q; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { x.strokeStyle = i % 2 ? 'rgba(40,12,8,.28)' : 'rgba(255,220,170,.1)'; x.lineWidth = i % 2 ? 5 : 12; x.beginPath(); x.moveTo(i * 130, 0); x.bezierCurveTo(i * 130 + 24, h * 0.3, i * 130 - 24, h * 0.7, i * 130 + 12, h); x.stroke(); }
  })).position.y = 2.4;
  const shadow = plane(5, 5, tex(512, 512, x => {
    const D = x.fillStyle = x.strokeStyle = '#140707'; x.shadowColor = D; x.shadowBlur = 12; x.lineCap = 'round'; x.beginPath(); x.ellipse(256, 320, 112, 170, 0, 0, 7); x.fill();
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.28, q = (b, r, s, o = 0) => [256 + Math.cos(b) * r, 320 + o + Math.sin(b) * s]; x.beginPath(); x.moveTo(...q(a, 100, 158)); x.lineTo(...q(a + 0.05, 138, 190, 16)); x.lineTo(...q(a + 0.12, 100, 158)); x.fill(); }
    const L = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.stroke(); };
    L(13, 215, 170, 180, 90, 130, 62); L(9, 186, 104, 196, 50); L(13, 297, 170, 332, 90, 382, 62); L(9, 326, 104, 316, 50); // twig horns
    L(34, 340, 270, 420, 330, 430, 410); for (const d of [-22, 0, 22]) L(10, 430 + d * 0.6, 415, 432 + d * 1.4, 470); L(34, 172, 270, 100, 320, 70, 270); for (const d of [-24, 0, 24]) L(10, 68 + d * 0.5, 262, 60 + d * 1.3, 205); // arms
  }), { ...see, opacity: 0.86 }); shadow.position.set(-6.6, 1.95, 0.02);
  const gl = [-1, 1].map(s => { const q = glow('#ffcf3a', 0.75, 0); q.position.set(s * 0.33, 0.35, 0.1); shadow.add(q); return q; });
  const hand = plane(1.5, 1.5, tex(256, 256, x => { x.fillStyle = x.strokeStyle = x.shadowColor = '#0d0404'; x.shadowBlur = 8; x.lineCap = 'round'; x.beginPath(); x.ellipse(128, 168, 50, 46, 0, 0, 7); x.fill(); x.lineWidth = 26; for (const [a, b] of [[60, 70], [128, 36], [196, 70]]) { x.beginPath(); x.moveTo(128, 160); x.lineTo(a, b); x.stroke(); } }), { ...see, opacity: 0 }); hand.position.set(1.25, 2.3, 0.04);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshLambertMaterial({ color: '#2f5f8a' })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 4.4); g.add(floor); return { g, x: x0, shadow, glow: gl, hand };
}

// ---------------------------------------------------------------- 6. into the dark
export async function dark(G) {
  setup(G, 5, 'night'); const k = G.kid, H = G.hob, P = G.pup, T = G.world.props.tent.position, N = LINES2D.night; put(G, T.x + 3.4, T.z - 0.4, 12, -50); P.g.visible = false; P.follow = null; G.shot(V(T.x + 8, 2.3, T.z + 2.6), V(T.x + 3, 0.9, T.z), { cut: true }); await G.fade(0, 0.8); k.setPose('scared'); await G.say('f1');
  G.sound.fx('bark', { vol: 0.06, pan: -0.6 }); await G.wait(0.8); k.setPose(''); k.lamp.visible = true; G.sound.fx('pop'); await G.say('f2');
  G.world.setMood('deep', 4); G.spook = 0.9; const look = { back: 6.1, up: 3.0, ahead: 3.4 }; let ran = false;
  G.zone(campZone, { pts: N.slice(0, 18), r: 2 });
  await G.goTo(-10.2, -62.8, { line: 'f2', route: [[k.pos.x, k.pos.z], [6.6, -52.5], ...N.slice(5)], keep: look, onWalk: () => { // something runs across the path
    if (!ran && k.pos.x < 1.5) { ran = true; H.g.visible = true; H.place(-12.5, -57, -6, -70); G.sound.fx('twig', { pan: -0.5 }); G.sound.fx('thud'); G.sound.fx('sting'); G.shake = 0.4; G.move(H, -5.2, -68.6, 8.5).then(() => { H.g.visible = false; }); } } });
  G.spook = 0.5; const ry = 0.735, sx = STONES.x - 1.3, sz = STONES.z - 1.3; G.frame({ x: sx, z: sz }, ry, 7.4); await G.say('f3');
  await G.choose({ words: ['moon', 'spoon', 'mop'], style: 'stone', prompt: 'p_stone', at: G.row(sx, sz, ry, 3, 2.55), ry, stand: { x: -9.9, z: -65.4 }, onRight: async s => { G.sound.fx('magic'); G.burst(s.center(), '#8ad8ff', 26, 4); G.sound.fx('grind'); G.shake = 0.6; const t = G.world.props.thorns; await G.tween(1.5, u => { t.position.y = -3.4 * u; }); } });
  // the Hob sits by the path: go when its eyes are shut
  G.spook = 0.35; G.zone({ pts: N.slice(12, 28), r: 2.2 }); await G.goTo(-19.4, -72, { route: N, line: 'f_near', keep: look, r: 1.6 }); await sneak(G, N);
  // the den
  G.spook = 0.8; G.sound.fx('bark', { vol: 0.14 }); G.say('f_bark'); G.zone({ pts: N.slice(20), r: 2 }); await G.goTo(-33, -93.6, { line: 'f_bark', route: N, keep: look }); H.g.visible = false; G.spook = 0.3; G.sound.fx('whine');
  await G.choose({ words: ['den', 'hen', 'pen'], prompt: 'p_den', at: G.row(DEN.x + 2.6, DEN.z + 4, 0.65, 3, 2.5), ry: 0.65 });
  P.g.visible = true; P.place(DEN.x + 0.8, DEN.z + 1.1, k.pos.x, k.pos.z); await G.walk(DEN.x + 3.6, DEN.z + 4.8, 4); G.shot(V(DEN.x + 6.4, 2, DEN.z + 9), V(DEN.x + 2.6, 0.7, DEN.z + 3)); G.sound.fx('bark', { n: 3 }); P.follow = k; P.setPose('cheer'); await G.wait(0.5); k.setPose('cheer'); G.burst(V(P.pos.x, 1, P.pos.z), '#ff9ec4', 14); await G.say('f7'); P.setPose('');
}
async function sneak(G, N) {
  const k = G.kid, H = G.hob; G.spook = 0; H.g.visible = true; H.place(HOBSEAT.x, HOBSEAT.z, k.pos.x, k.pos.z); H.setPose('sit'); H.shut(0); G.scare = 1; G.sound.beat = 76; G.sound.fx('sting'); k.setPose('scared'); G.shot(V(-15.6, 2.7, -68.4), V(-23.6, 1.3, -73.6), { k: 2 }); await G.say('f4'); H.shut(1); k.setPose(''); G.repeat = () => G.say('f5'); await G.say('f5');
  const s0 = nearest(N, k.pos.x, k.pos.z).s, s1 = s0 + 15.5; let s = s0, open = 0, t = 2.6, state = 'shut', grace = 0.55, caught = false, idle = 0, half = false;
  const place = () => { const q = along(N, s); k.pos.x = q.x; k.pos.z = q.z; k.yaw = Math.atan2(q.dx, q.dz); G.shotPos.set(q.x - q.dx * 5.4 + q.dz * 1.3, 2.7, q.z - q.dz * 5.4 - q.dx * 1.3); G.shotLook.set(lerp(q.x + q.dx * 3, H.pos.x, 0.38), 1.25, lerp(q.z + q.dz * 3, H.pos.z, 0.38)); G.camK = 2.2; };
  const stop = G.loop(dt => {
    if (caught) return; t -= dt; idle += dt;
    if (state === 'shut' && t < 0) { state = 'warn'; t = 0.75; H.shut(0.55); G.sound.fx('growl', { vol: 0.13 }); }
    else if (state === 'warn' && t < 0) { state = 'open'; t = rand(1.5, 2.3); open = 0; H.shut(0); G.sound.fx('twig'); }
    else if (state === 'open' && t < 0) { state = 'shut'; t = rand(2.2, 3.6); H.shut(1); }
    const go = G.input.holding; G.ui.eye(state); k.speed = go ? 1.75 : 0; k.setPose(state === 'open' ? 'crouch' : ''); if (go) { idle = 0; s += 1.75 * dt; if (state === 'open' && (open += dt) > grace) caught = true; }
    if (idle > 9 && state === 'shut') { idle = 0; G.say('f5'); } if (!half && s > s0 + 8) { half = true; G.say('f_near'); } H.face(k.pos.x, k.pos.z); place();
  });
  while (s < s1) {
    await G.until(() => caught || s >= s1); if (!caught) break; // seen: back to the start of this bit, a little easier
    k.speed = 0; k.setPose('scared'); H.setPose('roar'); H.mouthOpen(1); G.sound.fx('sting'); G.sound.fx('roar'); G.shake = 1.4; await G.wait(1.1); await G.fade(1, 0.35);
    H.setPose('sit'); H.mouthOpen(0); H.shut(1); s = s0; state = 'shut'; grace += 0.35; half = false; place(); G.camPos.copy(G.shotPos); G.camLook.copy(G.shotLook); k.setPose(''); await G.fade(0, 0.5); await G.say('f_caught'); t = 3.4; caught = false;
  }
  stop(); G.ui.eye(null); k.speed = 0; k.setPose(''); G.repeat = null; G.sound.beat = 0; G.scare = 0.5; H.shut(1); await G.say('f6');
}

// ---------------------------------------------------------------- 7. run!
export async function run(G) {
  setup(G, 6, 'deep'); const k = G.kid, H = G.hob, P = G.pup, L = G.world.props.hollow.position; k.lamp.visible = true; put(G, -34.6, -99.5, -32, -90); G.shot(V(-34.4, 2.3, -104.8), V(-33.4, 1.5, -95), { cut: true }); await G.fade(0, 0.6);
  // it is behind you
  G.scare = 1; G.sound.beat = 96; for (let i = 0; i < 4; i++) { G.sound.fx('thud', { vol: 0.3 + i * 0.14 }); G.shake = 0.15 + i * 0.1; await G.wait(0.62); }
  H.g.visible = true; H.place(-31.6, -88.6, k.pos.x, k.pos.z); H.setPose('reach'); H.mouthOpen(0.8); G.sound.fx('sting'); G.sound.fx('roar'); G.shake = 1.4; k.setPose('scared'); P.setPose('scared'); G.sound.beat = 132; G.move(H, -33, -93, 1.1); await G.say('g1');
  // hide
  k.setPose('run'); P.setPose(''); const hide = () => G.frame({ x: L.x - 3.1, z: L.z - 3 }, Math.PI, 8.6, { up: 2.8 }); hide(); await G.walk(-32.4, -110.2, 7); H.g.visible = false; k.setPose('scared'); k.face(L.x, L.z - 3);
  await G.choose({ words: ['log', 'bog', 'fog'], keep: true, prompt: 'p_hide', fast: true, ry: Math.PI, at: [{ x: L.x - 0.2, z: L.z - 3.2 }, { x: L.x - 3.1, z: L.z - 3 }, { x: L.x - 6, z: L.z - 2.8 }], camera: hide });
  k.setPose('run'); await G.walk(L.x, L.z - 3.6, 8); G.sound.fx('rustle'); await G.fade(1, 0.35); k.g.visible = P.g.visible = k.lamp.visible = false; await insideLog(G, L); await chase(G);
}
// looking out of the log while it sniffs about: keep a finger on the screen
async function insideLog(G, L) {
  const H = G.hob, near = v => { G.cam.near = v; G.cam.updateProjectionMatrix(); }; G.shot(V(L.x, 0.92, L.z + 1.15), V(L.x, 0.95, L.z - 8), { cut: true }); near(0.05); H.g.visible = true; H.mouthOpen(0); H.setPose('reach'); H.place(L.x - 9, L.z - 6, L.x, L.z - 6); G.sound.beat = 92; G.say('g2'); G.repeat = () => G.say('g2'); await G.fade(0, 0.4); G.ui.hint('press'); await G.until(() => G.input.holding); G.ui.hint(null);
  let pr = 0, cool = 2, st = 0, ph = 0, br = 0;
  const stop = G.loop(dt => {
    const hold = G.input.holding; cool -= dt;
    if (hold) { pr = Math.min(1, pr + dt / 10.5); G.ui.hint(null); if ((br += dt) > 3.4) { br = 0; G.sound.fx('breath'); } } else { G.ui.hint('press'); if (cool < 0) { cool = 3.5; G.say('g_let'); G.sound.fx('growl', { vol: 0.3 }); } } G.ui.meter(pr, '🤫');
    const u = pr, px = u < 0.35 ? lerp(-9, 0.28, u / 0.35) : u < 0.8 ? 0.28 : lerp(0.28, 10, (u - 0.8) / 0.2), n = smooth(0.35, 0.5, u) * (1 - smooth(0.74, 0.82, u));
    H.pos.x = L.x + px; H.pos.z = lerp(L.z - 6, L.z - 4.0, n); H.yaw = u > 0.33 && u < 0.8 ? 0 : Math.PI / 2; const pose = n > 0.3 ? 'peek' : 'reach'; if (H.pose !== pose) H.setPose(pose); H.speed = hold && n < 0.05 ? 2.4 : 0;
    if (H.speed && (st += dt) > 0.62) { st = 0; G.sound.fx('thud', { vol: 0.5, pan: clamp(px / 6, -1, 1) }); G.shake = 0.2; }
    if (ph === 0 && u > 0.45) { ph = 1; G.sound.fx('sniff'); G.sound.beat = 138; } if (ph === 1 && u > 0.62) { ph = 2; G.sound.fx('growl', { vol: 0.2 }); } if (ph === 2 && u > 0.76) { ph = 3; G.sound.beat = 90; }
  });
  await G.until(() => pr >= 1); stop(); G.ui.hint(null); G.ui.meter(null); G.repeat = null; H.speed = 0; await G.say('g3'); await G.fade(1, 0.35); near(0.1);
}
// the chase: the camera runs in front, so you can see it coming; signs choose the way
async function chase(G) {
  const k = G.kid, H = G.hob, P = G.pup, C = LINES2D.chase, len = lengthOf(C); k.g.visible = P.g.visible = k.lamp.visible = true; let s = 14, gap = 8, boost = 0, side = 0, want = 0, sign = false, tStep = 0, pant = 0;
  H.pos.y = 0; H.setPose('reach'); H.mouthOpen(0.7); P.follow = null; k.setPose('run'); G.world.setMood('night', 10); G.sound.beat = 140; G.scare = 1;
  const on = (q, d, off = 0) => { const p = along(C, clamp(d, 0, len)); q.x = p.x - p.dz * off; q.z = p.z + p.dx * off; return Math.atan2(p.dx, p.dz); };
  G.onTap = () => { boost = Math.min(1, boost + 0.3); if (!sign) { G.sound.fx('step', { vol: 0.3 }); G.burst(V(k.pos.x, 0.2, k.pos.z), '#c9b08a', 3, 1.2); } };
  const stop = G.loop(dt => {
    boost = Math.max(0, boost - dt * 0.7); side += (want - side) * damp(3, dt); const sp = sign ? 0 : 6 * (0.85 + boost * 0.45); s = Math.min(len, s + sp * dt); k.yaw = on(k.pos, s, side); k.speed = sign ? 2.2 : sp; P.yaw = on(P.pos, s + 0.5, side + 1.1); P.speed = k.speed;
    gap += ((sign ? 6.2 : 5.2 + boost * 3.6) - gap) * damp(sign ? 0.22 : 0.9, dt); H.yaw = on(H.pos, s - gap); H.speed = sign ? 1.4 : sp * 0.75;
    if ((tStep += dt) > 0.36) { tStep = 0; G.sound.fx('thud', { vol: 0.32 }); G.shake = Math.max(G.shake, 0.22); } if ((pant += dt) > 4.5) { pant = 0; G.sound.fx('growl', { vol: 0.2 }); }
    { const T = G.world.torch, c = G.cam.position; T.position.set(c.x, c.y + 0.6, c.z); T.target.position.set(k.pos.x, 1, k.pos.z); T.angle = 0.5; T.intensity = 16; } // a little light from the front, to see the faces
    if (!sign) { const q = along(C, Math.min(len, s + 5.6)); G.camMode = 'shot'; G.shotPos.set(q.x + q.dz * 1.1, 1.9, q.z - q.dx * 1.1); G.shotLook.set(lerp(k.pos.x, H.pos.x, 0.3), 1.45, lerp(k.pos.z, H.pos.z, 0.3)); G.camK = 4.5; }
  });
  { const q = along(C, s + 5.6), p = along(C, s); G.shot(V(q.x, 1.9, q.z), V(p.x, 1.3, p.z), { cut: true, k: 4.5 }); } await G.fade(0, 0.3); G.sound.fx('roar'); G.say('g4'); G.ui.hint('tap');
  for (const [stopAt, words] of [[42, ['hill', 'well']], [72, ['tree', 'toad']], [102, ['camp', 'cap']]]) {
    await G.until(() => s >= stopAt); G.ui.hint(null); sign = true; const p = along(C, s + 6.4), ry = Math.atan2(-p.dx, -p.dz); let pickd = null;
    const cam = () => { const d = Math.max(9.3, 4.1 / Math.tan(G.hf / 2)); G.shot(V(p.x - p.dx * d, 3.5, p.z - p.dz * d), V(p.x, 1.2, p.z), { k: 5 }); };
    await G.choose({ words, prompt: 'p_run', fast: true, scale: 1.1, at: G.row(p.x, p.z, ry, 2, 4.4), ry, camera: cam, onWrong: async () => { G.sound.fx('roar'); G.shake = 1; gap = Math.max(3.4, gap - 1.4); }, onRight: async q => { pickd = q; } });
    const dx = pickd.home.x - p.x, dz = pickd.home.z - p.z; want = Math.sign(dz * p.dx - dx * p.dz) * 1.6; sign = false; G.wait(1.6).then(() => { want = 0; }); G.sound.fx('whoosh'); if (stopAt > 100) G.world.setMood('dawn', 7);
  }
  G.say('g4'); G.ui.hint('tap'); await G.until(() => s >= len - 4); G.ui.hint(null); G.onTap = null; stop(); G.world.torch.intensity = 0; G.sound.fx('twig'); G.sound.fx('thud'); k.setPose('scared'); k.speed = H.speed = P.speed = 0; G.shake = 1; G.say('g5'); G.shot(V(k.pos.x + 2.4, 1.2, k.pos.z + 3), V(H.pos.x, 2.3, H.pos.z), { k: 5 }); await G.tween(1.9, u => G.ui.fade(u * u, '#fff'));
}

// ---------------------------------------------------------------- 8. home
export async function home(G) {
  setup(G, 7, 'dawn'); const k = G.kid, H = G.hob, P = G.pup, R = LINES2D.home; put(G, 9.4, -52.2, 13.5, -53); H.g.visible = true; H.place(13.4, -53, k.pos.x, k.pos.z); H.setPose('give'); k.setPose('scared'); P.setPose('scared');
  const cap = makeCap(); G.scene.add(cap); cap.scale.setScalar(1.35); const hold = G.loop(() => { const s = Math.sin(H.g.rotation.y), c = Math.cos(H.g.rotation.y); cap.position.set(H.pos.x + c * 0.86 + s * 1.75, 1.72 + Math.sin(G.time * 2) * 0.05, H.pos.z - s * 0.86 + c * 1.75); });
  G.shot(V(11.4, 2.3, -46.4), V(11.6, 1.5, -53), { cut: true }); await G.tween(1.6, u => G.ui.fade(1 - u, '#fff')); await G.wait(0.5); G.shot(V(10.7, 2.2, -49.2), V(12.3, 1.8, -52.8), { k: 1.2 }); await G.say('h1'); H.setKind(true); G.sound.fx('happy'); k.setPose(''); P.setPose(''); G.world.setMood('morning', 8); await G.say('h2');
  // take the cap
  G.ui.hint('tap'); G.say('h3'); G.repeat = () => G.say('h3'); let got = false, idle = 0; const off = G.target(() => cap.position, 0.9, () => { got = true; }), nag = G.loop(dt => { if ((idle += dt) > 9) { idle = 0; G.say('h3'); } }); await G.until(() => got); off(); nag(); hold(); G.repeat = null; G.ui.hint(null); G.hush();
  const a = cap.position.clone(); await G.tween(0.8, u => { cap.position.lerpVectors(a, V(k.pos.x, 1.35, k.pos.z), u); cap.position.y += Math.sin(u * Math.PI) * 0.8; cap.scale.setScalar(lerp(1.35, 1, u)); }); G.scene.remove(cap); k.cap.visible = true; k.setPose('cheer'); H.setPose('happy'); G.sound.fx('big'); G.burst(V(k.pos.x, 1.4, k.pos.z)); await G.wait(1.4); H.setPose('');
  await G.say('h4'); await G.choose({ words: ['plum', 'plug', 'drum'], prompt: 'p_give', at: G.row(11.4, -50.2, 0, 3, 2.35), camera: () => G.frame({ x: 11.4, z: -50.2 }, 0, 7, { up: 2.9, lookY: 1.5, more: 0.6 }),
    onRight: async s => { const m = ITEMS.plum().mesh(), p0 = s.center().add(V(0, 0.8, 0)), p1 = V(H.pos.x - 0.5, 2, H.pos.z + 0.4); G.scene.add(m); await G.tween(0.9, u => { m.position.lerpVectors(p0, p1, u); m.position.y += Math.sin(u * Math.PI); }); G.scene.remove(m); G.sound.fx('eat'); H.setPose('happy'); G.burst(V(H.pos.x, 2.4, H.pos.z + 0.8), '#ff9ec4', 16); } });
  G.shot(V(10.7, 2.2, -47.6), V(12, 1.7, -52.6)); G.sound.fx('happy'); await G.say('h5'); H.setPose('');
  // follow the Hob to the road
  G.say('h6'); await G.move(H, 15.6, -47.5, 3.4); let hs = nearest(R, H.pos.x, H.pos.z).s; G.zone(campZone, { pts: R, r: 2.5 });
  const lead = G.loop(dt => { const me = nearest(R, k.pos.x, k.pos.z).s, sp = clamp((Math.min(lengthOf(R) - 4.5, Math.max(me + 5.2, hs)) - hs) * 2.2, 0, 5), q = (hs += sp * dt, along(R, hs)), u = damp(4, dt); H.pos.x += (q.x + q.dz * 0.9 - H.pos.x) * u; H.pos.z += (q.z - q.dx * 0.9 - H.pos.z) * u; H.speed = sp; if (sp > 0.4) H.yaw = Math.atan2(q.dx, q.dz); else H.face(k.pos.x, k.pos.z); });
  await G.goTo(48.4, -26.3, { line: 'h6', route: [[k.pos.x, k.pos.z], [14.2, -51], ...R.slice(5)], keep: { back: 7.6, up: 4, ahead: 4 } }); lead(); H.speed = 0; G.move(H, 49.5, -22.2, 3).then(() => H.face(53, -26));
  await G.choose({ words: ['road', 'rod', 'toad'], prompt: 'p_home', at: G.row(54, -25.6, -Math.PI / 2, 3, 2.6), ry: -Math.PI / 2, stand: { x: 50.4, z: -29.6 } });
  // the van, and the family
  const mum = new Kid('a'), dad = new Kid('b'), all = [k, mum, dad]; G.others = [mum, dad]; [[mum, 58.2, -24.6, 1.45], [dad, 58.6, -22.8, 1.6]].forEach(([q, x, z, s]) => { q.g.scale.setScalar(s); q.cap.visible = false; q.place(x, z, 50, -26); q.setPose('wave'); G.scene.add(q.g); });
  G.shot(V(50, 3.4, -31), V(57.5, 1.3, -24), { k: 1.3 }); G.sound.fx('bark', { n: 3 }); k.setPose('run'); await G.walk(56.4, -24.6, 6); all.forEach(q => q.setPose('cheer')); P.setPose('cheer'); G.sound.fx('big'); G.burst(V(57, 1.8, -24.4), '#ff9ec4', 26, 4); await G.say('h7');
  H.place(50.2, -24.6, 57, -24.5); H.setPose('wave'); all.forEach(q => { q.face(50, -24.8); q.setPose('wave'); }); G.shot(V(60.8, 2.6, -28.6), V(51, 1.8, -24.2), { k: 1.6 }); G.sound.fx('happy'); await G.say('h8'); await G.wait(1.2); await G.fade(0.55, 1.2); G.others.forEach(o => G.scene.remove(o.g)); G.others = null;
}

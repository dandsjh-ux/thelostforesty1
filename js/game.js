// Game core: clock, walking, camera, speech, and the sign-reading challenge. The story itself is in story.js.
import * as THREE from 'three';
import { Input } from './input.js';
import { World, uClear, groundY, LINES2D, pathDist, CAMP } from './world.js';
import { Kid, Pup, Hob, Eyes } from './actors.js';
import { Sign } from './signs.js';
import { WORDS, parts } from './data.js';
import { V, along, clamp, cone, damp, glow, lengthOf, lerp, nearest, pick, rand, shuffle, smooth } from './util.js';

const ray = new THREE.Raycaster(), tmp = V(), tmp2 = V();

export class Game {
  constructor(canvas, ui, sound) {
    this.canvas = canvas; this.ui = ui; this.sound = sound; this.time = 0; this.paused = false; this.speed = 1;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.LinearToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(48, 1, 0.1, 220);
    this.world = new World(this.scene); this.input = new Input(canvas);
    this.pup = new Pup(); this.hob = new Hob(); this.hob.g.visible = false; this.scene.add(this.pup.g, this.hob.g); this.setKid('a');
    this.waits = []; this.loops = new Set(); this.targets = new Set(); this.sp = 0; this.words = new Map(); this.repeat = null;
    this.free = false; this.dest = null; this.zones = []; this.heading = Math.PI; this.follow = { back: 7.2, up: 4.3, ahead: 3.2 };
    this.shotPos = V(0, 3, 12); this.shotLook = V(0, 1, 0); this.camPos = V(0, 3, 12); this.camLook = V(0, 1, 0); this.camMode = 'shot'; this.camK = 3; this.shake = 0; this.spook = 0; this.idle = 0;
    this.sparks = Array.from({ length: 36 }, () => { const s = glow('#ffe27a', 0.3, 0); s.visible = false; this.scene.add(s); return { s, v: V(), t: 1 }; }); this.si = 0;
    // beacon over the place to go, and the trail of little lights
    this.beacon = new THREE.Group(); const arrow = new THREE.Mesh(cone(0.34, 0.75, 4), new THREE.MeshBasicMaterial({ color: '#ffd23d', fog: false })); arrow.rotation.x = Math.PI; arrow.position.y = 2.5; this.beacon.add(arrow); this.bRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 32), new THREE.MeshBasicMaterial({ color: '#ffd23d', transparent: true, opacity: 0.85, depthWrite: false, fog: false })); this.bRing.rotation.x = -Math.PI / 2; this.bRing.position.y = 0.08; this.beacon.add(this.bRing); this.bArrow = arrow; this.beacon.visible = false; this.scene.add(this.beacon);
    this.dots = Array.from({ length: 11 }, () => { const s = glow('#fff09a', 0.62, 0.9); s.visible = false; this.scene.add(s); return s; }); this.route = null;
    this.mark = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 24), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0, depthWrite: false, fog: false })); this.mark.rotation.x = -Math.PI / 2; this.mark.position.y = 0.07; this.scene.add(this.mark);
    this.eyes = Array.from({ length: 9 }, (_, i) => { const e = new Eyes(['#ffe27a', '#ffb13d', '#c8ff8a', '#ff8a5a'][i % 4], rand(0.07, 0.13), rand(0.22, 0.36)); e.life = rand(0, 4); this.scene.add(e.g); return e; });
    this.extraEyes = new Set();
    this.resize(); addEventListener('resize', () => this.resize());
  }
  setKid(look) { if (this.kid) { this.scene.remove(this.kid.g); } const o = this.kid; this.kid = new Kid(look); if (o) { this.kid.pos.copy(o.pos); this.kid.yaw = o.yaw; this.kid.g.rotation.y = o.yaw; } this.look = look; this.scene.add(this.kid.g); if (this.pup) this.pup.follow = this.kid; }
  resize() {
    const w = innerWidth, h = innerHeight, a = w / h; this.pr = this.pr || Math.min(devicePixelRatio || 1, 1.75); this.renderer.setPixelRatio(this.pr); this.renderer.setSize(w, h, false);
    this.cam.aspect = a; this.cam.fov = clamp(2 * Math.atan(Math.tan(0.56) / a) * 57.3, 46, 82); this.hf = 2 * Math.atan(Math.tan(this.cam.fov / 114.6) * a); this.cam.updateProjectionMatrix();
  }
  // ---------- time ----------
  wait(s) { const end = this.time + s; return this.until(() => this.time >= end); }
  until(fn) { return new Promise(res => this.waits.push({ fn, res })); }
  loop(fn) { this.loops.add(fn); return () => this.loops.delete(fn); } // runs every frame until stopped
  tween(secs, fn, ease = true) { const t0 = this.time; return this.until(() => { const u = clamp((this.time - t0) / secs); fn(ease ? u * u * (3 - 2 * u) : u); return u >= 1; }); }
  // ---------- voice ----------
  async clip(id) { this.ui.caption(id); const d = await this.sound.play(id); await this.wait(d); }
  // says clips one after another; a newer say() cuts in and this one gives up
  async say(...ids) { const me = ++this.sp; for (const id of ids) { if (me !== this.sp) return false; await this.clip(id); if (me !== this.sp) return false; await this.wait(0.16); } this.ui.caption(''); return true; }
  hush() { this.sp++; this.sound.stopVoice(); }
  async soundOut(word, show) { // t - e - n - t ... tent
    const me = ++this.sp; let i = 0;
    for (const p of parts(word)) { if (me !== this.sp) break; show?.light(i++); await this.wait(0.05); await this.clip('ph_' + p.ph); await this.wait(0.1); }
    show?.light(-1); if (me !== this.sp) return; await this.clip('w_' + word); await this.wait(0.12);
  }
  praise() { return this.say('good_' + (1 + Math.floor(Math.random() * 5))); }
  learned(word, firstTry) { this.words.set(word, (this.words.get(word) ?? true) && firstTry); this.ui.stars(this.words.size); this.save?.(); }
  // ---------- looks ----------
  burst(p, color = '#ffe27a', n = 12, sp = 2.4) { for (let i = 0; i < n; i++) { const q = this.sparks[this.si++ % this.sparks.length]; q.s.material.color.set(color); q.s.position.copy(p); q.v.set(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)).multiplyScalar(sp); q.t = 0; q.s.visible = true; } }
  async fade(to, secs = 0.7) { const a = this.ui.fadeV; await this.tween(secs, u => this.ui.fade(lerp(a, to, u))); }
  shot(pos, look, { cut = false, k = 2.6 } = {}) { this.camMode = 'shot'; this.shotPos.copy(pos); this.shotLook.copy(look); this.camK = k; if (cut) { this.camPos.copy(pos); this.camLook.copy(look); } }
  camFollow(cut, o = {}) { this.camMode = 'follow'; this.camK = 3; this.follow = { back: 7.2, up: 4.3, ahead: 3.2, ...o }; if (cut) this.snap = true; }
  // camera that sees a row of things `width` wide, centred on c, from the side they face
  frame(c, ry, width, { up = 2.7, k = 2.4, cut = false, more = 0, lookY = 1.15 } = {}) { const d = Math.max(5.4, (width / 2 + 0.5) / Math.tan(this.hf / 2)) + more; this.shot(V(c.x + Math.sin(ry) * d, up, c.z + Math.cos(ry) * d), V(c.x, lookY, c.z), { k, cut }); }
  // ---------- tapping ----------
  target(pos, r, onTap) { const t = { pos: typeof pos === 'function' ? pos : () => pos, r, onTap }; this.targets.add(t); return () => this.targets.delete(t); }
  toScreen(p, out = {}) { tmp.copy(p).project(this.cam); out.x = (tmp.x + 1) / 2 * innerWidth; out.y = (1 - tmp.y) / 2 * innerHeight; out.ok = tmp.z < 1; return out; }
  hit(x, y) { // the nearest tappable thing under the finger (with a generous edge)
    let best = null, bd = 1; const s = {};
    for (const t of this.targets) { const p = t.pos(); this.toScreen(p, s); if (!s.ok) continue; const d = this.cam.position.distanceTo(p), px = Math.max(44, t.r / d / Math.tan(this.cam.fov / 114.6) * innerHeight / 2), q = Math.hypot(s.x - x, s.y - y) / (px * 1.12); if (q < bd) { bd = q; best = t; } }
    return best;
  }
  ground(x, y) { // where a finger touches the ground
    ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, this.cam); const d = ray.ray.direction, o = ray.ray.origin;
    let t = d.y < -0.06 ? -o.y / d.y : 1e9; const h = Math.hypot(d.x, d.z) || 1; t = Math.min(t, (this.cam.position.distanceTo(this.kid.pos) + 13) / h); return V(o.x + d.x * t, 0, o.z + d.z * t);
  }
  aim(x, y, dist) { ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, this.cam); return ray.ray.at(dist, V()); }
  // ---------- walking ----------
  zone(...z) { this.zones = z; } // each is { pts, r } or { x, z, r }
  keepIn(p) {
    let best = null; for (const z of this.zones) { const n = z.pts ? nearest(z.pts, p.x, p.z) : { x: z.x, z: z.z, d: Math.hypot(p.x - z.x, p.z - z.z) }, e = n.d - z.r; if (e <= 0) { best = null; break; } if (!best || e < best.e) best = { e, n }; }
    if (best) { const k = best.e / best.n.d; p.x += (best.n.x - p.x) * k; p.z += (best.n.z - p.z) * k; }
    for (const c of this.world.colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 1e-4; if (d < c.r) { p.x = c.x + dx / d * c.r; p.z = c.z + dz / d * c.r; } }
  }
  moveKid(dt) {
    const k = this.kid, i = this.input, ax = i.axis(); let mx = 0, mz = 0, want = 0;
    if (this.free) {
      if (i.down && !this.grab) { this.dest = this.ground(i.x, i.y); this.mark.position.set(this.dest.x, groundY(this.dest.x, this.dest.z) + 0.08, this.dest.z); this.mark.material.opacity = 0.9; }
      if (ax.x || ax.y) { this.dest = null; const f = V(this.camLook.x - this.camPos.x, 0, this.camLook.z - this.camPos.z).normalize(); mx = f.x * ax.y - f.z * ax.x; mz = f.z * ax.y + f.x * ax.x; want = 4.3; }
    }
    if (this.dest) { const dx = this.dest.x - k.pos.x, dz = this.dest.z - k.pos.z, d = Math.hypot(dx, dz); if (d < 0.22) { this.dest = null; } else { mx = dx; mz = dz; want = Math.min(this.walkSpeed || 4.3, 1 + d * 3); } }
    const L = Math.hypot(mx, mz); k.speed += ((L ? want : 0) - k.speed) * damp(9, dt);
    if (L) { const ox = k.pos.x, oz = k.pos.z, s = Math.min(L < 0.3 ? L : 99, k.speed * dt); k.pos.x += mx / L * s; k.pos.z += mz / L * s; if (this.free) { this.keepIn(k.pos); if (this.dest && Math.hypot(k.pos.x - ox, k.pos.z - oz) < s * 0.15) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 0.4) { this.dest = null; this.stuck = 0; } } else this.stuck = 0; } k.yaw = Math.atan2(mx, mz); this.idle = 0; }
    this.stepA = (this.stepA || 0) + k.speed * dt; if (this.stepA > 1.15) { this.stepA = 0; if (k.speed > 0.8) this.sound.fx('step'); }
  }
  async walk(x, z, speed = 3.6) { const f = this.free; this.free = false; this.walkSpeed = speed; this.dest = V(x, 0, z); await this.until(() => !this.dest); this.walkSpeed = 0; this.free = f; }
  async move(actor, x, z, speed) { actor.speed = speed; await this.until(() => { const dx = x - actor.pos.x, dz = z - actor.pos.z, d = Math.hypot(dx, dz), s = speed * this.dt; if (d <= s + 0.02) { actor.pos.x = x; actor.pos.z = z; return true; } actor.pos.x += dx / d * s; actor.pos.z += dz / d * s; actor.yaw = Math.atan2(dx, dz); return false; }); actor.speed = 0; }
  // walk-there goal: arrow, trail of lights, and a spoken reminder if nothing happens
  async goTo(x, z, { r = 1.9, line, route, cam = true, keep = {}, onWalk } = {}) {
    const k = this.kid; this.route = route || [[k.pos.x, k.pos.z], [x, z]]; this.goal = { x, z }; this.beacon.position.set(x, 0, z); this.beacon.visible = true; if (cam) this.camFollow(false, keep);
    this.free = true; this.idle = 0; const off = this.target(V(x, 1.4, z), 1.6, () => { this.dest = V(x, 0, z); }); const rep = this.repeat; if (line) this.repeat = () => this.say(line);
    const stop = this.loop(dt => { if (this.idle > 13 && line) { this.idle = 0; this.say(line); } onWalk?.(dt); });
    await this.until(() => Math.hypot(k.pos.x - x, k.pos.z - z) < r);
    stop(); off(); this.free = false; this.dest = null; this.beacon.visible = false; this.route = null; this.goal = null; this.repeat = rep; this.sound.fx('pop');
  }
  // ---------- read a sign ----------
  // words[0] is the one to find. at = places [{x,y,z}]. ry = the way the signs face.
  async choose({ words, at, ry = 0, style = 'board', prompt, scale = 1, keep = false, camera, stand, fast = false, tints, bob, onWrong, onRight, leave = false, width }) {
    const target = words[0], order = keep ? words.slice() : shuffle(words.slice()); let misses = 0, busy = false, done = null;
    const c = at.reduce((a, p) => ({ x: a.x + p.x / at.length, z: a.z + p.z / at.length }), { x: 0, z: 0 });
    const signs = order.map((w, i) => { const s = new Sign(w, style, { scale, tint: tints?.[i] }); s.g.position.set(at[i].x, at[i].y || 0, at[i].z); s.g.rotation.y = at[i].ry ?? ry; s.mat.emissiveIntensity = this.world.mood.sign; s.home = s.g.position.clone(); this.scene.add(s.g); return s; });
    const W = width || Math.hypot(at[0].x - at[at.length - 1].x, at[0].z - at[at.length - 1].z) + 2.1 * scale;
    if (camera) camera(); else this.frame(c, ry, W);
    if (stand) { const k = this.kid; this.walk(stand.x, stand.z).then(() => k.face(c.x, c.z)); }
    this.tween(0.5, u => signs.forEach((s, i) => { const q = clamp(u * 1.6 - i * 0.18); s.inner.scale.setScalar(Math.max(0.01, q * (1 + Math.sin(q * Math.PI) * 0.25))); })); signs.forEach((s, i) => this.wait(0.12 * i).then(() => this.sound.fx('pop')));
    const ask = () => this.say(prompt, 'w_' + target), old = this.repeat; let nudge = 0;
    this.repeat = async () => { if (busy) return; nudge = 0; await ask(); };
    const stop = this.loop(dt => { nudge += dt; bob?.(signs, this.time, dt); if (!busy && nudge > (fast ? 7 : 11)) { nudge = 0; ask(); } });
    const offs = signs.map(s => this.target(() => s.center(tmp2), 1.05 * scale * s.plate.scale.x, async () => {
      if (busy || done) return; busy = true; nudge = 0;
      if (s.word === target) {
        done = s; this.learned(target, misses === 0); s.set('right'); this.sound.fx('good'); this.burst(s.center(), '#a8ff8a', 16, 3); this.tween(0.45, u => s.g.scale.setScalar(scale * (1 + Math.sin(u * Math.PI) * 0.18))); if (!this.kid.pose || this.kid.pose === 'scared') this.kid.setPose(fast ? this.kid.pose : 'cheer');
        return;
      }
      misses++; this.words.set(target, false); this.sound.fx('bad'); const x0 = s.g.rotation.z; this.tween(0.5, u => { s.g.rotation.z = x0 + Math.sin(u * 22) * 0.07 * (1 - u); });
      await this.say(pick(['no_1', 'no_2'])); if (fast) await this.say('w_' + s.word); else await this.soundOut(s.word, s);
      await onWrong?.(s, misses);
      if (misses >= 2) { const t = signs.find(q => q.word === target); t.set('help'); await this.say('help'); await this.soundOut(target, t); }
      else if (!fast) await this.say('again');
      busy = false; nudge = 0; ask();
    }));
    this.asking = { target, signs, busy: () => busy || done };
    ask(); await this.until(() => done); this.asking = null; stop(); offs.forEach(f => f()); this.repeat = old;
    await this.wait(0.25); if (fast) await this.say('w_' + target); else { await this.soundOut(target, done); }
    await onRight?.(done); if (!fast) await this.praise();
    const clear = () => this.tween(0.4, u => signs.forEach(s => s.inner.scale.setScalar(Math.max(0.01, 1 - u)))).then(() => signs.forEach(s => s.dispose()));
    if (leave) return { sign: done, clear }; clear(); return { sign: done, clear: () => {} };
  }
  // row of n places, centred on (x, z), for signs that face ry
  row(x, z, ry, n, gap) { return Array.from({ length: n }, (_, i) => { const o = (i - (n - 1) / 2) * gap; return { x: x + Math.cos(ry) * o, z: z - Math.sin(ry) * o }; }); }
  // ---------- every frame ----------
  updateEyes(dt) {
    for (const e of this.eyes) {
      e.life -= dt; const k = this.kid.pos, d = Math.hypot(e.g.position.x - k.x, e.g.position.z - k.z);
      if (this.spook <= 0 || d < 5) e.to = 0;
      if (e.life < 0) {
        if (e.to > 0) { e.to = 0; e.life = rand(0.6, 2.2); }
        else if (this.spook > 0 && e.open < 0.05) { const a = this.heading + rand(-1.15, 1.15), R = rand(7, 14), x = k.x + Math.sin(a) * R, z = k.z + Math.cos(a) * R; if (pathDist(x, z) > 2.8 && Math.hypot(x - CAMP.x, z - CAMP.z) > 10 && Math.random() < this.spook) { e.g.position.set(x, groundY(x, z) + rand(0.5, 2.6), z); e.to = 1; e.life = rand(2.5, 6); } else e.life = 0.15; }
      }
      e.update(dt, this.cam);
    }
    for (const e of this.extraEyes) e.update(dt, this.cam);
  }
  updateCam(dt) {
    const k = this.kid.pos;
    if (this.camMode === 'follow') {
      let tx = null; if (this.route) { const n = nearest(this.route, k.x, k.z), p = along(this.route, Math.min(n.s + 7, lengthOf(this.route))); if (Math.hypot(p.x - k.x, p.z - k.z) > 2.2) tx = Math.atan2(p.x - k.x, p.z - k.z); } else if (this.kid.speed > 1) tx = this.kid.yaw;
      if (tx !== null) { const d = Math.atan2(Math.sin(tx - this.heading), Math.cos(tx - this.heading)); this.heading += d * (this.snap ? 1 : damp(1.5, dt)); }
      const s = Math.sin(this.heading), c = Math.cos(this.heading), f = this.follow, wide = this.cam.aspect < 1 ? 1.15 : 1;
      this.shotPos.set(k.x - s * f.back * wide, f.up * wide, k.z - c * f.back * wide); this.shotLook.set(k.x + s * f.ahead, 0.9, k.z + c * f.ahead); if (this.snap) { this.camPos.copy(this.shotPos); this.camLook.copy(this.shotLook); this.snap = false; }
    }
    const u = damp(this.camK, dt); this.camPos.lerp(this.shotPos, u); this.camLook.lerp(this.shotLook, u); this.cam.position.copy(this.camPos);
    if (this.shake > 0.001) { const q = this.shake; this.cam.position.x += Math.sin(this.time * 47) * q * 0.14; this.cam.position.y += Math.sin(this.time * 61) * q * 0.1; this.shake *= Math.exp(-dt * 2.4); }
    this.cam.lookAt(this.camLook);
  }
  update(dt) {
    this.dt = dt; this.time += dt; this.idle += dt; const i = this.input;
    if (!i.down) this.grab = false;
    for (const t of i.taps) { const h = this.hit(t.x, t.y); if (h) { this.grab = true; this.idle = 0; this.sound.fx('tap'); h.onTap(); } this.onTap?.(t); }
    this.moveKid(dt); for (const f of [...this.loops]) f(dt);
    const now = this.waits; this.waits = []; for (const w of now) { if (w.fn()) w.res(); else this.waits.push(w); }
    this.kid.update(dt); this.pup.update(dt); if (this.hob.g.visible) this.hob.update(dt); this.others?.forEach(o => o.update(dt)); this.updateEyes(dt);
    const w = this.world, L = w.warm, m = w.mood; w.torch.visible = true;
    if (this.kid.lamp.visible) { L.position.set(this.kid.pos.x, 1.5, this.kid.pos.z); L.intensity = 13 + Math.sin(this.time * 13) * 0.8; L.distance = 13; } else { L.position.set(CAMP.x, 1.3, CAMP.z); L.intensity = w.fireLevel * (34 + Math.sin(this.time * 11) * 4 + Math.sin(this.time * 17) * 3); L.distance = 19; }
    uClear.value += ((this.asking ? 1 : 0) - uClear.value) * damp(5, dt); w.update(dt, this.kid.pos, this.cam); this.updateCam(dt);
    for (const q of this.sparks) if (q.t < 1) { q.t += dt * 1.3; q.v.y -= dt * 3.5; q.s.position.addScaledVector(q.v, dt); q.s.material.opacity = Math.max(0, 1 - q.t); if (q.t >= 1) q.s.visible = false; }
    this.mark.material.opacity *= Math.exp(-dt * 3); this.mark.scale.setScalar(1 + (1 - this.mark.material.opacity) * 0.6);
    if (this.beacon.visible) { this.bArrow.position.y = 2.4 + Math.sin(this.time * 5) * 0.22; this.bArrow.rotation.y = this.time * 2; this.bRing.scale.setScalar(1 + Math.sin(this.time * 4) * 0.1); }
    const R = this.route, n = R && nearest(R, this.kid.pos.x, this.kid.pos.z), len = R && lengthOf(R);
    this.dots.forEach((d, j) => { if (!R) { d.visible = false; return; } const s = Math.ceil((n.s + 0.8) / 1.35) * 1.35 + j * 1.35; d.visible = s < len - 0.6; if (d.visible) { const p = along(R, s); d.position.set(p.x, 0.22 + Math.sin(this.time * 3 - j * 0.6) * 0.06, p.z); d.material.opacity = 0.55 + 0.4 * Math.sin(this.time * 4 - j * 0.7); } });
    const fd = Math.hypot(this.kid.pos.x - CAMP.x, this.kid.pos.z - CAMP.z); this.sound.mix({ birds: m.birds, night: m.night, wind: m.wind, scare: this.scare ?? m.scare, fire: w.fireLevel * clamp(1 - fd / 15) }, dt);
    i.endFrame();
  }
  render() { this.renderer.render(this.scene, this.cam); }
  start() {
    let last = performance.now(), acc = 0, n = 0, slow = 0;
    const tick = now => { requestAnimationFrame(tick); const real = Math.min(0.25, (now - last) / 1000); last = now; if (this.paused || this.manual) return;
      let d = Math.min(0.1, real) * this.speed; while (d > 0) { this.update(Math.min(0.05, d)); d -= 0.05; } this.render();
      // if the tablet is struggling, draw fewer pixels, then drop shadows
      acc += real; if (++n >= 45) { const fps = n / acc; n = acc = 0; if (fps < 32 && fps > 4) { if (++slow >= 2) { slow = 0; if (this.pr > 1) { this.pr = Math.max(1, this.pr - 0.35); this.resize(); } else if (this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = false; this.world.sun.castShadow = false; } else if (this.pr > 0.75) { this.pr = 0.75; this.resize(); } } } else slow = 0; } };
    requestAnimationFrame(tick);
  }
}

// Characters made from simple shapes: the child, Pip the pup, the Hob, small animals, and eyes in the dark.
import * as THREE from 'three';
import { Kit, MAT, V, ball, cap, clamp, cone, cyl, damp, glow, ico, lerp, rand, rng, box } from './util.js';

const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const pivot = (parent, x, y, z, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); kids.forEach(k => g.add(k)); parent.add(g); return g; };
const turn = (obj, yaw, k) => { let d = yaw - obj.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); obj.rotation.y += d * k; };

// Every actor: .g (Object3D, faces +z), .pos, walks with moveTo / step
class Actor {
  constructor() { this.g = new THREE.Group(); this.t = rand(0, 9); this.speed = 0; this.walk = 0; this.pose = ''; this.poseT = 0; this.yaw = 0; }
  get pos() { return this.g.position; }
  face(x, z) { this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z); }
  place(x, z, fx, fz) { this.g.position.set(x, this.g.position.y, z); if (fx !== undefined) { this.face(fx, fz); this.g.rotation.y = this.yaw; } return this; }
  setPose(p) { this.pose = p; this.poseT = 0; }
}

export const KIDS = {
  a: { coat: '#f2b52b', coat2: '#ffd667', hair: '#4a2c1a', skin: '#e9b58c', legs: '#35538a', boots: '#7a4325', long: true },
  b: { coat: '#2f9e8f', coat2: '#62cdb9', hair: '#1e1714', skin: '#b97a4e', legs: '#5a4632', boots: '#333a4d', long: false },
};

export class Kid extends Actor {
  constructor(look) {
    super();
    const c = KIDS[look], g = this.g;
    this.hips = new THREE.Group(); g.add(this.hips);
    const body = new Kit()
      .add(cyl(0.2, 0.27, 0.46, 14), c.coat, { pos: [0, 0.6, 0], top: c.coat2 }).add(ball(0.2, 14), c.coat2, { pos: [0, 0.82, 0], scale: [1, 0.55, 0.95] })
      .add(new THREE.TorusGeometry(0.15, 0.045, 8, 16), '#e6504a', { pos: [0, 0.87, 0], rot: [Math.PI / 2, 0, 0] })
      .add(box(0.07, 0.2, 0.04), '#e6504a', { pos: [0.08, 0.76, 0.2], rot: [-0.15, 0, 0.1] });
    for (const y of [0.5, 0.64]) body.add(ball(0.022, 6), '#fff3d0', { pos: [0, y, 0.245 - (y - 0.5) * 0.12] });
    this.body = body.mesh(); this.hips.add(this.body);
    // backpack (hidden until found)
    this.pack = new Kit().add(box(0.32, 0.36, 0.17), '#c4512f', { pos: [0, 0.68, -0.28], top: '#dd7146' }).add(box(0.24, 0.15, 0.08), '#a83f24', { pos: [0, 0.6, -0.39] })
      .add(cyl(0.07, 0.07, 0.4, 10), '#6c9bd2', { pos: [0, 0.92, -0.28], rot: [0, 0, Math.PI / 2] }).mesh(); this.pack.visible = false; this.hips.add(this.pack);
    // head
    this.head = pivot(this.hips, 0, 0.9, 0);
    const h = new Kit().add(ball(0.27, 18), c.skin, { pos: [0, 0.22, 0], scale: [1, 0.94, 0.96] }).add(ball(0.035, 8), c.skin, { pos: [0, 0.19, 0.265] });
    for (const s of [-1, 1]) h.add(ball(0.05, 8), c.skin, { pos: [s * 0.265, 0.2, 0] }).add(ball(0.045, 8), '#f08a7a', { pos: [s * 0.15, 0.135, 0.205], scale: [1, 0.7, 0.4] });
    h.add(ball(0.29, 16), c.hair, { pos: [0, 0.27, -0.045], scale: [1.02, 0.95, 0.98] });
    for (const [x, r] of [[-0.14, 0.4], [0, 0.1], [0.14, -0.3]]) h.add(ball(0.11, 8), c.hair, { pos: [x, 0.42, 0.16], scale: [1, 0.55, 0.8], rot: [0.5, 0, r] });
    if (c.long) for (const s of [-1, 1]) h.add(ball(0.11, 10), c.hair, { pos: [s * 0.3, 0.1, -0.08], scale: [0.8, 1.5, 0.8], rot: [0, 0, s * 0.25] }).add(ball(0.05, 8), '#e6504a', { pos: [s * 0.27, 0.24, -0.06] });
    this.head.add(h.mesh());
    this.eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(ball(0.036, 10), basic('#22160f')); e.position.set(s * 0.1, 0.215, 0.24); e.scale.set(0.9, 1.25, 0.5); const w = new THREE.Mesh(ball(0.011, 6), basic('#fff')); w.position.set(0.012, 0.014, 0.034); e.add(w); this.head.add(e); this.eyes.push(e); }
    this.mouth = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.011, 6, 12, Math.PI), basic('#8a3527')); this.mouth.rotation.z = Math.PI; this.mouth.position.set(0, 0.125, 0.252); this.head.add(this.mouth);
    this.cap = makeCap(); this.cap.position.set(0, 0.36, 0.0); this.head.add(this.cap);
    // limbs
    const leg = s => pivot(this.hips, s * 0.11, 0.42, 0, new Kit().add(cap(0.075, 0.2), c.legs, { pos: [0, -0.15, 0] }).add(ball(0.095, 10), c.boots, { pos: [0, -0.345, 0.03], scale: [0.95, 0.75, 1.35] }).mesh());
    const arm = s => pivot(this.hips, s * 0.225, 0.8, 0, new Kit().add(cap(0.062, 0.2), c.coat, { pos: [0, -0.14, 0], top: c.coat2 }).add(ball(0.065, 10), c.skin, { pos: [0, -0.315, 0] }).mesh());
    this.legs = [leg(-1), leg(1)]; this.arms = [arm(-1), arm(1)];
    this.lamp = new THREE.Group(); // lantern in the right hand
    this.lamp.add(new Kit().add(cyl(0.07, 0.08, 0.03), '#3c3c44', { pos: [0, -0.1, 0] }).add(cone(0.08, 0.06, 8), '#3c3c44', { pos: [0, 0.09, 0] }).mesh());
    this.lamp.add(new THREE.Mesh(cyl(0.05, 0.055, 0.14, 8), basic('#ffe9a0'))); this.lampGlow = glow('#ffb54a', 1.5, 0.75); this.lamp.add(this.lampGlow);
    this.lamp.position.set(0.02, -0.46, 0.05); this.lamp.visible = false; this.arms[1].add(this.lamp);
  }
  update(dt) {
    this.t += dt; this.poseT += dt;
    turn(this.g, this.yaw, damp(10, dt));
    const v = clamp(this.speed / 4, 0, 1.6); this.walk += dt * (3 + this.speed * 2.1);
    const sw = Math.sin(this.walk) * Math.min(1, v * 1.3) * 0.85, breathe = Math.sin(this.t * 2.2) * 0.012;
    let armL = -sw, armR = sw, armZ = 0.12 + breathe * 2, y = Math.abs(Math.cos(this.walk)) * 0.07 * Math.min(1, v), lean = v * 0.12, headX = 0, headY = Math.sin(this.t * 0.6) * 0.12 * (1 - Math.min(1, v)), legs = sw, sy = 1 + breathe;
    const p = this.pose, pt = this.poseT;
    if (p === 'cheer') { armL = armR = -2.8 + Math.sin(pt * 16) * 0.25; armZ = 0.35; y = Math.abs(Math.sin(pt * 7)) * 0.28; headX = -0.15; if (pt > 1.3) this.pose = ''; }
    else if (p === 'scared') { armL = armR = -2.2; armZ = -0.35; headX = 0.2; y = Math.sin(pt * 50) * 0.008; lean = -0.08; }
    else if (p === 'crouch') { sy = 0.72; lean = 0.35; armL = armR = -0.9; }
    else if (p === 'sit') { y = -0.3; legs = 0; lean = 0; armL = armR = -0.7; }
    else if (p === 'hammer') { armR = -1.9 + Math.sin(Math.min(1, pt * 5) * Math.PI) * 1.7; lean = 0.25; }
    else if (p === 'rub') { armL = -1.1 + Math.sin(pt * 30) * 0.25; armR = -1.1 - Math.sin(pt * 30) * 0.25; armZ = -0.25; lean = 0.3; }
    else if (p === 'torch') { armR = -1.45; headX = -0.05; }
    else if (p === 'reach') { armL = armR = -1.5; armZ = -0.1; }
    else if (p === 'wave') { armR = -2.9; this.arms[1].rotation.z = Math.sin(pt * 9) * 0.4; armZ = 0.2; }
    else if (p === 'run') { lean = 0.28; armL = -sw * 1.5; armR = sw * 1.5; }
    if (this.lamp.visible && !p) { armR = -0.75; }
    const k = damp(16, dt);
    this.hips.position.y += (y - this.hips.position.y) * k; this.hips.rotation.x += (lean - this.hips.rotation.x) * k; this.hips.scale.y += (sy - this.hips.scale.y) * k;
    const legs2 = p === 'sit' ? [-1.5, -1.5] : [legs, -legs];
    this.legs.forEach((l, i) => { l.rotation.x += (legs2[i] - l.rotation.x) * k; });
    this.arms[0].rotation.x += (armL - this.arms[0].rotation.x) * k; this.arms[1].rotation.x += (armR - this.arms[1].rotation.x) * k;
    this.arms[0].rotation.z += (-armZ - this.arms[0].rotation.z) * k; if (p !== 'wave') this.arms[1].rotation.z += (armZ - this.arms[1].rotation.z) * k;
    this.head.rotation.x += (headX - this.head.rotation.x) * k; this.head.rotation.y += (headY - this.head.rotation.y) * k;
    const bl = (this.t % 3.7) < 0.12 ? 0.12 : p === 'scared' ? 1.6 : 1.25; this.eyes.forEach(e => { e.scale.y = bl; });
    const sad = p === 'scared' || p === 'crouch'; this.mouth.rotation.z = sad ? 0 : Math.PI; this.mouth.position.y = sad ? 0.1 : 0.125;
    this.lamp.rotation.x = -this.arms[1].rotation.x - this.hips.rotation.x; this.lampGlow.material.opacity = 0.7 + Math.sin(this.t * 13) * 0.06;
  }
}
export function makeCap() {
  const g = new Kit().add(new THREE.SphereGeometry(0.285, 18, 8, 0, 7, 0, Math.PI / 2), '#c62828', { scale: [1.03, 0.85, 1.05], top: '#f04b42' })
    .add(cyl(0.2, 0.21, 0.03, 16), '#c62828', { pos: [0, 0.02, 0.22], scale: [1, 1, 1.15] }).add(ball(0.035, 8), '#fff3d0', { pos: [0, 0.245, 0] }).mesh();
  return g;
}

export class Pup extends Actor {
  constructor() {
    super(); const O = '#d98a43', L = '#f7e3c4', D = '#8f4f24';
    this.b = new THREE.Group(); this.g.add(this.b);
    this.b.add(new Kit().add(cap(0.135, 0.26, 12), O, { pos: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0] }).add(ball(0.125, 12), L, { pos: [0, 0.26, 0.15], scale: [0.95, 0.95, 0.9] })
      .add(new THREE.TorusGeometry(0.12, 0.025, 6, 14), '#3a7bd5', { pos: [0, 0.4, 0.2], rot: [0.9, 0, 0] }).add(ball(0.03, 8), '#ffd44d', { pos: [0, 0.3, 0.3] }).mesh());
    this.head = pivot(this.b, 0, 0.5, 0.24, new Kit().add(ball(0.165, 14), O, { scale: [1, 0.95, 0.95] }).add(ball(0.085, 10), L, { pos: [0, -0.045, 0.14], scale: [1, 0.8, 1.1] }).add(ball(0.033, 8), '#2a1a14', { pos: [0, -0.01, 0.235] })
      .add(ball(0.07, 8), L, { pos: [0, 0.08, 0.12], scale: [0.5, 1, 0.6] }).mesh());
    for (const s of [-1, 1]) { const e = new THREE.Mesh(ball(0.024, 8), basic('#22160f')); e.position.set(s * 0.07, 0.035, 0.143); this.head.add(e); }
    this.ears = [-1, 1].map(s => pivot(this.head, s * 0.13, 0.1, -0.01, new Kit().add(ball(0.075, 8), D, { pos: [s * 0.02, -0.08, 0], scale: [0.6, 1.4, 0.9] }).mesh()));
    this.tail = pivot(this.b, 0, 0.38, -0.24, new Kit().add(cap(0.035, 0.16, 8), O, { pos: [0, 0.1, -0.03], rot: [-0.3, 0, 0], top: L }).mesh());
    this.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => pivot(this.b, x * 0.075, 0.22, z * 0.14, new Kit().add(cap(0.04, 0.11, 8), O, { pos: [0, -0.1, 0] }).add(ball(0.045, 8), L, { pos: [0, -0.185, 0.012], scale: [1, 0.7, 1.2] }).mesh()));
    this.follow = null; this.off = V(0.9, 0, -0.3); this.g.scale.setScalar(1.15);
  }
  update(dt, game) {
    this.t += dt;
    if (this.follow) {
      const f = this.follow, s = Math.sin(f.g.rotation.y), c = Math.cos(f.g.rotation.y), tx = f.pos.x + c * this.off.x + s * this.off.z, tz = f.pos.z - s * this.off.x + c * this.off.z;
      const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz), want = d > 0.35 ? Math.min(6.5, d * 3) : 0;
      this.speed += (want - this.speed) * damp(8, dt);
      if (d > 0.05) { this.pos.x += dx / d * Math.min(d, this.speed * dt); this.pos.z += dz / d * Math.min(d, this.speed * dt); }
      this.yaw = this.speed > 0.6 ? Math.atan2(dx, dz) : f.g.rotation.y;
    }
    turn(this.g, this.yaw, damp(9, dt)); this.walk += dt * (4 + this.speed * 3.4);
    const v = clamp(this.speed / 3), sw = Math.sin(this.walk) * 0.8 * v, scared = this.pose === 'scared', sit = this.pose === 'sit' || scared;
    this.legs.forEach((l, i) => { l.rotation.x = (i === 0 || i === 3 ? sw : -sw) + (sit && i > 1 ? -1.1 : 0); });
    this.b.position.y = Math.abs(Math.sin(this.walk)) * 0.06 * v + (this.pose === 'cheer' ? Math.abs(Math.sin(this.t * 8)) * 0.2 : 0); this.b.rotation.x += ((sit ? -0.35 : 0) - this.b.rotation.x) * damp(8, dt);
    this.tail.rotation.z = scared ? 0 : Math.sin(this.t * 14) * 0.6; this.tail.rotation.x = scared ? -2 : 0;
    this.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (0.15 + Math.abs(Math.sin(this.walk)) * 0.4 * v) * (scared ? -0.5 : 1); });
    this.head.rotation.x = sit ? 0.3 : Math.sin(this.t * 1.3) * 0.06; this.head.rotation.z = Math.sin(this.t * 0.7) * 0.1; this.head.position.x = scared ? Math.sin(this.t * 40) * 0.006 : 0;
  }
}

// The Hob: big, shaggy, mossy. Scary eyes at night, kind eyes in the morning.
export class Hob extends Actor {
  constructor() {
    super(); const r = rng(7), g = this.g;
    this.b = new THREE.Group(); g.add(this.b);
    const k = new Kit().add(ball(1, 18), '#2c3320', { pos: [0, 1.75, 0], scale: [0.98, 1.45, 0.85], top: '#4d5b30' });
    // shaggy coat: rows of drooping tufts
    for (let row = 0; row < 11; row++) {
      const y = 0.55 + row * 0.25, u = (y - 1.75) / 1.45, R = Math.sqrt(Math.max(0.03, 1 - u * u)), n = Math.round(9 + R * 13);
      for (let i = 0; i < n; i++) {
        const a = (i + (row % 2) / 2 + r() * 0.4) / n * Math.PI * 2, fx = Math.sin(a), fz = Math.cos(a);
        if (fz > 0.72 && y > 1.95 && y < 2.85) continue; // leave the face clear
        const s = 0.8 + r() * 0.5;
        k.add(cone(0.17 * s, 0.62 * s, 5), ['#38421f', '#46552a', '#2f3a22', '#5a6a33'][Math.floor(r() * 4)], { pos: [fx * R * 1.0, y - 0.1, fz * R * 0.88], rot: [Math.PI - fz * 0.45, 0, fx * 0.45], top: '#1f2614', jit: 0.2, flat: true });
      }
    }
    for (let i = 0; i < 9; i++) { const a = Math.PI + (r() - 0.5) * 2.6, y = 1.6 + r() * 1.3, R = Math.sqrt(Math.max(0, 1 - ((y - 1.75) / 1.45) ** 2)); k.add(cyl(0.03, 0.04, 0.16, 6), '#efe3c8', { pos: [Math.sin(a) * R, y + 0.1, Math.cos(a) * R * 0.9] }).add(new THREE.SphereGeometry(0.11, 8, 4, 0, 7, 0, 1.6), '#c8553a', { pos: [Math.sin(a) * R, y + 0.16, Math.cos(a) * R * 0.9] }); }
    // twig horns
    for (const s of [-1, 1]) { k.add(cyl(0.05, 0.085, 0.8, 6), '#5a4330', { pos: [s * 0.48, 3.4, 0], rot: [0, 0, -s * 0.45] }).add(cyl(0.025, 0.045, 0.45, 5), '#6b5039', { pos: [s * 0.79, 3.65, 0.05], rot: [0.2, 0, -s * 1.15] }).add(cyl(0.02, 0.04, 0.4, 5), '#6b5039', { pos: [s * 0.58, 3.85, -0.05], rot: [-0.3, 0, s * 0.2] }).add(ball(0.1, 6), '#6f9a3c', { pos: [s * 0.98, 3.75, 0.1], scale: [1.4, 0.3, 0.8] }); }
    this.b.add(k.mesh());
    // face
    this.mug = pivot(this.b, 0, 2.42, 0.72);
    this.mug.add(new Kit().add(ball(0.6, 16), '#1b2013', { scale: [1.12, 0.78, 0.34], pos: [0, 0, -0.06] }).mesh(MAT, false));
    this.eyeM = basic('#ffc72e', { fog: false }); this.eyes = [-1, 1].map(s => {
      const e = pivot(this.mug, s * 0.28, 0.1, 0.12), w = new THREE.Mesh(ball(0.21, 18), this.eyeM); w.scale.z = 0.5; e.add(w);
      e.pupil = new THREE.Mesh(ball(0.085, 12), basic('#120a04')); e.pupil.position.z = 0.085; e.pupil.scale.z = 0.4; e.add(e.pupil);
      e.shine = new THREE.Mesh(ball(0.03, 8), basic('#fff')); e.shine.position.set(0.04, 0.05, 0.125); e.add(e.shine);
      e.glow = glow('#ff9d1e', 1.5, 0.55); e.glow.position.z = 0.2; e.add(e.glow);
      e.lid = new THREE.Mesh(new THREE.SphereGeometry(0.228, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#3f4c26', side: THREE.DoubleSide })); e.lid.scale.z = 0.62; e.add(e.lid);
      return e;
    });
    this.mouth = pivot(this.mug, 0, -0.34, 0.16);
    this.jaw = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), basic('#3a0f0c')); this.mouth.add(this.jaw);
    this.teeth = new THREE.Group(); for (const [x, y, s] of [[-0.12, 0.13, 1], [0, 0.17, 1], [0.12, 0.13, 1], [-0.07, -0.15, -1], [0.07, -0.15, -1]]) { const t = new THREE.Mesh(cone(0.04, 0.12, 5), basic('#f4ead0')); t.position.set(x, y, 0.02); t.rotation.z = s > 0 ? Math.PI : 0; this.teeth.add(t); } this.mouth.add(this.teeth);
    this.smile = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.028, 6, 18, Math.PI), basic('#e9d9a8')); this.smile.rotation.z = Math.PI; this.smile.position.set(0, 0.12, 0.04); this.mouth.add(this.smile);
    // long arms, big hands, stumpy legs
    const arm = s => { const a = pivot(this.b, s * 0.86, 2.2, 0.1); const q = new Kit().add(cyl(0.13, 0.17, 1.5, 8), '#3b4723', { pos: [0, -0.7, 0], top: '#4d5b30' });
      for (let i = 0; i < 12; i++) q.add(cone(0.11, 0.42, 5), i % 2 ? '#46552a' : '#333e1f', { pos: [Math.sin(i * 2.4) * 0.12, -0.2 - i * 0.1, Math.cos(i * 2.4) * 0.12], rot: [Math.PI - Math.cos(i * 2.4) * 0.35, 0, Math.sin(i * 2.4) * 0.35], flat: true });
      q.add(ball(0.22, 10), '#4a3b2a', { pos: [0, -1.55, 0.03], scale: [1, 0.9, 0.7] }); for (let i = -1; i <= 1; i++) q.add(cap(0.06, 0.2, 8), '#5a4834', { pos: [i * 0.13, -1.8, 0.06], rot: [0.15, 0, i * 0.18] }).add(cone(0.045, 0.14, 6), '#d9ccaa', { pos: [i * 0.165, -1.99, 0.08], rot: [Math.PI, 0, 0] });
      a.add(q.mesh()); return a; };
    this.arms = [arm(-1), arm(1)];
    this.legs = [-1, 1].map(s => pivot(this.b, s * 0.42, 0.62, 0, new Kit().add(cyl(0.24, 0.28, 0.5, 8), '#333e1f', { pos: [0, -0.25, 0] }).add(ball(0.32, 10), '#4a3b2a', { pos: [0, -0.48, 0.12], scale: [1, 0.5, 1.35] }).mesh()));
    this.lid = 0; this.lidTo = 0; this.open = 0; this.openTo = 0; this.kind = false; this.look = V(0, 0, 0); this.setKind(false);
  }
  setKind(on) {
    this.kind = on; this.smile.visible = on; this.teeth.visible = !on; this.jaw.visible = !on; this.eyeM.color.set(on ? '#fff6da' : '#ffc72e');
    this.eyes.forEach(e => { e.glow.material.opacity = on ? 0 : 0.5; e.pupil.scale.set(on ? 1.5 : 0.8, on ? 1.5 : 1.15, 0.4); e.pupil.position.z = on ? 0.072 : 0.085; e.shine.visible = on; });
  }
  shut(v) { this.lidTo = v; }     // 0 open .. 1 shut
  mouthOpen(v) { this.openTo = v; }
  eyeWorld(i, v = V()) { return this.eyes[i].getWorldPosition(v); }
  update(dt) {
    this.t += dt; this.poseT += dt; turn(this.g, this.yaw, damp(5, dt)); this.walk += dt * (1.2 + this.speed * 1.35);
    const v = clamp(this.speed / 3), s = Math.sin(this.walk), sw = s * 0.75 * Math.min(1, v * 1.4), k = damp(9, dt), p = this.pose;
    let al = sw * 0.8, ar = -sw * 0.8, az = 0.18 + Math.sin(this.t * 1.3) * 0.03, y = Math.abs(s) * 0.12 * v, lean = v * 0.14, roll = s * 0.07 * v;
    if (p === 'reach') { al = ar = -1.35 + Math.sin(this.t * 2.2) * 0.12; lean = 0.2; } // arms out, as in a chase
    else if (p === 'roar') { al = ar = -2.5 + Math.sin(this.t * 22) * 0.06; az = 0.6; lean = -0.12; }
    else if (p === 'sit') { y = -0.5; al = ar = -0.35; }
    else if (p === 'give') { ar = -1.25; lean = 0.18; }
    else if (p === 'wave') { ar = -2.7; az = 0.3 + Math.sin(this.t * 7) * 0.25; }
    else if (p === 'happy') { y = Math.abs(Math.sin(this.poseT * 6)) * 0.25; al = ar = -0.6 + Math.sin(this.poseT * 12) * 0.2; az = 0.5; }
    else if (p === 'peek') { lean = 0.45; y = -0.9; al = ar = -0.4; }
    this.b.position.y += (y - this.b.position.y) * k; this.b.rotation.x += (lean - this.b.rotation.x) * k; this.b.rotation.z += (roll - this.b.rotation.z) * k; this.b.scale.y = 1 + Math.sin(this.t * 1.7) * 0.012;
    this.legs[0].rotation.x = -sw; this.legs[1].rotation.x = sw;
    this.arms[0].rotation.x += (al - this.arms[0].rotation.x) * k; this.arms[1].rotation.x += (ar - this.arms[1].rotation.x) * k; this.arms[0].rotation.z += (-az - this.arms[0].rotation.z) * k; this.arms[1].rotation.z += (az - this.arms[1].rotation.z) * k;
    this.lid += (this.lidTo - this.lid) * damp(14, dt); this.open += (this.openTo - this.open) * damp(10, dt);
    const blink = this.lidTo < 0.1 && (this.t % 4.3) < 0.14 ? 1 : this.lid;
    this.eyes.forEach((e, i) => { e.lid.rotation.x = lerp(-1.75, 0.55, blink) + (this.kind ? 0.25 : 0.3); e.lid.rotation.z = this.kind ? 0 : (i ? -0.28 : 0.28); e.glow.material.opacity = this.kind ? 0 : 0.5 * (1 - blink); e.pupil.visible = blink < 0.8; e.pupil.position.x = Math.sin(this.t * 0.9) * 0.03; e.shine.visible = this.kind && blink < 0.6; });
    this.jaw.scale.set(1, 0.12 + this.open * 1.05, 1); this.teeth.scale.y = Math.max(0.05, this.open); this.teeth.visible = !this.kind && this.open > 0.12;
  }
}

// ---- little animals for the torch game ----
export function critter(kind) {
  const g = new THREE.Group(); let m, ey, es = 0.05, ew = 0.1, ez;
  if (kind === 'owl') { m = new Kit().add(ball(0.3, 12), '#8a6238', { pos: [0, 0.34, 0], scale: [0.95, 1.2, 0.85], top: '#a87c4c' }).add(ball(0.2, 10), '#ecd9b4', { pos: [0, 0.28, 0.13], scale: [0.9, 1.15, 0.6] }).add(ball(0.13, 10), '#ecd9b4', { pos: [-0.11, 0.52, 0.16], scale: [1, 1, 0.5] }).add(ball(0.13, 10), '#ecd9b4', { pos: [0.11, 0.52, 0.16], scale: [1, 1, 0.5] }).add(cone(0.04, 0.1, 5), '#f0a52e', { pos: [0, 0.45, 0.27], rot: [2.4, 0, 0] }).add(cone(0.07, 0.16, 5), '#6e4c2a', { pos: [-0.17, 0.74, 0.02], rot: [0, 0, 0.35] }).add(cone(0.07, 0.16, 5), '#6e4c2a', { pos: [0.17, 0.74, 0.02], rot: [0, 0, -0.35] }); ey = 0.53; es = 0.07; ew = 0.11; ez = 0.22; }
  else if (kind === 'rabbit') { m = new Kit().add(ball(0.24, 12), '#b9a68d', { pos: [0, 0.24, -0.08], scale: [0.95, 1, 1.15] }).add(ball(0.17, 12), '#cbb89e', { pos: [0, 0.46, 0.12] }).add(cap(0.05, 0.26, 8), '#b9a68d', { pos: [-0.07, 0.76, 0.06], rot: [-0.15, 0, 0.12], top: '#e8b8a8' }).add(cap(0.05, 0.26, 8), '#b9a68d', { pos: [0.08, 0.74, 0.06], rot: [-0.15, 0, -0.25], top: '#e8b8a8' }).add(ball(0.025, 6), '#e07a7a', { pos: [0, 0.45, 0.285] }).add(ball(0.09, 8), '#fff', { pos: [0, 0.2, -0.36] }); ey = 0.5; ew = 0.085; ez = 0.25; es = 0.04; }
  else { m = new Kit().add(ball(0.24, 12), '#5fae3c', { pos: [0, 0.18, 0], scale: [1.1, 0.75, 1], top: '#83cf55' }).add(ball(0.08, 8), '#83cf55', { pos: [-0.12, 0.36, 0.1] }).add(ball(0.08, 8), '#83cf55', { pos: [0.12, 0.36, 0.1] }).add(ball(0.12, 8), '#4c9330', { pos: [-0.24, 0.1, -0.05], scale: [0.7, 0.6, 1.3] }).add(ball(0.12, 8), '#4c9330', { pos: [0.24, 0.1, -0.05], scale: [0.7, 0.6, 1.3] }); ey = 0.38; ew = 0.12; ez = 0.16; es = 0.055; }
  g.add(m.mesh());
  for (const s of [-1, 1]) { const e = new THREE.Mesh(ball(es, 10), basic('#1a0f08')); e.position.set(s * ew, ey, ez); g.add(e); const w = new THREE.Mesh(ball(es * 0.35, 6), basic('#fff')); w.position.set(s * ew + es * 0.3, ey + es * 0.35, ez + es * 0.8); g.add(w); }
  g.eyeY = ey; return g;
}

// A pair of glowing eyes with no body. open: 0..1
export class Eyes {
  constructor(color = '#ffe27a', size = 0.09, gap = 0.26, front = false) { // front: seen through leaves
    this.g = new THREE.Group(); this.open = 0; this.to = 0; this.t = rand(0, 5); this.size = size;
    this.parts = [-1, 1].map(s => { const e = new THREE.Group(); e.position.x = s * gap / 2; const m = new THREE.Mesh(new THREE.CircleGeometry(size, 16), basic(color, { fog: false })); const p = new THREE.Mesh(new THREE.CircleGeometry(size * 0.4, 12), basic('#0a0603', { fog: false })); p.position.z = 0.01; p.scale.x = 0.55; e.add(m, p); const gl = glow(color, size * 6, 0.35); e.add(gl); e.gl = gl; if (front) e.traverse(o => { if (o.material) { o.material.depthTest = false; o.renderOrder = o === p ? 12 : 11; } }); this.g.add(e); return e; });
    this.g.visible = false;
  }
  update(dt, cam) {
    this.t += dt; this.open += (this.to - this.open) * damp(9, dt);
    const b = (this.t % 3.1) < 0.13 ? 0.05 : 1, o = this.open * b; this.g.visible = this.open > 0.03; this.g.quaternion.copy(cam.quaternion);
    this.parts.forEach(e => { e.scale.y = Math.max(0.03, o); e.gl.material.opacity = 0.35 * o; });
  }
}

// Small helpers: maths, noise, polylines, and a "Kit" that glues coloured shapes into one mesh.
import * as THREE from 'three';

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const damp = (k, dt) => 1 - Math.exp(-k * dt);
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v) * 2 - 1;
}

// ---- polylines: arrays of [x, z] ----
export function nearest(pts, x, z) { // { d, x, z, s } closest point and how far along it is
  let best = { d: 1e9 }, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1e-6;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (L * L)), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, x: px, z: pz, s: acc + L * t };
    acc += L;
  }
  return best;
}
export function lengthOf(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; }
export function along(pts, s) { // { x, z, dx, dz } at distance s
  s = Math.max(0, s);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
    if (s <= L || i === pts.length - 2) { const t = s / L; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / L, dz: (bz - az) / L }; }
    s -= L;
  }
}
export function smoothLine(pts, n = 8) { // rounded version of a polyline
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1])), false, 'centripetal');
  return c.getPoints((pts.length - 1) * n).map(p => [p.x, p.z]);
}

// ---- mesh building ----
const C1 = new THREE.Color(), C2 = new THREE.Color(), C3 = new THREE.Color();
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; }
  // color at the bottom, top (optional) at the top of the shape; jit = random face shading; flat = faceted look
  add(geo, color, { pos = [0, 0, 0], rot = [0, 0, 0], scale = 1, top = null, jit = 0, flat = false, bump = 0 } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    const a = g.attributes.position;
    if (bump) for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + noise(x * 2.3 + y * 1.7 + 9, z * 2.3 - y * 2.1 + 4) * bump;
      a.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, cols = [];
    C1.set(color); C2.set(top || color);
    let sh = 1;
    for (let i = 0; i < a.count; i++) {
      if (i % 3 === 0) sh = 1 + (Math.random() - 0.5) * jit;
      C3.copy(C1).lerp(C2, (a.getY(i) - y0) / (y1 - y0 || 1)).multiplyScalar(sh);
      cols.push(C3.r, C3.g, C3.b);
    }
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    g.applyMatrix4(new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(...s)));
    if (flat || bump) g.computeVertexNormals();
    this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array); this.c.push(...cols);
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
  mesh(mat = MAT, shadow = true) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export const cyl = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);
export const ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.max(6, Math.round(n * 0.7)));
export const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
export const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cap = (r, l, n = 10) => new THREE.CapsuleGeometry(r, l, 4, n);

export function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
let GT; export const glowTex = () => (GT ||= glowTexture());
export function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size); return s;
}

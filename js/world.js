// The forest: ground, trees, sky, light moods, and the set pieces (camp, pond, stones, hollow log, den, road).
import * as THREE from 'three';
import { along, Kit, MAT, V, ball, box, cap, clamp, cone, cyl, damp, glow, glowTex, ico, lerp, nearest, noise, rand, rng, smooth, smoothLine } from './util.js';

// x is right, -z is "ahead" from the start
export const CAMP = { x: 10, z: -48, r: 11 }, POND = { x: 28, z: -51, r: 6.5 }, DEN = { x: -40, z: -105 }, HIDE = { x: -27, z: -110 }, STONES = { x: -13, z: -65 }, HOBSEAT = { x: -27.4, z: -74.5 };
export const LINES2D = {
  main: smoothLine([[0, 8], [0, 0], [0, -14], [2, -28], [7, -38], [10, -48]]),
  bog: smoothLine([[2, -28], [-4, -32], [-9, -37]]),
  pond: [[10, -48], [20.5, -50]],
  night: smoothLine([[10, -48], [0, -57], [-13, -65], [-23, -76], [-31, -90], [-37, -101]]),
  chase: smoothLine([[-37, -101], [-27, -110], [-8, -114], [8, -108], [18, -94], [20, -78], [15, -62], [10, -50]]),
  home: smoothLine([[10, -48], [21, -39], [34, -31], [46, -27], [57, -25]]),
};
const ALL = Object.values(LINES2D);
export const pathDist = (x, z) => Math.min(...ALL.map(l => nearest(l, x, z).d));
const pondD = (x, z) => Math.hypot(x - POND.x, z - POND.z);
const openD = (x, z) => Math.min(pathDist(x, z) - 2.6, Math.hypot(x - CAMP.x, z - CAMP.z) - CAMP.r, pondD(x, z) - POND.r - 0.5, Math.hypot(x - HIDE.x, z - HIDE.z) - 6, Math.hypot(x - DEN.x, z - DEN.z) - 4.5, Math.hypot(x - HOBSEAT.x, z - HOBSEAT.z) - 2.6, Math.hypot(x - 2, z + 31) - 5, Math.hypot(x - 10, z + 60.6) - 3, x > 55 ? -1 : 99);
export function groundY(x, z) {
  const d = openD(x, z); let y = smooth(0.5, 12, d) * (1.6 + noise(x * 0.09, z * 0.09) * 2.2) + noise(x * 0.35, z * 0.35) * 0.1 * smooth(-1, 2, d);
  const p = pondD(x, z); if (p < POND.r + 1) y -= smooth(POND.r + 1, POND.r - 2.5, p) * 1.1;
  return y;
}

export const MOODS = {
  day:   { top: '#5fa4dc', hor: '#d9ecd2', fog: '#bcd9bd', fd: 0.02, sun: '#ffe9bd', si: 2.6, sp: [14, 22, 10], hs: '#d8ecff', hg: '#6d7a45', hi: 1.9, stars: 0, moon: 0, birds: 1, night: 0, wind: 0.25, scare: 0, sign: 0.5, flies: 0 },
  late:  { top: '#5a8ac4', hor: '#ffd596', fog: '#e2c592', fd: 0.019, sun: '#ffc27a', si: 2.7, sp: [18, 13, 8], hs: '#ffe2ba', hg: '#75633a', hi: 1.8, stars: 0, moon: 0, birds: 0.9, night: 0, wind: 0.25, scare: 0, sign: 0.5, flies: 0 },
  dusk:  { top: '#3f3f7e', hor: '#f08a5f', fog: '#a8667a', fd: 0.023, sun: '#ff8c55', si: 1.5, sp: [20, 7, 4], hs: '#b59ad0', hg: '#4c3a3c', hi: 1.35, stars: 0.25, moon: 0, birds: 0.35, night: 0.4, wind: 0.3, scare: 0, sign: 0.5, flies: 0.6 },
  night: { top: '#0b1338', hor: '#22335f', fog: '#15213f', fd: 0.034, sun: '#9db6f5', si: 0.62, sp: [-12, 20, -10], hs: '#5a73b8', hg: '#222a3e', hi: 1.0, stars: 1, moon: 1, birds: 0, night: 1, wind: 0.35, scare: 0.25, sign: 0.75, flies: 1 },
  deep:  { top: '#070c22', hor: '#172544', fog: '#101a30', fd: 0.048, sun: '#86a5ee', si: 0.5, sp: [-12, 20, -10], hs: '#4a64a8', hg: '#1a2133', hi: 0.85, stars: 0.8, moon: 1, birds: 0, night: 0.6, wind: 0.7, scare: 0.75, sign: 0.75, flies: 0.4 },
  dawn:  { top: '#5c79b8', hor: '#ffc7a0', fog: '#e3b6a4', fd: 0.022, sun: '#ffc08a', si: 2.1, sp: [20, 9, -6], hs: '#e5cfe0', hg: '#655246', hi: 1.6, stars: 0.1, moon: 0, birds: 0.7, night: 0.1, wind: 0.2, scare: 0, sign: 0.5, flies: 0 },
  morning: { top: '#58aaea', hor: '#fdf0c4', fog: '#d3e7c4', fd: 0.017, sun: '#fff0c4', si: 2.9, sp: [16, 20, -8], hs: '#e2f2ff', hg: '#74824a', hi: 2.0, stars: 0, moon: 0, birds: 1, night: 0, wind: 0.2, scare: 0, sign: 0.5, flies: 0 },
};
const COLS = ['top', 'hor', 'fog', 'sun', 'hs', 'hg'];

// Shared plant material: gentle sway, and it melts away when it is right in front of the camera.
const uTime = { value: 0 };
export const uClear = { value: 0 }; // 1 while there are signs to read, so leaves never cover a word
function plantMat(sway) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: sway > 0.1 ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = uTime; s.uniforms.uClear = uClear;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3]); transformed.x += sin(uTime*1.1 + ip.x*.7 + ip.z*.5) * max(0., position.y) * ${sway.toFixed(3)};`);
    s.fragmentShader = 'uniform float uClear;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float vz = vViewPosition.z; float lim = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715)))); if (vz < 6.5 + uClear && lim > smoothstep(3.2 + 3.2 * uClear, 6.5 + uClear, vz)) discard; }`);
  };
  return m;
}

export class World {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.props = {}; this.colliders = [];
    this.sky(); this.lights(); this.ground(); this.plants(); this.camp(); this.pond(); this.nightThings(); this.road(); this.flies();
    this.mood = {}; this.to = null; this.setMood('day', 0); this.fireLevel = 0; this.lampOn = 0;
  }
  // ---- sky and light ----
  sky() {
    this.skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'uniform vec3 top, hor; varying vec3 p; void main(){ float h = clamp(normalize(p).y*1.5, 0., 1.); gl_FragColor = vec4(mix(hor, top, pow(h,.6)), 1.);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }' }));
    this.dome.renderOrder = -10; this.scene.add(this.dome);
    const r = rng(3), p = []; for (let i = 0; i < 500; i++) { const a = r() * 7, y = 0.12 + r() * 0.88, q = Math.sqrt(1 - y * y); p.push(Math.cos(a) * q * 140, y * 140, Math.sin(a) * q * 140); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fff', size: 2.2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); this.dome.add(this.stars);
    this.moon = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CircleGeometry(8, 32), new THREE.MeshBasicMaterial({ color: '#fdf6dc', fog: false, transparent: true })); this.moon.add(disc, glow('#b9ccff', 46, 0.5)); this.moon.position.set(-48, 62, -105); this.moon.lookAt(0, 0, 0); this.dome.add(this.moon);
  }
  lights() {
    this.hemi = new THREE.HemisphereLight(); this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true;
    const s = this.sun.shadow; s.mapSize.set(1024, 1024); s.camera.left = s.camera.bottom = -17; s.camera.right = s.camera.top = 17; s.camera.near = 1; s.camera.far = 70; s.bias = -0.0012; s.normalBias = 0.05;
    this.warm = new THREE.PointLight('#ffa348', 0, 17, 1.5); // the camp fire, or the lamp at night
    this.torch = new THREE.SpotLight('#fff3cf', 0, 40, 0.2, 0.45, 0.7); this.torch.target = new THREE.Object3D();
    this.scene.add(this.hemi, this.sun, this.sun.target, this.warm, this.torch, this.torch.target); this.scene.fog = new THREE.FogExp2('#fff', 0.02);
  }
  setMood(name, secs = 3) {
    const m = MOODS[name]; this.moodName = name;
    const conv = o => { const r = {}; for (const k in o) r[k] = COLS.includes(k) ? new THREE.Color(o[k]) : Array.isArray(o[k]) ? [...o[k]] : o[k]; return r; };
    if (!secs || !this.mood.top) { this.mood = conv(m); this.to = null; this.applyMood(); return; }
    const c = {}; for (const k in this.mood) c[k] = this.mood[k].isColor ? this.mood[k].clone() : Array.isArray(this.mood[k]) ? [...this.mood[k]] : this.mood[k];
    this.from = c; this.to = conv(m); this.mt = 0; this.ml = secs;
  }
  applyMood() {
    const m = this.mood; this.skyU.top.value.copy(m.top); this.skyU.hor.value.copy(m.hor); this.scene.fog.color.copy(m.fog); this.scene.fog.density = m.fd;
    this.sun.color.copy(m.sun); this.sun.intensity = m.si; this.hemi.color.copy(m.hs); this.hemi.groundColor.copy(m.hg); this.hemi.intensity = m.hi;
    this.stars.material.opacity = m.stars; this.moon.visible = m.moon > 0.02; this.moon.children[0].material.opacity = m.moon; this.moon.children[1].material.opacity = m.moon * 0.5;
  }
  // ---- ground ----
  ground() {
    const g = new THREE.PlaneGeometry(156, 168, 124, 134); g.rotateX(-Math.PI / 2); g.translate(8, 0, -56);
    const a = g.attributes.position, col = [], c = new THREE.Color(), dirt = new THREE.Color('#b08a56'), grass = new THREE.Color('#6f9c45'), grass2 = new THREE.Color('#8fb552'), deep = new THREE.Color('#47683a'), road = new THREE.Color('#6b6d74'), wet = new THREE.Color('#6a5233');
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), z = a.getZ(i), d = pathDist(x, z), n = noise(x * 0.5, z * 0.5), cd = Math.hypot(x - CAMP.x, z - CAMP.z), p = pondD(x, z);
      a.setY(i, groundY(x, z)); c.copy(grass).lerp(grass2, clamp(0.5 + noise(x * 0.16, z * 0.16) * 0.9)).lerp(deep, smooth(3, 11, openD(x, z)));
      c.lerp(dirt, smooth(2.3 + n * 0.6, 1.1 + n * 0.5, Math.min(d, cd * 0.42))); if (p < POND.r + 1.6) c.lerp(wet, smooth(POND.r + 1.6, POND.r, p));
      if (x > 57) c.lerp(road, smooth(57, 59, x) * smooth(67, 65, x));
      c.multiplyScalar(0.93 + n * 0.09); col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 256, 256); const r = rng(5);
    for (let i = 0; i < 900; i++) { const v = 205 + r() * 50; x.fillStyle = `rgba(${v},${v},${v},.6)`; x.beginPath(); x.ellipse(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 2, r() * 3, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(56, 60); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: t })); m.receiveShadow = true; this.scene.add(m);
  }
  // ---- trees and plants, in chunks so far ones are skipped ----
  plants() {
    const pine = (h, tone) => { const k = new Kit().add(cyl(0.16, 0.3, h * 0.34, 7), '#5d3f27', { pos: [0, h * 0.16, 0], top: '#7a5433' }); for (let i = 0; i < 5; i++) { const u = i / 4; k.add(cone(1.75 - u * 1.15, h * 0.32, 9), tone[0], { pos: [0, h * (0.34 + u * 0.56), 0], rot: [0, i * 0.7, 0], top: tone[1], jit: 0.14, flat: true, bump: 0.16 }); } return k.geo(); };
    const oak = () => { const k = new Kit().add(cyl(0.22, 0.42, 3.4, 8), '#5b4028', { pos: [0, 1.6, 0], top: '#7d5a38' }).add(cyl(0.08, 0.15, 1.8, 6), '#6b4c2f', { pos: [0.6, 3.2, 0], rot: [0, 0, -0.8] }).add(cyl(0.08, 0.15, 1.6, 6), '#6b4c2f', { pos: [-0.5, 3.1, 0.2], rot: [0.2, 0, 0.8] }); for (const [x, y, z, r] of [[0, 5.1, 0, 1.75], [1.35, 4.2, 0.3, 1.25], [-1.3, 4.3, -0.2, 1.3], [0.2, 4.1, 1.15, 1.15], [-0.1, 4.3, -1.2, 1.2]]) k.add(ico(r, 1), '#4f7d31', { pos: [x, y, z], top: '#9cc455', jit: 0.16, flat: true, bump: 0.2 }); return k.geo(); };
    const dead = () => { const k = new Kit().add(cyl(0.13, 0.38, 3.2, 7), '#4a4038', { pos: [0, 1.5, 0], top: '#6b5f55' }); const r = rng(21); const arm = (p, a, b, L, w, n) => { const d = V(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)), e = p.clone().addScaledVector(d, L), m = p.clone().lerp(e, 0.5), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)); k.add(cyl(w * 0.5, w, L, 5), '#5c5148', { pos: m.toArray(), rot: [q.x, q.y, q.z] }); if (n) for (let i = 0; i < 2; i++) arm(e, a + (r() - 0.5) * 2, b + (r() - 0.3) * 0.9, L * 0.66, w * 0.55, n - 1); }; for (let i = 0; i < 4; i++) arm(V(0, 1.9 + i * 0.4, 0), i * 1.7 + r(), 0.35 + r() * 0.6, 1.5, 0.12, 2); return k.geo(); };
    const bush = () => { const k = new Kit(); for (const [x, y, z, r] of [[0, 0.42, 0, 0.62], [0.5, 0.3, 0.1, 0.42], [-0.48, 0.32, 0.05, 0.45], [0.05, 0.3, 0.42, 0.4]]) k.add(ico(r, 1), '#3f6b2c', { pos: [x, y, z], top: '#86b34a', jit: 0.2, flat: true, bump: 0.25 }); return k.geo(); };
    const fern = () => { const k = new Kit(); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(cone(0.1, 0.85, 4), '#3f7a30', { pos: [Math.sin(a) * 0.3, 0.28, Math.cos(a) * 0.3], rot: [Math.cos(a) * 0.95, 0, -Math.sin(a) * 0.95], scale: [1, 1, 0.35], top: '#8fc253' }); } return k.geo(); };
    const grass = () => { const k = new Kit(); for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add(cone(0.05, 0.42, 3), '#5c8d38', { pos: [Math.sin(a) * 0.12, 0.18, Math.cos(a) * 0.12], rot: [Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35], top: '#b5d468' }); } return k.geo(); };
    const shroom = () => new Kit().add(cyl(0.04, 0.06, 0.22, 7), '#f3e8cf', { pos: [0, 0.1, 0] }).add(new THREE.SphereGeometry(0.16, 10, 5, 0, 7, 0, 1.6), '#d8412f', { pos: [0, 0.18, 0] }).add(ball(0.025, 5), '#fff', { pos: [0.07, 0.3, 0.07] }).add(ball(0.025, 5), '#fff', { pos: [-0.09, 0.28, 0.04] }).add(cyl(0.025, 0.035, 0.14, 6), '#f3e8cf', { pos: [0.2, 0.06, 0.05] }).add(new THREE.SphereGeometry(0.09, 8, 4, 0, 7, 0, 1.6), '#d8412f', { pos: [0.2, 0.12, 0.05] }).geo();
    const flower = () => { const k = new Kit(); for (const [x, z, c] of [[0, 0, '#ffe066'], [0.22, 0.1, '#ffffff'], [-0.15, 0.2, '#ff9ec4']]) { k.add(cyl(0.012, 0.016, 0.3, 4), '#5c8d38', { pos: [x, 0.15, z] }).add(ball(0.07, 6), c, { pos: [x, 0.31, z], scale: [1, 0.45, 1] }); } return k.geo(); };
    const rock = () => new Kit().add(ico(0.6, 1), '#7c8078', { pos: [0, 0.22, 0], scale: [1.15, 0.75, 1], top: '#aab0a4', jit: 0.12, flat: true, bump: 0.3 }).geo();
    const views = [38, 44, 49, 68, 74, 79, 98, 104, 109].map(s => along(LINES2D.chase, s)); // no tree may hide the signs in the chase
    const M = plantMat(0.006), L = plantMat(0.12);
    const kinds = { pineA: [pine(8, ['#284f33', '#4f8a4a']), M, 1], pineB: [pine(6, ['#33603a', '#71a552']), M, 1], oak: [oak(), M, 1], dead: [dead(), M, 1], bush: [bush(), M, 1], rock: [rock(), M, 1], fern: [fern(), L, 0], grass: [grass(), L, 0], shroom: [shroom(), M, 0], flower: [flower(), L, 0] };
    const chunks = new Map(), r = rng(11), put = (kind, x, z, s, tint) => { if (/pine|oak|dead/.test(kind) && views.some(p => Math.hypot(p.x - x, p.z - z) < 5.4)) { r(); return; } const key = kind + '|' + Math.floor(x / 30) + '|' + Math.floor(z / 30); if (!chunks.has(key)) chunks.set(key, []); chunks.get(key).push([x, z, s, r() * 6.3, tint]); };
    for (let x = -66; x < 82; x += 2.9) for (let z = -138; z < 24; z += 2.9) {
      const px = x + (r() - 0.5) * 2.3, pz = z + (r() - 0.5) * 2.3, d = openD(px, pz); if (d < 1.0 || d > 21) continue;
      const spooky = smooth(-52, -74, pz) * smooth(26, 8, px), q = r();
      if (d < 2.2 && q < 0.4) { put(q < 0.22 ? 'bush' : 'rock', px, pz, 0.7 + r() * 0.6, 0.85 + r() * 0.3); continue; }
      if (q > 0.93 || (px > 3.5 && px < 20 && pz > -39 && pz < -27)) continue; // the last part keeps the high camera's view of camp clear
      put(r() < spooky * 0.45 ? 'dead' : r() < 0.4 ? 'pineA' : r() < 0.55 ? 'pineB' : 'oak', px, pz, 0.8 + r() * 0.55, 0.8 + r() * 0.35);
    }
    for (let i = 0; i < 5200; i++) {
      const x = -60 + r() * 130, z = -132 + r() * 148, d = openD(x, z), pd = pathDist(x, z); if (d > 6 || pd < 1.5 || x > 56 || pondD(x, z) < POND.r + 0.2 || Math.hypot(x - CAMP.x, z - CAMP.z) < 6) continue;
      const q = r(); put(q < 0.7 ? 'grass' : q < 0.84 ? 'fern' : q < 0.95 ? (z > -60 ? 'flower' : 'fern') : 'shroom', x, z, 0.75 + r() * 0.7, 0.85 + r() * 0.3);
    }
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (const [key, list] of chunks) {
      const [geo, mat, sh] = kinds[key.split('|')[0]], im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = !!sh; im.receiveShadow = !sh;
      list.forEach(([x, z, s, ry, t], i) => { o.position.set(x, groundY(x, z) - 0.06, z); o.rotation.set(0, ry, 0); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setRGB(t, t, t * 0.96)); });
      im.computeBoundingSphere(); this.scene.add(im);
    }
  }
  add(name, obj, x, z, ry = 0, y = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; this.scene.add(obj); this.props[name] = obj; return obj; }
  // ---- camp ----
  camp() {
    const pit = new Kit(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; pit.add(ico(0.24, 1), '#80847c', { pos: [Math.cos(a) * 0.85, 0.08, Math.sin(a) * 0.85], top: '#aeb3a8', flat: true, bump: 0.3, jit: 0.1 }); }
    pit.add(cyl(0.75, 0.75, 0.04, 16), '#3b332d', { pos: [0, 0.02, 0] }); const P = this.add('pit', new THREE.Group(), CAMP.x, CAMP.z); P.add(pit.mesh()); this.colliders.push({ x: CAMP.x, z: CAMP.z, r: 1.3 });
    const logs = new Kit(); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; logs.add(cyl(0.09, 0.1, 1.0, 8), '#6d4a2b', { pos: [Math.cos(a) * 0.24, 0.3, Math.sin(a) * 0.24], rot: [Math.sin(a) * 0.75, 0, -Math.cos(a) * -0.75], top: '#8b6239' }); }
    this.props.logs = logs.mesh(); this.props.logs.visible = false; P.add(this.props.logs);
    // flames: a few wobbling cones
    const F = this.props.flames = new THREE.Group(); P.add(F); this.flames = [];
    for (let i = 0; i < 9; i++) { const c = ['#ffdf6b', '#ff9a2e', '#ff5a1f'][i % 3], m = new THREE.Mesh(cone(0.2 - (i % 3) * 0.02, 0.9, 7), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.82, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.userData = { a: i * 2.4, r: i % 3 * 0.13, p: i * 1.3 }; F.add(m); this.flames.push(m); }
    this.fireGlow = glow('#ff8a2a', 5, 0.6); this.fireGlow.position.y = 0.8; F.add(this.fireGlow); F.visible = false;
    this.sparks = []; for (let i = 0; i < 12; i++) { const s = glow('#ffc25a', 0.1, 1); s.userData.t = Math.random(); F.add(s); this.sparks.push(s); }
    const seat = () => new Kit().add(cyl(0.28, 0.3, 2.1, 10), '#6d4a2b', { pos: [0, 0.27, 0], rot: [0, 0, Math.PI / 2], top: '#94693f' }).add(cyl(0.24, 0.24, 2.12, 10), '#d9b37e', { pos: [0, 0.27, 0], rot: [0, 0, Math.PI / 2] }).mesh();
    this.add('seat1', seat(), CAMP.x + 0.2, CAMP.z - 2.7); this.add('seat2', seat(), CAMP.x + 2.8, CAMP.z + 0.3, 1.5);
    this.colliders.push({ x: CAMP.x + 0.2, z: CAMP.z - 2.7, r: 0.8 }, { x: CAMP.x + 2.8, z: CAMP.z + 0.3, r: 0.8 });
    // pot on a tripod
    const pot = new THREE.Group(), pk = new Kit(); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; pk.add(cyl(0.035, 0.045, 2.1, 6), '#6d4a2b', { pos: [Math.cos(a) * 0.5, 0.95, Math.sin(a) * 0.5], rot: [-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5] }); }
    pk.add(new THREE.SphereGeometry(0.46, 18, 10, 0, 7, 1.35, 1.8), '#3a3e48', { pos: [0, 0.98, 0], top: '#565c69' }).add(new THREE.TorusGeometry(0.45, 0.045, 8, 24), '#6a7180', { pos: [0, 1.06, 0], rot: [Math.PI / 2, 0, 0] }); pot.add(pk.mesh());
    this.props.soup = new THREE.Mesh(new THREE.CircleGeometry(0.43, 24), new THREE.MeshLambertMaterial({ color: '#7fb0c9', emissive: '#7fb0c9', emissiveIntensity: 0.25 })); this.props.soup.rotation.x = -Math.PI / 2; this.props.soup.position.y = 1.04; pot.add(this.props.soup);
    this.props.spoon = new THREE.Group(); this.props.spoon.add(new Kit().add(cyl(0.03, 0.03, 0.95, 8), '#c99a62', { pos: [0, 0.45, 0] }).mesh()); this.props.spoon.position.set(0.2, 1.0, 0); this.props.spoon.rotation.z = -0.3; pot.add(this.props.spoon); pot.visible = false; P.add(pot); this.props.pot = pot;
    // tent, in three parts so it can be built
    const T = this.add('tent', new THREE.Group(), CAMP.x - 6.6, CAMP.z + 0.3, 1.5);
    this.props.mat = new Kit().add(box(2.7, 0.06, 3.1), '#3f7bb0', { pos: [0, 0.03, 0], top: '#5b9bd1' }).mesh(); T.add(this.props.mat);
    const cloth = new THREE.Group(); this.props.cloth = cloth; T.add(cloth); const CM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const tri = (pts, c, c2) => { const g = new THREE.BufferGeometry(), a = new THREE.Color(c), b = new THREE.Color(c2); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(pts.flatMap(p => { const q = a.clone().lerp(b, p[1] / 2.2); return [q.r, q.g, q.b]; }), 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, CM); m.castShadow = m.receiveShadow = true; cloth.add(m); return m; };
    const w = 1.45, h = 2.1, l = 1.6; for (const s of [-1, 1]) tri([[s * w, 0, l], [0, h, l], [0, h, -l], [s * w, 0, l], [0, h, -l], [s * w, 0, -l]], s > 0 ? '#e2632f' : '#d1552a', '#ffa14f');
    tri([[-w, 0, -l], [0, h, -l], [w, 0, -l]], '#b8461f', '#e0803a');
    this.props.flapL = tri([[-w, 0, l], [0, h, l], [-0.75, 0, l + 0.35]], '#ffb765', '#ffd08a'); this.props.flapR = tri([[w, 0, l], [0.75, 0, l + 0.35], [0, h, l]], '#ffb765', '#ffd08a');
    this.props.door = tri([[-w, 0, l + 0.02], [0, h, l + 0.02], [w, 0, l + 0.02]], '#f08a40', '#ffb765'); this.props.door.visible = false;
    const poles = new Kit(); for (const z of [-l, l]) poles.add(cyl(0.035, 0.035, h + 0.15, 6), '#8a6238', { pos: [0, h / 2, z * 0.98] }); cloth.add(poles.mesh());
    this.pegs = []; for (const [x, z] of [[-1.75, 1.6], [1.75, 1.6], [1.75, -1.6], [-1.75, -1.6]]) { const p = new Kit().add(cyl(0.07, 0.04, 0.7, 8), '#e3b23c', { pos: [0, 0.1, 0], top: '#ffd76a' }).add(cyl(0.1, 0.1, 0.07, 8), '#ffe28a', { pos: [0, 0.45, 0] }).mesh(); p.position.set(x, 0.2, z); p.visible = false; T.add(p); this.pegs.push(p); }
    this.props.mat.visible = cloth.visible = false;
  }
  pond() {
    const w = this.water = new THREE.Mesh(new THREE.CircleGeometry(POND.r + 0.6, 40), new THREE.MeshLambertMaterial({ color: '#5bb4dc', transparent: true, opacity: 0.88, emissive: '#2f86b5', emissiveIntensity: 0.4 })); w.rotation.x = -Math.PI / 2; w.position.set(POND.x, -0.28, POND.z); w.receiveShadow = true; this.scene.add(w);
    const k = new Kit(), r = rng(8); for (let i = 0; i < 40; i++) { const a = -1.9 + r() * 3.8, R = POND.r + r() * 1.1 - 0.4, x = Math.cos(a) * R, z = Math.sin(a) * R; k.add(cyl(0.02, 0.035, 1.3 + r() * 0.7, 5), '#5c8a3a', { pos: [x, 0.35, z], rot: [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3], top: '#9bc25c' }); if (r() < 0.5) k.add(cap(0.055, 0.2, 6), '#7a4b28', { pos: [x, 1.05, z] }); }
    for (let i = 0; i < 9; i++) { const a = r() * 6.3, R = 3.8 + r() * 2; k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 14, 1, false, 0.3, 5.6), '#5fa244', { pos: [Math.cos(a) * R, -0.25, Math.sin(a) * R], rot: [0, r() * 6, 0] }); if (i % 3 === 0) k.add(ico(0.14, 0), '#ffb3d1', { pos: [Math.cos(a) * R, -0.14, Math.sin(a) * R] }); }
    const m = k.mesh(); m.position.set(POND.x, 0, POND.z); this.scene.add(m); this.colliders.push({ x: POND.x, z: POND.z, r: POND.r + 0.5 });
  }
  nightThings() {
    // thorn wall behind the magic stones
    const t = new Kit(), r = rng(14); for (let i = 0; i < 34; i++) { const x = (i / 33 - 0.5) * 9; t.add(cone(0.16, 2 + r() * 1.4, 5), '#2e2530', { pos: [x, 0.9, (r() - 0.5) * 0.9], rot: [(r() - 0.5) * 0.9, 0, (r() - 0.5) * 1.3], top: '#5c4a5e' }); } for (let i = 0; i < 7; i++) t.add(new THREE.TorusGeometry(0.9 + r() * 0.4, 0.09, 6, 14, 4), '#3a2f3c', { pos: [(i / 6 - 0.5) * 8, 0.7 + r() * 0.5, 0], rot: [r(), r() * 3, r() * 6] });
    this.add('thorns', t.mesh(), STONES.x - 2.6, STONES.z - 3.6, 0.7);
    // den: a cave of big rocks
    const d = new Kit(); for (const [x, y, z, s] of [[-1.9, 0.9, 0, 1.5], [1.9, 0.9, 0, 1.5], [0, 2.4, -0.3, 1.7], [-1.2, 1.4, -1.8, 1.8], [1.3, 1.3, -1.8, 1.8], [-3.1, 0.4, 0.5, 1], [3.1, 0.4, 0.6, 1]]) d.add(ico(s, 1), '#5f6369', { pos: [x, y, z], top: '#8b9094', flat: true, bump: 0.3, jit: 0.1 }); d.add(new THREE.CircleGeometry(1.5, 20), '#07070a', { pos: [0, 0.8, 0.35] }); this.add('den', d.mesh(), DEN.x, DEN.z, 0.65);
    // the hollow log: one end faces the path
    const L = new THREE.Group(), bark = new THREE.MeshLambertMaterial({ color: '#6a4a2e', side: THREE.DoubleSide }); const tube = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 4.4, 18, 4, true), bark); tube.rotation.x = Math.PI / 2; tube.position.y = 0.86; tube.castShadow = true; L.add(tube);
    const rings = new Kit(); for (const z of [2.2, -2.2]) rings.add(new THREE.TorusGeometry(1.02, 0.12, 8, 22), '#8a6238', { pos: [0, 0.86, z], bump: 0.08 }); for (let i = 0; i < 9; i++) rings.add(ball(0.3, 7), '#5f8a3d', { pos: [Math.sin(i * 1.9) * 0.5, 1.8, -1.9 + i * 0.45], scale: [1.4, 0.4, 1.2] }); rings.add(new THREE.CircleGeometry(1.0, 18), '#0a0705', { pos: [0, 0.86, -2.15] }); L.add(rings.mesh()); this.add('hollow', L, HIDE.x + 2.6, HIDE.z + 4.4, Math.PI);
    const bogm = new THREE.Mesh(new THREE.CircleGeometry(3.6, 24), new THREE.MeshLambertMaterial({ color: '#5a4a2c', emissive: '#2c2412' })); bogm.rotation.x = -Math.PI / 2; this.add('bogmud', bogm, -9, -38, 0, 0.06); bogm.rotation.x = -Math.PI / 2;
  }
  road() {
    const k = new Kit(); for (let z = 12; z > -100; z -= 5) k.add(box(0.22, 0.02, 2.2), '#f5efdc', { pos: [62, 0.04, z] }); this.scene.add(k.mesh(MAT, false));
    // the family's yellow van
    const v = new Kit().add(box(2.1, 1.35, 4.2), '#f2b62f', { pos: [0, 1.05, 0], top: '#ffd25f' }).add(box(1.95, 0.75, 3), '#fff5dc', { pos: [0, 2.05, -0.3] }).add(box(2.0, 0.5, 2.6), '#7cc3e8', { pos: [0, 2.0, -0.3] }).add(box(1.7, 0.5, 0.1), '#7cc3e8', { pos: [0, 1.95, 1.22], rot: [-0.2, 0, 0] });
    for (const [x, z] of [[-1, 1.35], [1, 1.35], [-1, -1.35], [1, -1.35]]) v.add(cyl(0.42, 0.42, 0.3, 14), '#2b2b30', { pos: [x, 0.42, z], rot: [0, 0, Math.PI / 2] }).add(cyl(0.2, 0.2, 0.33, 10), '#d8d8de', { pos: [x, 0.42, z], rot: [0, 0, Math.PI / 2] }); for (const x of [-0.7, 0.7]) v.add(ball(0.17, 10), '#fffbe0', { pos: [x, 1.0, 2.1] }); this.add('van', v.mesh(), 61, -20.5, 0.35);
  }
  flies() {
    const n = 46, g = new THREE.BufferGeometry(); this.fly = { n, o: Array.from({ length: n }, () => [rand(-14, 14), rand(0.4, 3.2), rand(-16, 8), rand(0, 6)]) };
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); this.flyPts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#e8ff8a', size: 0.2, map: glowTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.flyPts.frustumCulled = false; this.scene.add(this.flyPts);
  }
  update(dt, focus, cam) {
    this.t += dt; uTime.value = this.t;
    if (this.to) { this.mt += dt; const u = smooth(0, 1, this.mt / this.ml); for (const k in this.to) { const a = this.from[k], b = this.to[k]; if (b.isColor) this.mood[k].copy(a).lerp(b, u); else if (Array.isArray(b)) this.mood[k] = a.map((v, i) => lerp(v, b[i], u)); else this.mood[k] = lerp(a, b, u); } this.applyMood(); if (this.mt >= this.ml) this.to = null; }
    this.dome.position.set(cam.position.x, 0, cam.position.z);
    // shadow box follows the child in whole steps, so shadow edges do not shimmer
    const gx = Math.round(focus.x), gz = Math.round(focus.z), p = this.mood.sp; this.sun.target.position.set(gx, 0, gz); this.sun.position.set(gx + p[0] * 1.5, p[1] * 1.5, gz + p[2] * 1.5);
    if (this.props.flames.visible) { const q = this.fireLevel; this.flames.forEach(f => { const u = f.userData, s = (0.75 + Math.sin(this.t * 9 + u.p) * 0.2 + Math.sin(this.t * 15 + u.a) * 0.12) * q; f.scale.set(s * 1.15, s, s * 1.15); f.position.set(Math.cos(u.a) * u.r, 0.15 + 0.42 * s, Math.sin(u.a) * u.r); f.rotation.z = Math.sin(this.t * 6 + u.p) * 0.12; });
      this.sparks.forEach((s, i) => { const u = s.userData; u.t += dt * 0.5; if (u.t > 1) { u.t = 0; u.x = rand(-0.3, 0.3); } s.position.set((u.x || 0) + Math.sin(u.t * 9 + i) * 0.15, 0.6 + u.t * 2.6, Math.cos(i) * 0.2); s.material.opacity = (1 - u.t) * q; }); this.fireGlow.material.opacity = 0.35 * q * (0.9 + Math.sin(this.t * 11) * 0.1); }
    const a = this.flyPts.geometry.attributes.position; this.flyPts.material.opacity = this.mood.flies * 0.95; this.flyPts.visible = focus.x < 200; // not inside the tent
    if (this.mood.flies > 0.02) { this.fly.o.forEach((o, i) => a.setXYZ(i, focus.x + o[0] + Math.sin(this.t * 0.5 + o[3]) * 1.4, o[1] + Math.sin(this.t * 0.8 + o[3] * 2) * 0.5, focus.z + o[2] + Math.cos(this.t * 0.4 + o[3]) * 1.4)); a.needsUpdate = true; }
    this.water.position.y = -0.28 + Math.sin(this.t * 0.9) * 0.02;
  }
}

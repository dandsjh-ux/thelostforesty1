// Word signs. The word is drawn in Andika (a reading font with the simple a and g children learn),
// with a sound button under each sound: a dot for one letter, a dash for two letters that make one sound.
import * as THREE from 'three';
import { parts } from './data.js';
import { Kit, MAT, ball, box, cyl, V } from './util.js';

const W = 640, H = 340;
function wood(x, hue = ['#f3dcae', '#e6c48b'], edge = '#8d5a2b') {
  x.fillStyle = edge; round(x, 4, 4, W - 8, H - 8, 46); x.fill();
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hue[0]); g.addColorStop(1, hue[1]); x.fillStyle = g; round(x, 22, 22, W - 44, H - 44, 32); x.fill();
  x.save(); x.clip(); x.strokeStyle = 'rgba(130,80,30,.13)'; x.lineWidth = 4;
  for (let i = 0; i < 8; i++) { x.beginPath(); const y = 40 + i * 40; x.moveTo(0, y); x.bezierCurveTo(W * 0.3, y + 16, W * 0.6, y - 16, W, y + 8); x.stroke(); } x.restore();
  x.fillStyle = '#7a5a3a'; for (const [a, b] of [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]]) { x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill(); }
}
function round(x, a, b, w, h, r) { x.beginPath(); x.roundRect(a, b, w, h, r); }
const BACK = {
  board: x => wood(x), crate: x => wood(x, ['#fbe9c4', '#f0d39c'], '#a8652c'),
  stone: x => { x.fillStyle = '#5c6674'; round(x, 4, 4, W - 8, H - 8, 70); x.fill(); x.fillStyle = '#dfe6ee'; round(x, 24, 24, W - 48, H - 48, 54); x.fill(); },
  jar: x => { x.fillStyle = '#c9462f'; round(x, 4, 4, W - 8, H - 8, 40); x.fill(); x.fillStyle = '#fffaf0'; round(x, 24, 24, W - 48, H - 48, 26); x.fill(); },
  fish: (x, c) => { x.fillStyle = c || '#ff9d42'; x.beginPath(); x.moveTo(520, H / 2); x.lineTo(634, 40); x.quadraticCurveTo(596, H / 2, 634, H - 40); x.closePath(); x.fill(); x.beginPath(); x.moveTo(230, 40); x.quadraticCurveTo(340, -10, 420, 50); x.fill(); x.beginPath(); x.ellipse(290, H / 2, 282, 140, 0, 0, 7); x.fill(); x.fillStyle = '#fffaf0'; round(x, 104, 64, 400, 212, 70); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(62, 140, 26, 0, 7); x.fill(); x.fillStyle = '#1c130c'; x.beginPath(); x.arc(56, 140, 14, 0, 7); x.fill(); },
};

export class Sign {
  constructor(word, style = 'board', { scale = 1, tint } = {}) {
    this.word = word; this.style = style; this.tint = tint; this.lit = -1; this.state = '';
    this.cv = document.createElement('canvas'); this.cv.width = W; this.cv.height = H; this.x = this.cv.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    this.g = new THREE.Group(); this.inner = new THREE.Group(); this.g.add(this.inner);
    this.mat = new THREE.MeshLambertMaterial({ map: this.tex, emissiveMap: this.tex, emissive: '#ffffff', emissiveIntensity: 0.4, transparent: true, alphaTest: 0.4, fog: false });
    this.plate = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1 * H / W), this.mat); this.inner.add(this.plate);
    const post = new Kit();
    if (style === 'board') { post.add(cyl(0.08, 0.1, 1.7, 8), '#7a4f2a', { pos: [0, 0.75, -0.1], top: '#936437' }); this.plate.position.set(0, 1.55, 0.02); post.add(box(2, 1, 0.08), '#8d5a2b', { pos: [0, 1.55, -0.04] }); }
    else if (style === 'crate') { post.add(box(1.5, 0.95, 1.1), '#b97b42', { pos: [0, 0.48, -0.6], top: '#d19a5c' }); for (const a of [-0.74, 0.74]) post.add(box(0.1, 0.98, 1.16), '#8a5628', { pos: [a, 0.49, -0.6] }); this.plate.position.set(0, 0.56, 0.02); this.plate.scale.setScalar(0.8); this.lid = new Kit().add(box(1.6, 0.12, 1.2), '#8a5628', { pos: [0, 0.06, 0.6] }).mesh(); this.lid.position.set(0, 0.95, -1.2); this.inner.add(this.lid); }
    else if (style === 'stone') { post.add(ball(1, 12), '#6b7481', { pos: [0, 1.05, -0.42], scale: [1.05, 1.5, 0.38], bump: 0.12, top: '#98a3ae' }).add(ball(0.9, 8), '#5f8a3d', { pos: [0, 0.1, -0.45], scale: [1.3, 0.35, 0.7] }); this.plate.position.set(0, 1.4, 0.06); this.plate.scale.setScalar(0.82); }
    else if (style === 'jar') { post.add(cyl(0.42, 0.45, 0.8, 16), '#a9d3df', { pos: [0, 0.42, -0.48], top: '#d7eef2' }).add(cyl(0.44, 0.44, 0.14, 16), '#c9462f', { pos: [0, 0.88, -0.48] }); this.plate.position.set(0, 0.42, 0.0); this.plate.scale.setScalar(0.5); }
    if (post.p.length) this.inner.add(post.mesh());
    this.g.scale.setScalar(scale); this.draw();
  }
  draw() {
    const x = this.x, ps = parts(this.word); x.clearRect(0, 0, W, H); BACK[this.style](x, this.tint);
    if (this.state === 'right') { x.strokeStyle = '#35b34a'; x.lineWidth = 22; round(x, 14, 14, W - 28, H - 28, 44); x.stroke(); }
    if (this.state === 'help') { x.strokeStyle = '#ffd23d'; x.lineWidth = 22; round(x, 14, 14, W - 28, H - 28, 44); x.stroke(); }
    const fish = this.style === 'fish', cx = fish ? 304 : W / 2, max = fish ? 370 : 530; let size = fish ? 150 : 190;
    x.textBaseline = 'alphabetic'; x.font = `700 ${size}px Andika, sans-serif`;
    const gap = 0.05; let ws = ps.map(p => x.measureText(p.g).width), tot = ws.reduce((a, b) => a + b, 0) + size * gap * (ps.length - 1);
    if (tot > max) { size *= max / tot; x.font = `700 ${size}px Andika, sans-serif`; ws = ps.map(p => x.measureText(p.g).width); tot = max; }
    let px = cx - tot / 2; const base = fish ? 196 : 206;
    ps.forEach((p, i) => {
      const on = i === this.lit; x.fillStyle = on ? '#e0401f' : '#2b1a0e'; x.fillText(p.g, px, base);
      const bx = px + ws[i] / 2, by = base + (fish ? 52 : 66); x.fillStyle = on ? '#e0401f' : 'rgba(60,36,16,.55)';
      x.beginPath(); if (p.g.length > 1) x.roundRect(bx - ws[i] * 0.38, by - 8, ws[i] * 0.76, 16, 8); else x.arc(bx, by, on ? 15 : 11, 0, 7); x.fill();
      px += ws[i] + size * gap;
    });
    this.tex.needsUpdate = true;
  }
  light(i) { this.lit = i; this.draw(); }
  set(state) { this.state = state; this.draw(); }
  center(v = V()) { return this.plate.getWorldPosition(v); }
  dispose() { this.g.removeFromParent(); this.tex.dispose(); this.mat.dispose(); this.inner.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
}

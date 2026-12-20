// One-finger controls. Touch or hold anywhere: the child walks to your finger. Tap a thing: use it.
// Also reports hold, drag and tap for the little games. Arrow keys / WASD work for a teacher's laptop.
export class Input {
  constructor(el) {
    this.down = false; this.x = 0; this.y = 0; this.dragDist = 0; this.taps = []; this.keys = new Set(); this.id = null; this.held = 0;
    this.any = 0; // how many fingers are on the screen
    const set = e => { this.x = e.clientX; this.y = e.clientY; };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); this.any++;
      try { el.setPointerCapture(e.pointerId); } catch {}
      this.id = e.pointerId; this.down = true; this.held = 0; set(e); this.taps.push({ x: e.clientX, y: e.clientY });
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== this.id || !this.down) return;
      this.dragDist += Math.hypot(e.clientX - this.x, e.clientY - this.y); set(e);
    });
    const up = e => { this.any = Math.max(0, this.any - 1); if (e.pointerId === this.id) { this.down = false; this.id = null; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
    for (const t of ['touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, e => { if (e.target === el) e.preventDefault(); }, { passive: false });
    window.addEventListener('keydown', e => { this.keys.add(e.code); if (/^Arrow|Space/.test(e.code)) e.preventDefault(); });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.down = false; this.any = 0; });
  }
  axis() {
    const k = this.keys, h = (...c) => c.some(q => k.has(q));
    return { x: (h('ArrowRight', 'KeyD') ? 1 : 0) - (h('ArrowLeft', 'KeyA') ? 1 : 0), y: (h('ArrowUp', 'KeyW') ? 1 : 0) - (h('ArrowDown', 'KeyS') ? 1 : 0) };
  }
  get holding() { return this.down || this.keys.has('Space') || this.keys.has('ArrowUp'); }
  endFrame() { this.taps.length = 0; this.dragDist = 0; }
}

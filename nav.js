// Navigation libre : tout se règle sur la distance au relief, pas sur un centre invisible.
import * as THREE from 'three';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// mètres parcourus par cran de molette quand la paroi est à d mètres : 22 % de loin, 1,2 m sous 15 m
export const pasMolette = d => { const t = clamp((d - 15) / 25, 0, 1); return 1.2 * (1 - t) + d * .22 * t; };
export class Nav {
  constructor(cam, el, sol, change, S) {
    Object.assign(this, { cam, el, sol, change, S, target: new THREE.Vector3(), enabled: true, reste: 0, piv: null, vit: new THREE.Vector3(), doigts: new Map(), mode: null });
    const pos = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('mousedown', e => e.button === 1 && e.preventDefault());
    el.addEventListener('wheel', e => { e.preventDefault(); if (!this.enabled) return; const u = e.deltaMode === 1 ? 3 : e.deltaMode === 2 ? 1 : 100, n = clamp(-e.deltaY / u, -3, 3);
      if (n * this.reste < 0) this.reste = 0; this.reste = clamp(this.reste + n, -8, 8); this.piv = this.touche(...pos(e)); change(); }, { passive: false });
    // le mode suit les boutons réellement enfoncés : droit, Maj, Ctrl ou l'interrupteur « Déplacer » = glisser sans tourner
    const voulu = e => this.doigts.size > 1 ? 'deux' : e.buttons & 4 ? 'zoom' : e.buttons & 2 || e.shiftKey || e.ctrlKey || this.main ? 'glisse' : 'tourne';
    const prise = e => { this.avant?.(); if (!this.enabled) return; const p = pos(e); this.doigts.set(e.pointerId, p); try { el.setPointerCapture(e.pointerId); } catch {} this.reste = 0;
      this.mode = voulu(e); this.piv = this.touche(...this.milieu()); this.ecart = this.span(); el.style.cursor = this.mode === 'glisse' ? 'move' : 'grabbing'; };
    el.addEventListener('pointerdown', prise);
    el.addEventListener('pointermove', e => { const souris = e.pointerType === 'mouse', a = this.doigts.get(e.pointerId); if (souris && this.enabled && e.buttons && (!a || this.mode !== voulu(e))) return prise(e); if (!a || !this.enabled) return; const m0 = this.milieu(), p = pos(e); this.doigts.set(e.pointerId, p); const m = this.milieu(), dx = m[0] - m0[0], dy = m[1] - m0[1];
      if (this.mode === 'tourne') this.tourne(-dx * .0045, -dy * .0045); else if (this.mode === 'zoom') this.reste = clamp(this.reste - dy / 22, -8, 8); else this.glisse(dx, dy);
      if (this.mode === 'deux') { const s = this.span(); if (s > 20 && this.ecart > 20) { const d = cam.position.distanceTo(this.piv); this.avance(d * (1 - this.ecart / s)); } this.ecart = s; } change(); });
    const fin = e => { if (!this.doigts.delete(e.pointerId)) return; if (this.doigts.size) { this.mode = 'tourne'; this.piv = this.touche(...this.milieu()); } else { this.mode = null; el.style.cursor = ''; this.recentre(); } };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('dblclick', e => { if (!this.enabled) return; const h = this.touche(...pos(e)); if (!h.ciel) this.surDouble?.(h); });
  }
  milieu() { const l = [...this.doigts.values()]; return [l.reduce((a, p) => a + p[0], 0) / l.length, l.reduce((a, p) => a + p[1], 0) / l.length]; }
  span() { const l = [...this.doigts.values()]; return l.length < 2 ? 0 : Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]); }
  libre(q) { return q.y - this.sol(q.x, q.z); }
  // point du relief sous un pixel
  touche(x, y) { const r = this.el.getBoundingClientRect(); return this.rayon(new THREE.Vector3(x / r.width * 2 - 1, 1 - y / r.height * 2, .5).unproject(this.cam).sub(this.cam.position).normalize()); }
  rayon(d) { const o = this.cam.position, q = new THREE.Vector3(), B = this.S / 2; let t = 0, a = 0;
    for (let i = 0; i < 500 && t < 24000; i++) { q.copy(o).addScaledVector(d, t); const h = this.libre(q);
      if (h < 0) { let b = t; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (this.libre(q.copy(o).addScaledVector(d, m)) < 0) b = m; else a = m; } return q.copy(o).addScaledVector(d, a); }
      if (q.y > 5000 && d.y >= 0 || Math.abs(q.x) > B && q.x * d.x > 0 || Math.abs(q.z) > B && q.z * d.z > 0) break; a = t; t += Math.max(.4, h * .3); }
    q.copy(o).addScaledVector(d, clamp(this.proche() * 3, 20, 4000)); q.ciel = true; return q; }
  // distance au relief le plus proche, tous côtés confondus
  proche() { const p = this.cam.position, h = Math.max(.1, this.libre(p)); let m = h; for (const r of [3, 8, 18, 40, 100, 250]) { if (r > m) break; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, f = p.y - this.sol(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r); m = Math.min(m, Math.hypot(r, Math.max(0, f))); } } return m; }
  deplace(v) { const p = this.cam.position, B = this.S / 2 - 30, n = p.clone().add(v); n.x = clamp(n.x, -B, B); n.z = clamp(n.z, -B, B); n.y = clamp(n.y, this.sol(n.x, n.z) + 2, 13000); this.target.add(n.clone().sub(p)); p.copy(n); }
  avance(m) { const v = this.piv.clone().sub(this.cam.position), d = v.length(); if (d < .01) return; const max = this.piv.ciel ? m : Math.min(m, d - 2.5); if (m > 0 && max <= 0) { this.reste = 0; return; } this.deplace(v.multiplyScalar(max / d)); if (this.piv.ciel) this.piv.add(v); }
  glisse(dx, dy) { const c = this.cam, d = Math.max(4, c.position.distanceTo(this.piv)), k = 2 * Math.tan(c.fov * Math.PI / 360) * d / this.el.clientHeight; this.deplace(new THREE.Vector3(1, 0, 0).applyQuaternion(c.quaternion).multiplyScalar(-dx * k).add(new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion).multiplyScalar(dy * k))); }
  tourne(l, t) { const c = this.cam, P = this.piv, v = this.target.clone().sub(c.position), el = Math.asin(clamp(v.y / v.length(), -1, 1)); t = clamp(el + t, -1.5, 1.2) - el;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), l), dr = new THREE.Vector3(-v.z, 0, v.x).normalize(); q.multiply(new THREE.Quaternion().setFromAxisAngle(dr, t));
    const n = c.position.clone().sub(P).applyQuaternion(q).add(P); v.applyQuaternion(q); n.y = Math.max(n.y, this.sol(n.x, n.z) + 2); c.position.copy(n); this.target.copy(n).add(v); }
  recentre() { const d = this.target.clone().sub(this.cam.position).normalize(), h = this.rayon(d); this.target.copy(h); }
  update(dt = .016, touches) { const c = this.cam; if (!this.enabled) return;
    if (Math.abs(this.reste) > .004 && this.piv) { const n = this.reste * (1 - Math.exp(-dt * 11)); this.reste -= n; this.avance(n * pasMolette(c.position.distanceTo(this.piv))); if (Math.abs(this.reste) <= .004) { this.reste = 0; if (!this.mode) this.recentre(); } this.change(); }
    const on = (...k) => k.some(x => touches?.has(x)), w = new THREE.Vector3(on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyE') - on('KeyQ'), on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'));
    if (w.lengthSq()) { const y = w.y; w.y = 0; w.applyQuaternion(c.quaternion); w.y += y; w.normalize().multiplyScalar(clamp(pasMolette(this.proche()) * 3.5, 4, 900) * (on('ShiftLeft', 'ShiftRight') ? 3 : 1)); }
    this.vit.lerp(w, 1 - Math.exp(-dt * 7)); if (this.vit.lengthSq() > .01) { this.deplace(this.vit.clone().multiplyScalar(dt)); this.bouge = true; this.change(); } else if (this.bouge) { this.bouge = false; this.vit.set(0, 0, 0); this.recentre(); }
    c.lookAt(this.target); }
}

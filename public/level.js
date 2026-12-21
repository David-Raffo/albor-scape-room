import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, M, rng, box, cyl, sph, tor, tube, plane, group, mesh, lathe, halo, glow, canvas, tex, pic, FONT, smooth, clamp } from './util.js';

export const U = { t: { value: 0 }, lp: { value: V(0, 1.4, 0) }, flame: { value: new THREE.Vector4(1, 0, 0, 0) }, lc: { value: new THREE.Color(1, 0.62, 0.28) }, wy: { value: -0.5 } };
export const ROOMS = {}, SEG = [], BOXES = [], LIGHTS = [];
export const ZONES = [['S', -1.1, 1.1, 4.35, 8.3], ['A', -3, 3, 8.3, 13.4], ['B', -4.3, 4.3, -4.35, 4.35], ['W', -7, -4.3, -1.2, 1.2], ['C', -16, -7, -4.55, 4.5], ['O', 4.3, 7, -1.2, 1.2], ['D', 7, 15.4, -4.2, 4.2], ['N', -1.4, 1.4, -7.2, -4.35], ['F', -5.2, 5.2, -17, -7.2], ['H', -12.6, -10.4, -6.3, -4.55], ['E', -15, -8, -12.4, -6.3]];
export const zoneOf = (x, z) => { for (const q of ZONES) if (x >= q[1] && x <= q[2] && z >= q[3] && z <= q[4]) return q[0]; return null; };
export const floorY = (x, z) => z > 8.2 ? 2.4 : z > 4.6 && Math.abs(x) < 1.2 ? (z - 4.6) / 3.6 * 2.4 : 0;

export function room(id, y = 0) { const s = new THREE.Group(), d = new THREE.Group(); s.position.y = d.position.y = y; const r = { id, s, d, g: new THREE.Group(), y }; r.g.add(s, d); return ROOMS[id] = r; }
export const light = (z, x, y, zz, color, i, dist = 7, fl = 0) => LIGHTS.push({ z, p: V(x, y, zz), c: new THREE.Color(color), i, dist, fl });
export const solid = (x0, x1, z0, z1, id) => { const b = { x0, x1, z0, z1, on: true, id }; BOXES.push(b); return b; };

const flip = g => { g = g.index ? g.toNonIndexed() : g; for (const k of ['position', 'uv', 'normal']) { const a = g.attributes[k]; if (!a) continue; const n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const p = (i + 1) * n + j, q = (i + 2) * n + j, t = a.array[p]; a.array[p] = a.array[q]; a.array[q] = t; } } g.computeVertexNormals(); return g; };

function archPath(P, x, w, h) { const p = new P(), r = w / 2; p.moveTo(x - r, 0); p.lineTo(x - r, h - r); p.absarc(x, h - r, r, Math.PI, 0, true); p.lineTo(x + r, 0); p.lineTo(x - r, 0); return p; }

export function wall(r, mat, x, z, ry, w, h, o = {}) {
  const { rise = 0, holes = [], tile, th = 1.15, frame = true, seg = true } = o;
  const s = new THREE.Shape(); let x0 = -w / 2; const c = [...holes].sort((a, b) => a.x - b.x);
  s.moveTo(x0, 0);
  for (const q of c) { const R = q.w / 2; s.lineTo(q.x - R, 0); s.lineTo(q.x - R, q.h - R); s.absarc(q.x, q.h - R, R, Math.PI, 0, true); s.lineTo(q.x + R, 0); }
  s.lineTo(w / 2, 0); s.lineTo(w / 2, h);
  if (rise) s.absellipse(0, h, w / 2, rise, 0, Math.PI, false, 0); else s.lineTo(x0, h);
  s.closePath();
  const g = group(x, 0, z, ry), m = mesh(new THREE.ShapeGeometry(s, 20), mat); m.castShadow = false; g.add(m);
  const spans = []; let a = -w / 2; for (const q of c) { spans.push([a, q.x - q.w / 2]); a = q.x + q.w / 2; } spans.push([a, w / 2]);
  for (const [p, q] of spans) {
    const L = q - p; if (L < 0.05) continue; const cx = (p + q) / 2;
    if (tile) { const t = plane(L, th, tile, cx, th / 2, 0.025), uv = t.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L + p, uv.getY(i) * th); g.add(t, box(L, 0.07, 0.08, M.trim, cx, th + 0.03, 0.03, 0.012), box(L, 0.13, 0.07, M.trim, cx, 0.065, 0.03, 0.012)); }
    if (seg) { const cs = Math.cos(ry), sn = Math.sin(ry); SEG.push({ ax: x + p * cs, az: z - p * sn, bx: x + q * cs, bz: z - q * sn }); }
  }
  if (frame) for (const q of c) {
    const o2 = archPath(THREE.Shape, q.x, q.w + 0.52, q.h + 0.26); o2.holes.push(archPath(THREE.Path, q.x, q.w, q.h));
    const e = new THREE.ExtrudeGeometry(o2, { depth: q.d || 0.46, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 14 }); e.translate(0, 0, -(q.d || 0.46) + 0.12); g.add(mesh(e, M.trim), box(0.34, 0.42, 0.16, M.trim, q.x, q.h + 0.18, 0.1, 0.03));
  }
  r.s.add(g); return g;
}
export function vault(r, mat, x, z, w, L, h, rise, along = 'z', ribs = 0) {
  const n = 20, m = Math.max(2, Math.round(L / 1.5)), p = [], u = [], ix = []; let len = 0, px, py;
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, xx = Math.cos(a) * w / 2, yy = h + Math.sin(a) * rise; if (i) len += Math.hypot(xx - px, yy - py); px = xx; py = yy; for (let j = 0; j <= m; j++) { p.push(xx, yy, (j / m - 0.5) * L); u.push((j / m) * L, len); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const G = group(x, 0, z, along === 'x' ? Math.PI / 2 : 0), v = mesh(g, mat); v.castShadow = false; G.add(v);
  for (let k = 0; k < ribs; k++) { const zz = ((k + 0.5) / ribs - 0.5) * L, s = new THREE.Shape(); s.absellipse(0, h, w / 2 + 0.05, rise + 0.05, 0, Math.PI, false); s.absellipse(0, h, w / 2 - 0.2, rise - 0.2, Math.PI, 0, true); const e = new THREE.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false, curveSegments: 18 }); e.translate(0, 0, zz - 0.17); const q = mesh(e, M.trim); q.castShadow = false; G.add(q); for (const t of [-1, 1]) G.add(box(0.24, h, 0.38, M.trim, t * (w / 2 - 0.08), h / 2, zz, 0.02), box(0.32, 0.14, 0.48, M.trim, t * (w / 2 - 0.08), h, zz, 0.02), box(0.32, 0.2, 0.48, M.trim, t * (w / 2 - 0.08), 0.1, zz, 0.02)); }
  r.s.add(G); return G;
}
export function floor(r, mat, x, z, w, d, y = 0) { const g = new THREE.PlaneGeometry(w, d), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * w + x, u.getY(i) * d + z); g.rotateX(-Math.PI / 2); const m = mesh(g, mat, x, y, z); m.castShadow = false; r.s.add(m); return m; }
let aoM;
export function ao(r, x, z, ry, w, k = 0.7) {
  aoM ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x020304, opacity: 0.72, alphaMap: tex(canvas(8, 128, c => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#000'); g.addColorStop(0.55, '#222'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, 8, 128); }), { srgb: false }) });
  const g = group(x, 0, z, ry), a = plane(w, k, aoM, 0, k / 2, 0.034), b = plane(w, k, aoM, 0, 0.012, k / 2); b.rotation.x = -Math.PI / 2; for (const q of [a, b]) { q.receiveShadow = false; q.renderOrder = 1; } const uv = b.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, 1 - uv.getY(i)); g.add(a, b); r.s.add(g);
}
let blobM;
export function blob(r, x, z, w, d, y = 0.014) { blobM ||= new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x020304, opacity: 0.75, alphaMap: tex(canvas(128, 128, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128); const g = c.createRadialGradient(64, 64, 18, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }), { srgb: false }) }); const m = plane(w * 1.45, d * 1.45, blobM, x, y, z); m.rotation.x = -Math.PI / 2; m.receiveShadow = false; m.renderOrder = 1; r.s.add(m); }

export function octa(r, mat, tile, cx, cz, ap, h, rise, holes, ocu, step = M.slab) {
  const side = 2 * ap * Math.tan(Math.PI / 8), R = ap / Math.cos(Math.PI / 8);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = cx + Math.sin(a) * ap, z = cz + Math.cos(a) * ap, q = holes[i]; wall(r, mat, x, z, a + Math.PI, side, h, { holes: q ? [q] : [], tile, th: 1.2 }); if (!q) ao(r, x, z, a + Math.PI, side); const b = a + Math.PI / 8, px = cx + Math.sin(b) * (R - 0.06), pz = cz + Math.cos(b) * (R - 0.06); r.s.add(cyl(0.15, 0.15, h, M.trim, px, h / 2, pz, 14), cyl(0.23, 0.16, 0.24, M.trim, px, h - 0.08, pz, 14), cyl(0.21, 0.25, 0.26, M.trim, px, 0.13, pz, 14)); }
  const g = new THREE.SphereGeometry(1, 8, 12, Math.PI / 8 + Math.PI / 2, Math.PI * 2, ocu, Math.PI / 2 - ocu); g.scale(R, rise, R);
  const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 8 * side, u.getY(i) * R * 1.4); const dm = mesh(flip(g), mat, cx, h, cz); dm.castShadow = false; r.s.add(dm);
  const co = new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.18, 8, 1, true, Math.PI / 8), ci = mesh(flip(co), M.trim, cx, h, cz); r.s.add(ci);
  for (let i = 0; i < 8; i++) { const b = i * Math.PI / 4 + Math.PI / 8, pts = []; for (let k = 0; k <= 10; k++) { const th = ocu + (Math.PI / 2 - ocu) * k / 10; pts.push([cx + Math.sin(b) * Math.sin(th) * (R - 0.04), h + Math.cos(th) * rise, cz + Math.cos(b) * Math.sin(th) * (R - 0.04)]); } const t = tube(pts, 0.085, M.trim, 18); t.castShadow = false; r.s.add(t); }
  const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const b = i * Math.PI / 4 + Math.PI / 8; s[i ? 'lineTo' : 'moveTo'](Math.sin(b) * R, Math.cos(b) * R); } const fg = new THREE.ShapeGeometry(s); fg.rotateX(-Math.PI / 2); const f = mesh(fg, step, cx, 0, cz); f.castShadow = false; r.s.add(f);
}

export function freeze(r) {
  r.s.updateMatrixWorld(true); const by = new Map(), rm = [];
  r.s.traverse(o => { if (!o.isMesh) return; const g = o.geometry, k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, !!g.index].join(); by.has(k) ? by.get(k).push(o) : by.set(k, [o]); });
  const out = new THREE.Group(), sp = []; r.s.traverse(o => { if (o.isSprite) sp.push(o); });
  for (const L of by.values()) { const m = mergeGeometries(L.map(o => { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); if (!g.attributes.normal) g.computeVertexNormals(); return g; })); if (!m) { console.warn('merge'); continue; } const n = new THREE.Mesh(m, L[0].material); n.castShadow = L[0].castShadow; n.receiveShadow = L[0].receiveShadow; n.renderOrder = L[0].renderOrder; n.matrixAutoUpdate = false; out.add(n); }
  for (const q of sp) { const p = q.getWorldPosition(V()); out.attach(q); q.position.copy(p); }
  r.g.remove(r.s); r.s = out; r.g.add(out);
}

const INK = [[1, 0.55, 0.16], [0.25, 1, 0.5], [0.3, 0.62, 1], [1, 0.72, 0.5]];
export function ink(kind, w, h, px, draw, x, y, z, ry = 0, rx = 0) {
  const c = canvas(px, Math.round(px * h / w), (q, W, H) => { q.fillStyle = q.strokeStyle = '#fff'; q.lineCap = q.lineJoin = 'round'; q.textAlign = 'center'; q.textBaseline = 'middle'; draw(q, W, H); });
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { m: { value: tex(c, { srgb: false }) }, fl: U.flame, lp: U.lp, t: U.t, c: { value: new THREE.Vector3(...INK[kind]) }, k: { value: kind } },
    vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'uniform sampler2D m;uniform vec4 fl;uniform vec3 lp,c;uniform float t,k;varying vec2 u;varying vec3 w;void main(){float a=texture2D(m,u).a;float f=k<.5?fl.x:k<1.5?fl.y:k<2.5?fl.z:0.;f=max(f,fl.w);float d=distance(w,lp);a*=f*smoothstep(7.5,2.2,d)*(.86+.14*sin(t*2.3+w.x*5.+w.y*7.));if(a<.004)discard;gl_FragColor=vec4(c*1.7,a);}' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.renderOrder = 3; return m;
}
export const GLY = ['ancla', 'pez', 'estrella', 'luna', 'gaviota', 'barco'];
export function glyph(c, i, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineWidth = 7; c.lineCap = c.lineJoin = 'round';
  const P = (...a) => { c.beginPath(); a.forEach((p, k) => c[k ? 'lineTo' : 'moveTo'](p[0], p[1])); };
  if (i === 0) { c.beginPath(); c.arc(0, -34, 9, 0, 7); c.stroke(); P([0, -24], [0, 40]); c.stroke(); P([-18, -12], [18, -12]); c.stroke(); c.beginPath(); c.arc(0, 6, 34, 0.25, Math.PI - 0.25); c.stroke(); P([-42, 8], [-33, 15], [-26, 5]); c.stroke(); P([42, 8], [33, 15], [26, 5]); c.stroke(); }
  else if (i === 1) { c.beginPath(); c.moveTo(-38, 0); c.quadraticCurveTo(-8, -32, 22, 0); c.quadraticCurveTo(-8, 32, -38, 0); c.stroke(); P([22, 0], [42, -18], [38, 0], [42, 18], [22, 0]); c.stroke(); c.beginPath(); c.arc(-20, -4, 4, 0, 7); c.fill(); }
  else if (i === 2) { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, r = k % 2 ? 17 : 42; c[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); }
  else if (i === 3) { c.beginPath(); c.arc(0, 0, 38, 0.6, Math.PI * 2 - 0.6); c.arc(17, 0, 25, Math.PI * 2 - 1.05, 1.05, true); c.closePath(); c.stroke(); }
  else if (i === 4) { c.beginPath(); c.moveTo(-44, -4); c.quadraticCurveTo(-22, -34, 0, 4); c.quadraticCurveTo(22, -34, 44, -4); c.stroke(); c.beginPath(); c.moveTo(-14, 22); c.quadraticCurveTo(0, 34, 14, 22); c.stroke(); }
  else { P([-40, 14], [40, 14], [26, 36], [-26, 36], [-40, 14]); c.stroke(); P([0, 14], [0, -40]); c.stroke(); P([8, 4], [8, -32], [34, 4], [8, 4]); c.stroke(); P([-8, 4], [-8, -22], [-28, 4], [-8, 4]); c.stroke(); }
  c.restore();
}

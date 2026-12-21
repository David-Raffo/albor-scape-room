import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export function rng(s) {
  return () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function fbm(w, h, fx, fy, oct, seed = 1) {
  const out = new Float32Array(w * h);
  const r = rng(seed);
  let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const gx = Math.max(1, Math.round(fx * 2 ** o)), gy = Math.max(1, Math.round(fy * 2 ** o));
    if (gx > w || gy > h) break;
    const g = new Float32Array(gx * gy);
    for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < h; y++) {
      const v = y / h * gy, y0 = v | 0, y1 = (y0 + 1) % gy;
      let ty = v - y0; ty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < w; x++) {
        const u = x / w * gx, x0 = u | 0, x1 = (x0 + 1) % gx;
        let tx = u - x0; tx = tx * tx * (3 - 2 * tx);
        const a = g[y0 * gx + x0], b = g[y0 * gx + x1], c = g[y1 * gx + x0], d = g[y1 * gx + x1];
        out[y * w + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
      }
    }
    sum += amp; amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d', { willReadFrequently: false }), w, h, c);
  return c;
}

export function tex(c, { srgb = true, rep, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}

export function pixels(w, h, fn) {
  return canvas(w, h, ctx => {
    const im = ctx.createImageData(w, h), d = im.data, o = [0, 0, 0];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      fn(x, y, o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
  });
}

const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];

function wood(dark, light, seed, w = 512, h = 512) {
  const A = hex(dark), B = hex(light);
  const warp = fbm(w, h, 2, 5, 4, seed), fine = fbm(w, h, 3, 128, 2, seed + 1), big = fbm(w, h, 1, 4, 3, seed + 2);
  const v = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const ring = 0.5 + 0.5 * Math.sin((y / h * 6 + warp[i] * 3.2) * Math.PI * 4);
    v[i] = clamp(0.2 + ring * 0.32 + (fine[i] - 0.5) * 0.75 + (big[i] - 0.5) * 0.7);
  }
  const map = pixels(w, h, (x, y, o) => { const t = v[y * w + x]; for (let k = 0; k < 3; k++) o[k] = lerp(A[k], B[k], t); });
  const bump = pixels(w, h, (x, y, o) => { o[0] = o[1] = o[2] = 120 + v[y * w + x] * 110; });
  return { map, bump };
}

export const M = {};
export const FONT = { body: 'Alegreya, Georgia, serif', sans: '"Julius Sans One", "Gill Sans", sans-serif', hand: 'Caveat, cursive' };

export function glassMat(color = 0xdff2ff, base = 0.06, gain = 1.4, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.04, metalness: 0, transparent: true, opacity: base, depthWrite: false, envMapIntensity: 1.6, ...extra });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
      `float gl = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.333));
       float fr = pow(clamp(1.0 - abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 3.0);
       diffuseColor.a = clamp(opacity + gl * ${gain.toFixed(2)} + fr * 0.28, 0.0, 1.0);
       #include <opaque_fragment>`);
  };
  return m;
}

export async function buildMaterials(tick) {
  const std = o => new THREE.MeshStandardMaterial(o);
  const wn = wood(0x3a1d10, 0x92582f, 11), ok = wood(0x5b3a1e, 0xb07c46, 21), tk = wood(0x24130b, 0x5c3820, 31);
  await tick();
  const wm = (w, rx, ry, rough, extra = {}) => std({ map: tex(w.map, { rep: [rx, ry] }), bumpMap: tex(w.bump, { srgb: false, rep: [rx, ry] }), bumpScale: 0.7, roughness: rough, ...extra });
  M.walnut = wm(wn, 1, 1, 0.42);
  M.walnutV = wm(wn, 1, 1, 0.42); for (const t of [M.walnutV.map, M.walnutV.bumpMap]) { t.rotation = Math.PI / 2; }
  M.dark = wm(tk, 1, 1, 0.4);
  M.oak = wm(ok, 1, 1, 0.5);

  const S = 1024, n = 8, pw = S / n, pl = pw * 4;
  const herr = canvas(S, S, ctx => {
    const r = rng(5);
    ctx.fillStyle = '#2a170c'; ctx.fillRect(0, 0, S, S);
    for (let k = -2; k < 3; k++) for (let i = -8; i < 18; i++) {
      for (let d = 0; d < 2; d++) {
        const bx = i * pw + k * pl * 2 + (d ? pl : 0), by = i * pw;
        for (const oy of [-S, 0, S]) for (const ox of [-S, 0, S]) {
          const x = bx + ox, y = by + oy;
          if (x > S + pl || x < -pl * 1.2 || y > S + pl || y < -pl * 1.2) continue;
          ctx.save();
          ctx.beginPath();
          const seed = ((i * 7 + k * 13 + d * 3) % 16 + 16) % 16;
          const sx = (seed * 67) % 380, sy = (seed * 131) % 400;
          if (d) { ctx.translate(x + pw, y - pl + pw); ctx.rotate(Math.PI / 2); ctx.translate(0, 0); } else ctx.translate(x, y);
          ctx.rect(1, 1, pl - 2, pw - 2); ctx.clip();
          ctx.drawImage(ok.map, 0, sy, 512, 100, 0, 0, pl, pw);
          ctx.fillStyle = `rgba(${seed % 3 ? '50,22,8' : '20,10,4'},${0.12 + (seed / 16) * 0.38})`;
          ctx.fillRect(0, 0, pl, pw);
          ctx.strokeStyle = 'rgba(12,5,2,.75)'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, pl, pw);
          ctx.restore();
        }
      }
    }
  });
  await tick();
  const scuff = fbm(512, 512, 6, 6, 5, 8);
  const rough = pixels(512, 512, (x, y, o) => { const v = 80 + scuff[y * 512 + x] * 120; o[0] = 0; o[1] = v; o[2] = 0; });
  M.floor = std({ map: tex(herr, { rep: [8, 8] }), bumpMap: tex(herr, { srgb: false, rep: [8, 8] }), bumpScale: 1.1, roughnessMap: tex(rough, { srgb: false, rep: [2, 2] }), roughness: 0.75 });

  const pn = fbm(512, 512, 40, 40, 3, 9), stain = fbm(512, 512, 3, 3, 4, 77);
  const pb = pixels(512, 512, (x, y, o) => { o[0] = o[1] = o[2] = 100 + pn[y * 512 + x] * 100; });
  const pc = pixels(512, 512, (x, y, o) => { const v = 0.8 + stain[y * 512 + x] * 0.25; o[0] = 214 * v; o[1] = 203 * v; o[2] = 184 * v; });
  M.plaster = std({ map: tex(pc, { rep: [2, 2] }), bumpMap: tex(pb, { srgb: false, rep: [6, 6] }), bumpScale: 0.6, roughness: 0.95 });
  M.paint = std({ color: 0x1d4a4b, roughness: 0.5, bumpMap: tex(wn.bump, { srgb: false, rep: [1, 1] }), bumpScale: 0.25 });
  M.paintD = std({ color: 0x12302f, roughness: 0.55, bumpMap: tex(wn.bump, { srgb: false, rep: [1, 1] }), bumpScale: 0.25 });
  await tick();

  const br = fbm(256, 256, 4, 120, 2, 14), sm = fbm(256, 256, 5, 5, 4, 15);
  const brr = pixels(256, 256, (x, y, o) => { const i = y * 256 + x; o[1] = 70 + br[i] * 70 + sm[i] * 80; o[0] = 0; o[2] = 255; });
  const brt = tex(brr, { srgb: false, rep: [1, 1] });
  M.brass = std({ color: 0xc99a4e, emissive: 0x3a2208, emissiveIntensity: 0.55, metalness: 0.9, roughness: 0.62, roughnessMap: brt });
  M.brassD = std({ color: 0x80602f, metalness: 1, roughness: 0.8, roughnessMap: brt });
  M.steel = std({ color: 0xaab4ba, metalness: 1, roughness: 0.6, roughnessMap: brt });
  M.silver = std({ color: 0xbcc6d0, metalness: 1, roughness: 0.5, roughnessMap: brt });
  M.cream = std({ color: 0xd9cdaf, roughness: 0.32 });
  M.enamel = std({ color: 0x2c6764, roughness: 0.25 });
  M.red = std({ color: 0xb23a20, roughness: 0.35 });
  M.black = std({ color: 0x14130f, roughness: 0.35 });
  M.rubber = std({ color: 0x1b1a18, roughness: 0.8 });
  M.paper = std({ color: 0xe9dfc6, roughness: 0.9 });
  M.leather = std({ color: 0x4b1f16, roughness: 0.55, bumpMap: tex(pb, { srgb: false, rep: [3, 3] }), bumpScale: 0.8 });
  M.green = std({ color: 0x2f4a33, roughness: 0.6, bumpMap: tex(pb, { srgb: false, rep: [3, 3] }), bumpScale: 0.5 });
  M.velvet = new THREE.MeshPhysicalMaterial({ color: 0x8f4a16, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xe0a050), sheenRoughness: 0.5, side: THREE.DoubleSide });
  M.oil = std({ color: 0xd9a51c, roughness: 0.38, side: THREE.DoubleSide });
  M.glass = glassMat();
  M.water = glassMat(0x59c6d6, 0.55, 1.0, { emissive: 0x0b5a6a, emissiveIntensity: 0.6 });
  await tick(); stoneMats(std); await tick();
  M.hit = new THREE.MeshBasicMaterial({ visible: false });
}

export const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

export function mesh(geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true;
  return m;
}
export function box(w, h, d, mat, x = 0, y = 0, z = 0, r = 0.008) {
  const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d);
  if (mat && mat.map && r > 0) boxUV(g);
  return mesh(g, mat, x, y, z);
}
export function boxUV(g, s = 0.8) {
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
  g.computeBoundingBox();
  const b = g.boundingBox.getSize(new THREE.Vector3());
  const o = (b.x * 7.13 + b.y * 3.7 + b.z * 1.9) % 1;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let a, c;
    if (ax > ay && ax > az) { a = p.getZ(i); c = p.getY(i); if (b.y > b.z) [a, c] = [c, a]; }
    else if (ay > az) { a = p.getX(i); c = p.getZ(i); if (b.z > b.x) [a, c] = [c, a]; }
    else { a = p.getX(i); c = p.getY(i); if (b.y > b.x) [a, c] = [c, a]; }
    u.setXY(i, a * s + o, c * s * 1.6 + o * 2.3);
  }
}
export const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 32) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
export const sph = (r, mat, x = 0, y = 0, z = 0, s = 24) => mesh(new THREE.SphereGeometry(r, s, Math.ceil(s * 0.7)), mat, x, y, z);
export const tor = (R, r, mat, x = 0, y = 0, z = 0, arc = Math.PI * 2) => mesh(new THREE.TorusGeometry(R, r, 12, 48, arc), mat, x, y, z);
export const lathe = (pts, mat, x = 0, y = 0, z = 0, seg = 40) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat, x, y, z);
export const tube = (pts, r, mat, seg = 40) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 10), mat);
export const plane = (w, h, mat, x = 0, y = 0, z = 0) => mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, false);
export function group(x = 0, y = 0, z = 0, ry = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return g; }
export const pic = (w, h, px, draw, o = {}, x = 0, y = 0, z = 0) => {
  const c = canvas(px, Math.round(px * h / w), draw);
  const m = plane(w, h, new THREE.MeshStandardMaterial({ map: tex(c), roughness: o.rough ?? 0.75, metalness: o.metal ?? 0, transparent: !!o.alpha, emissive: o.emi ? 0xffffff : 0, emissiveMap: o.emi ? tex(c) : null, emissiveIntensity: o.emi ?? 0 }), x, y, z);
  m.userData.canvas = c;
  return m;
};

let puffT;
export function puffTex() {
  if (puffT) return puffT;
  const s = 128, n = fbm(s, s, 4, 4, 4, 41);
  const c = canvas(s, s, ctx => {
    const im = ctx.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const i = y * s + x, d = Math.hypot(x - 64, y - 64) / 64;
      const a = smooth(1, 0.15, d + (n[i] - 0.5) * 0.7);
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 190 + n[i] * 65; im.data[i * 4 + 3] = a * 255 * smooth(1, 0.8, d);
    }
    ctx.putImageData(im, 0, 0);
  });
  return puffT = tex(c);
}
let glowT;
export function glowTex() {
  return glowT ||= tex(canvas(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,.45)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }));
}
export function halo(color, size, op = 1, x = 0, y = 0, z = 0) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op }));
  s.scale.setScalar(size); s.position.set(x, y, z); return s;
}
export function puff(color, size, op, x, y, z) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color, depthWrite: false, transparent: true, opacity: op, rotation: (x * 97 + y * 31 + z * 57) % 6 }));
  s.scale.setScalar(size); s.position.set(x, y, z); return s;
}

export function wheel(cells, r, w, draw, bg = '#ece2c8') {
  const g = new THREE.Group(), n = cells.length;
  const hh = 2 * r * Math.tan(Math.PI / n), spin = new THREE.Group();
  const atlas = canvas(128 * n, 128, c => cells.forEach((v, i) => {
    c.save(); c.translate(i * 128, 0); c.beginPath(); c.rect(0, 0, 128, 128); c.clip();
    const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#b7a98a'); gr.addColorStop(0.15, bg); gr.addColorStop(0.85, bg); gr.addColorStop(1, '#b7a98a');
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128); draw(c, v, 64, 64); c.restore();
  }));
  const mat = new THREE.MeshStandardMaterial({ map: tex(atlas), roughness: 0.5, emissive: 0xffffff, emissiveMap: tex(atlas), emissiveIntensity: 0.2 });
  for (let i = 0; i < n; i++) {
    const p = new THREE.PlaneGeometry(w, hh), u = p.attributes.uv;
    for (let k = 0; k < 4; k++) u.setX(k, (i + u.getX(k) * 0.96 + 0.02) / n);
    const m = mesh(p, mat, 0, 0, 0, false), a = i * Math.PI * 2 / n;
    m.position.set(0, Math.sin(a) * r, Math.cos(a) * r); m.rotation.x = -a; spin.add(m);
  }
  for (const s of [-1, 1]) { const e = cyl(r * 1.03, r * 1.03, 0.006, M.brass, s * (w / 2 + 0.002), 0, 0, 40); e.rotation.z = Math.PI / 2; spin.add(e); }
  g.add(spin);
  g.userData = { spin, n, cur: 0 };
  g.userData.angle = i => i * Math.PI * 2 / n;
  spin.rotation.x = 0;
  return g;
}

function stoneMats(std) {
  const S = 1024, n1 = fbm(S, S, 5, 5, 6, 61), n2 = fbm(S, S, 48, 48, 3, 62), n3 = fbm(S, S, 3, 3, 4, 63);
  const make = (rows, minW, maxW, mortar, seed, jit) => {
    const r = rng(seed), rh = S / rows, R = [];
    for (let i = 0; i < rows; i++) { const c = []; let x = 0; while (x < S) { let w = minW + r() * (maxW - minW); if (S - x - w < minW) w = S - x; c.push([x, w, r(), r()]); x += w; } R.push([Math.floor(r() * S), c]); }
    const col = canvas(S, S, ctx => { const im = ctx.createImageData(S, S), d = im.data; for (let y = 0; y < S; y++) { const row = R[Math.min(rows - 1, y / rh | 0)], yy = y % rh; let k = 0; for (let x = 0; x < S; x++) { const i = y * S + x, xx = (x + row[0]) % S; if (xx === 0) k = 0; while (k < row[1].length - 1 && xx >= row[1][k][0] + row[1][k][1]) k++; if (xx < row[1][k][0]) k = 0; while (k < row[1].length - 1 && xx >= row[1][k][0] + row[1][k][1]) k++; const b = row[1][k], e = Math.min(xx - b[0], b[0] + b[1] - xx, yy, rh - yy) + (n1[i] - 0.5) * jit + (n2[i] - 0.5) * 5; const m = smooth(mortar * 0.4, mortar * 1.5, e), v = m * (0.62 + b[2] * 0.26 + (n1[i] - 0.5) * 0.55 + (n2[i] - 0.5) * 0.3) + (1 - m) * 0.2, g = smooth(0.52, 0.72, n3[i]) * 0.35; d[i * 4] = 255 * clamp(v * (1 + b[3] * 0.06 - g * 0.5)); d[i * 4 + 1] = 255 * clamp(v * (0.96 - g * 0.12)); d[i * 4 + 2] = 255 * clamp(v * (0.9 - b[3] * 0.06 - g * 0.32)); d[i * 4 + 3] = 255 * clamp(m * (0.55 + b[2] * 0.2) + (n1[i] - 0.5) * 0.4 * m + (n2[i] - 0.5) * 0.22 * m + 0.1, 0.02, 1); } } ctx.putImageData(im, 0, 0); im.keep = 1; make.d = d; });
    const d = make.d, bump = pixels(S, S, (x, y, o) => { o[0] = o[1] = o[2] = d[(y * S + x) * 4 + 3]; });
    const flat = pixels(S, S, (x, y, o) => { const i = (y * S + x) * 4; o[0] = d[i]; o[1] = d[i + 1]; o[2] = d[i + 2]; });
    return { map: flat, bump };
  };
  const wall = make(7, 170, 330, 9, 5, 16), slab = make(4, 230, 420, 7, 9, 10);
  const T = 12, ts = S / T, tr = rng(7), tones = Array.from({ length: T * T }, () => [0.62 + tr() * 0.5, tr() - 0.5, tr() - 0.5]);
  const tile = pixels(S, S, (x, y, o) => { const c = tones[(y / ts | 0) * T + (x / ts | 0)], u = x % ts, v = y % ts, e = Math.min(u, ts - u, v, ts - v), m = smooth(1.5, 4, e), q = m * c[0] * (0.9 + n1[y * S + x] * 0.3) + (1 - m) * 0.3; o[0] = o[1] = o[2] = Math.min(255, q * 210); });
  const tileB = pixels(S, S, (x, y, o) => { const c = tones[(y / ts | 0) * T + (x / ts | 0)], u = x % ts, v = y % ts, e = Math.min(u, ts - u, v, ts - v), m = smooth(0.5, 7, e); o[0] = o[1] = o[2] = m * (150 + (u / ts - 0.5) * c[1] * 90 + (v / ts - 0.5) * c[2] * 90) + (n1[y * S + x] - 0.5) * 30; });
  const X = (c, rep, srgb) => tex(c, { srgb, rep: [rep, rep], aniso: 6 });
  const wm = X(wall.map, 1 / 2.5, true), wb = X(wall.bump, 1 / 2.5, false), sm = X(slab.map, 1 / 3, true), sb = X(slab.bump, 1 / 3, false), tm = X(tile, 1 / 1.3, true), tb = X(tileB, 1 / 1.3, false);
  M.stone = std({ map: wm, bumpMap: wb, bumpScale: 3, roughness: 0.86, color: 0xc4bba9 });
  const st = c => { const m = M.stone.clone(); m.color.setHex(c); return m; };
  M.stoneB = st(0xb4b8ae); M.stoneC = st(0x9db4ac); M.stoneD = st(0x8f9fc0); M.stoneE = st(0xd2a47c); M.stoneF = st(0x8b88b4); { const pm = M.plaster.map.clone(), pb2 = M.plaster.bumpMap.clone(); pm.repeat.setScalar(0.6); pb2.repeat.setScalar(1.6); M.trim = std({ map: pm, bumpMap: pb2, bumpScale: 1.4, roughness: 0.78, color: 0xb9ab92 }); }
  M.slab = std({ map: sm, bumpMap: sb, bumpScale: 2.4, roughness: 0.62, color: 0xb0a798 }); M.slabWet = M.slab.clone(); M.slabWet.color.setHex(0x7f938c); M.slabWet.roughness = 0.24;
  const tl = c => std({ map: tm, bumpMap: tb, bumpScale: 1.6, roughness: 0.2, color: c });
  M.tileB = tl(0x2f8a86); M.tileC = tl(0x3f9c74); M.tileD = tl(0x2f56a8); M.tileE = tl(0xb0502a); M.tileF = tl(0x5a4a9a);
}

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { V, M, clamp, lerp, rng, buildMaterials, box, cyl, sph, tor, halo, glow, glassMat, group } from './util.js';
import { U, ROOMS, SEG, BOXES, LIGHTS, zoneOf, floorY, freeze } from './level.js';
import { R, FL, GEO, gx, gz, buildAll } from './rooms.js';
import { buildEnd } from './ending.js';
import * as A from './audio.js';
import { TOUCH, TIPS, joy, eye, setupTouch, wide } from './touch.js';
import { NOTES, END, MES } from './text.js';

const $ = s => document.querySelector(s), KEY = 'albor-v1';
const fresh = () => ({ papers: [], lantern: false, lev: [0, 0, 0, 0, 0], doorA: false, glyph: [4, 5, 2], doorE: false, lvl: 8, gG: false, gB: false, beam: false, mir: 52, dome: false, hid: false, turn: [4, 8, 5], stage: false, wick: false, far: [-1, -1, -1, -1, -1], doorN: false, date: [0, 1, 0, 0, 0, 0], open: false, dawn: false, end: false, fl: 0, t: 0, hints: {}, tut: [], seen: 0, pos: [0.4, 11.4, 2.75, 0] });
let S = fresh(), saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { }
const save = () => { if (playing) S.pos = [P.x, P.z, P.yaw, P.pitch]; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
let prefs = { q: TOUCH ? 1 : 2, vol: 1, mute: false, sens: 1, marks: true }; try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(KEY + '-p')) }; } catch { }
const savePrefs = () => { try { localStorage.setItem(KEY + '-p', JSON.stringify(prefs)); } catch { } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance', stencil: false });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070a); scene.fog = new THREE.FogExp2(0x0a1216, 0.032);
const cam = new THREE.PerspectiveCamera(66, 1, 0.06, 90); cam.rotation.order = 'YXZ'; scene.add(cam);
const tweens = [], hots = []; const wait = ms => new Promise(r => setTimeout(r, ms));
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const tw = (d, fn, e = ease) => new Promise(res => tweens.push({ t: 0, d, fn, e, res }));
const P = { x: 0.4, z: 11.4, y: 2.4, yaw: 2.75, pitch: 0, vx: 0, vz: 0, bob: 0, st: 0 };
const keys = {}; let playing = false, view = null, busy = 0, END_S = null, ending = 0, endK = 0, envs = {}, comp, rpass, bloom, scale = 1, zone = 'A';
const cur = { p: V(), q: new THREE.Quaternion(), f: 66 };

const prog = async (p, s) => { $('#lv').setAttribute('y', 80 - p * 80); if (s) $('#lt').textContent = s; await new Promise(r => setTimeout(r, 0)); };

const pool = [], spot = new THREE.SpotLight(0xffa850, 0, 13, 1.08, 0.95, 1.35), near = new THREE.PointLight(0xffa850, 0, 4.5, 1.3);
function lights() {
  scene.add(new THREE.HemisphereLight(0x6f86a8, 0x4a3524, 0.42));
  for (let i = 0; i < 5; i++) { const l = new THREE.PointLight(0xffffff, 0, 7, 1.5); pool.push({ l, s: null, k: 0 }); scene.add(l); }
  spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0008; spot.shadow.normalBias = 0.03; spot.shadow.camera.near = 0.15; spot.shadow.camera.far = 13; spot.shadow.radius = 3; scene.add(spot, spot.target, near);
}
const flick = (s, t) => s.fl ? 0.9 + 0.07 * Math.sin(t * 9 + s.p.x * 7) + 0.05 * Math.sin(t * 21 + s.p.z * 3) : 1;
function lampTick(dt, snap) {
  const vis = visible(zone), t = U.t.value, eye = cam.position;
  const L = LIGHTS.filter(s => vis.includes(s.z)).map(s => ({ s, d: s.p.distanceTo(eye) - (s.z === zone ? 2.5 : 0) - s.i * 0.15 })).sort((a, b) => a.d - b.d).slice(0, pool.length).map(o => o.s);
  for (const p of pool) { if (p.s && !L.includes(p.s)) { p.k = snap ? 0 : p.k - dt * 3; if (p.k <= 0) { p.k = 0; p.s = null; } } }
  for (const s of L) if (!pool.some(p => p.s === s)) { const f = pool.find(p => !p.s); if (f) { f.s = s; f.k = 0; f.l.position.copy(s.p); f.l.color.copy(s.c); f.l.distance = s.dist; } }
  for (const p of pool) { if (p.s && L.includes(p.s)) p.k = Math.min(1, snap ? 1 : p.k + dt * 3); p.l.intensity = p.s ? p.s.i * 1.7 * p.k * flick(p.s, t) * (p.s.amp ?? 1) : 0; }
}
function visible(z) {
  const a = S.doorA, e = S.doorE, n = S.doorN, h = S.hid, o = { A: ['A'], S: ['S', 'B'], B: ['B', 'S', 'W', 'C'], W: ['W', 'B', 'C'], C: ['C', 'W', 'B'], O: ['O', 'D', 'B', 'W', 'C'], D: ['D', 'O', 'B', 'W'], N: ['N', 'F', 'B', 'S'], F: ['F', 'N', 'B', 'S'], H: ['H', 'C', 'E'], E: ['E', 'H', 'C'] }[z] || ['B'];
  if (z === 'A' && a) o.push('S', 'B'); if (z === 'S' && a) o.push('A'); if ('SBWC'.includes(z)) { if (e && z !== 'S') o.push('O', 'D'); if (n && z !== 'W' && z !== 'C') o.push('N', 'F'); } if (z === 'B' && a) o.push('A'); if (z === 'C' && (h || R.dis.value > 0)) o.push('H', 'E'); return o;
}
let visKey = '';
function rooms() { const v = visible(zone), k = v.join(); if (k !== visKey) { visKey = k; for (const id in ROOMS) ROOMS[id].g.visible = v.includes(id); } const e = envs[zone] || envs.B; if (e && scene.environment !== e) scene.environment = e; }

const Grade = { uniforms: { tDiffuse: { value: null }, t: U.t }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D tDiffuse;uniform float t;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23))+t)*43758.54);}void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*vec3(.90,.98,1.10)+vec3(0.,.006,.012),(1.-l)*.5);c=mix(c,c*vec3(1.05,1.,.93),l*.6);vec2 d=(u-.5)*vec2(1.05,1.);c*=1.-smoothstep(.34,.88,length(d))*.55;c+=(h(gl_FragCoord.xy)-.5)*.016;gl_FragColor=vec4(c,1.);}' };
function setupPost() {
  const q = prefs.q, base = (TOUCH ? [1, 1.35, 1.8] : [0.8, 1, 1.5])[q], pr = Math.min(window.devicePixelRatio || 1, base) * (q === 0 ? 0.85 : 1) * scale, w = innerWidth, h = innerHeight; comp?.dispose(); comp?.passes.forEach(p => p.dispose?.());
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); cam.aspect = w / h; if (dust) dust.material.uniforms.h.value = h * pr;
  comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(Math.max(2, w * pr), Math.max(2, h * pr), { type: THREE.HalfFloatType, samples: [0, 2, 4][q] })); comp.setPixelRatio(pr); comp.setSize(w, h);
  comp.addPass(rpass = new RenderPass(END_S && ending ? END_S.s : scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.4, 0.65, 1.0); const HP = bloom.materialHighPassFilter; HP.fragmentShader = HP.fragmentShader.replace(/vec4 texel = texture2D\( tDiffuse, vUv \);/, 'vec4 texel = texture2D( tDiffuse, vUv ); if (!(dot(texel.rgb, vec3(1.0)) >= 0.0)) texel = vec4(0.0); texel = min(texel, vec4(30.0));'); const ss = bloom.setSize.bind(bloom); bloom.setSize = (a, b) => ss(a / 2, b / 2); bloom.setSize(w * pr, h * pr);
  comp.addPass(bloom); comp.addPass(new OutputPass()); comp.addPass(new ShaderPass(Grade)); if (spot.castShadow !== (q === 2)) { spot.castShadow = q === 2; }
  $('#qual').textContent = 'Gráficos: ' + ['básicos', 'medios', 'altos'][q]; $('#qual2').textContent = ['Básica', 'Media', 'Alta'][q];
}

let dust, hand, flameS, flameH;
function buildDust() {
  const n = 220, p = new Float32Array(n * 3), r = rng(9); for (let i = 0; i < n; i++) p.set([r() * 8, r() * 4, r() * 8], i * 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  dust = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: U.t, h: { value: 700 }, o: { value: V() }, c: U.lc }, vertexShader: 'uniform float t,h;uniform vec3 o;varying float a;void main(){vec3 p=position;float s=p.x*17.+p.z*31.;p+=vec3(sin(t*.11+s),t*.03+sin(t*.08+s*1.7)*.4,cos(t*.09+s*.7))*.3;p=mod(p-o,vec3(8.,4.,8.))+o-vec3(4.,1.7,4.);vec4 m=viewMatrix*vec4(p,1.);a=(.5+.5*sin(t*.5+s*3.))*smoothstep(.3,1.,-m.z)*smoothstep(4.,2.5,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=h*.0046/-m.z;}', fragmentShader: 'uniform vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4((c*.6+.3)*smoothstep(.5,.05,d)*a*.4,1.);}' })); dust.frustumCulled = false; dust.renderOrder = 10; scene.add(dust);
}
function buildHand() {
  hand = new THREE.Group(); const g = new THREE.Group(); hand.add(g); g.add(cyl(0.05, 0.058, 0.016, M.brass, 0, -0.075, 0, 24), cyl(0.045, 0.05, 0.02, M.brassD, 0, -0.06, 0, 24), cyl(0.03, 0.052, 0.03, M.brass, 0, 0.078, 0, 24), cyl(0.014, 0.028, 0.02, M.brass, 0, 0.1, 0, 16)); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; g.add(cyl(0.0035, 0.0035, 0.13, M.brass, Math.cos(a) * 0.045, 0.004, Math.sin(a) * 0.045, 8)); } const gl = cyl(0.034, 0.04, 0.115, glassMat(0xffffff, 0.05, 1.1), 0, 0.004, 0, 22); g.add(gl); const h = tor(0.05, 0.0035, M.steel, 0, 0.11, 0, Math.PI); g.add(h); g.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
  flameS = sph(0.013, new THREE.MeshBasicMaterial(), 0, -0.012, 0, 12); flameS.scale.y = 2.1; flameS.castShadow = false; flameH = halo(0xffa040, 0.24, 0.75, 0, 0, 0); g.add(flameS, flameH); hand.scale.setScalar(0.86); hand.position.set(0.29, -0.235, -0.5); hand.visible = false; cam.add(hand);
}

const envAt = { A: [0, 4.1, 11], S: [0, 3, 6.3], B: [1.2, 1.8, 1.2], C: [-11.5, 1.6, 3.4], D: [11.2, 1.9, 0.9], E: [-12.8, 1.6, -8.4], F: [0, 1.7, -9.2] };
function buildEnvs() {
  const pm = new THREE.PMREMGenerator(renderer), rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(0.1, 60, rt); const d = [S.doorA, S.doorE, S.doorN]; dust && (dust.visible = false);
  for (const id in envAt) { zone = id; cam.position.set(...envAt[id]); cam.updateMatrixWorld(); scene.environment = null; visKey = ''; const v = visible(id); for (const k in ROOMS) ROOMS[k].g.visible = v.includes(k); lampTick(1, true); lampTick(1, true); cc.position.copy(cam.position); cc.update(renderer, scene); envs[id] = pm.fromCubemap(rt.texture).texture; }
  envs.W = envs.O = envs.H = envs.B; envs.N = envs.F; rt.dispose(); pm.dispose(); scene.environmentIntensity = 0.75; visKey = '';
}

const hot = (o, z, name, act, x = {}) => { const h = { o, z, name, act, ...x }; hots.push(h); return h; };
const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let mx = innerWidth / 2, my = innerHeight / 2;
function cast(cx, cy, far) {
  nd.set(cx, cy); ray.setFromCamera(nd, cam); let b = null; const v = visible(zone);
  for (const h of hots) { if (view ? h.v !== view : h.v || !v.includes(h.z)) continue; if (h.when && !h.when()) continue; const i = ray.intersectObject(h.o, false)[0]; if (!i || !view && i.distance > (far ? 12 : h.r || 2.7)) continue; if (!b || (h.pri || 0) > (b.h.pri || 0) || (h.pri || 0) === (b.h.pri || 0) && i.distance < b.i.distance) b = { h, i }; } return b;
}
const nameOf = h => typeof h.name === 'function' ? h.name() : h.name;

let sayT; function say(t, ms) { const e = $('#say'); e.textContent = t; e.classList.toggle('on', !!t); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), ms || Math.max(3200, t.length * 68)); }
let drag = TOUCH, everLock = false, expect = false, unlockAt = 0;
const overlay = () => document.querySelector('.veil.on');
const locked = () => document.pointerLockElement === $('#gl');
function lock() { if (drag || !playing || view || overlay() || ending) return; $('#cta').hidden = true; try { const p = $('#gl').requestPointerLock(); p?.catch?.(lockFail); } catch { lockFail(); } }
function lockFail() { if (locked()) return; if (!everLock && performance.now() - unlockAt > 2500) { drag = true; $('#cta').hidden = true; say('Tu navegador no deja capturar el ratón aquí: mantén pulsado y arrastra para mirar.', 7000); hud(); } else if (playing && !view && !overlay() && !ending) $('#cta').hidden = false; }
function free() { if (locked()) { expect = true; document.exitPointerLock(); } }
document.addEventListener('pointerlockerror', lockFail);
document.addEventListener('pointerlockchange', () => { if (locked()) { everLock = true; $('#cta').hidden = true; hud(); return; } unlockAt = performance.now(); for (const k in keys) keys[k] = false; if (!expect && playing && !view && !overlay() && !ending) panel('set'); expect = false; hud(); });

function hud() { $('#back').hidden = !view; const w = playing && !view && !ending; $('#ret').hidden = !w || drag; if (!w) { $('#rl').classList.remove('on'); } $('#fl').hidden = !S.lantern; $('#leg').hidden = !playing; document.body.style.cursor = ''; tip(null); }
const FN = ['ámbar', 'verde', 'azul', 'de amanecer'], FC = ['#ffb04a', '#5dffa0', '#6aa6ff', '#ffb49a'];
function drawFl() { const e = $('#fl'); e.innerHTML = ''; if (!S.lantern) return; const L = S.dawn ? [3] : [0, ...(S.gG ? [1] : []), ...(S.gB ? [2] : [])]; for (const i of L) { const b = document.createElement('button'); b.style.setProperty('--c', FC[i]); b.className = S.fl === i ? 'on' : ''; b.setAttribute('aria-label', 'Llama ' + FN[i]); b.innerHTML = '<svg viewBox="0 0 24 30"><path d="M13 1c2 8 9 11 9 19a10 10 0 0 1-20 0c0-4 3-5 4-9 2 1 3 2 3 5 3-4 4-8 4-15z"/></svg>' + (L.length > 1 ? `<small>${i + 1}</small>` : ''); b.onclick = () => flame(i); e.append(b); } if (S.gW && !S.dawn) { } }
function flame(i, q) { if (i && !q) learn('flame'); if (!S.lantern || S.fl === i || i === 1 && !S.gG || i === 2 && !S.gB || S.dawn && i !== 3) return; S.fl = i; if (!q) A.sfx('flame'); drawFl(); save(); }

const VW = {};
function zoom(id, p, l, f = 50) { const m = new THREE.Matrix4().lookAt(V(...p), V(...l), V(0, 1, 0)); VW[id] = { p: V(...p), q: new THREE.Quaternion().setFromRotationMatrix(m), f }; }
function go(id, d = 0.85) { const v = VW[id], a = cur.p.clone(), q = cur.q.clone(), f = cur.f; view = id; busy++; free(); hud(); A.sfx('move'); return tw(d, t => { cur.p.lerpVectors(a, v.p, t); cur.q.slerpQuaternions(q, v.q, t); cur.f = lerp(f, v.f, t); }).then(() => { busy--; }); }
function eyeQ() { return new THREE.Quaternion().setFromEuler(new THREE.Euler(P.pitch, P.yaw, 0, 'YXZ')); }
function leave() { if (!view || busy) return Promise.resolve(); const a = cur.p.clone(), q = cur.q.clone(), f = cur.f, e = V(P.x, P.y + 1.62, P.z), eq = eyeQ(); busy++; view = 'out'; hud(); A.sfx('move'); lock(); return tw(0.6, t => { cur.p.lerpVectors(a, e, t); cur.q.slerpQuaternions(q, eq, t); cur.f = lerp(f, 66, t); }).then(() => { busy--; view = null; hud(); save(); lock(); }); }

function open(id) { document.querySelectorAll('.veil.on').forEach(e => e.classList.remove('on')); $('#' + id).classList.add('on'); free(); hud(); }
function close() { if (!overlay()) return; document.querySelectorAll('.veil.on').forEach(e => e.classList.remove('on')); A.sfx('paper'); hud(); if (!view) lock(); }
function read(id) { const n = NOTES[id]; $('#note .sheet').innerHTML = `<h3>${n.t}</h3>` + n.b.map(x => `<p>${x}</p>`).join(''); isel = id; if (!S.papers.includes(id)) { S.papers.push(id); NEWS(); save(); } A.sfx('paper'); open('note'); if (id === 'carta' && !S.lantern) { S.lantern = true; hand.visible = true; drawFl(); save(); say('Cojo el farol. La llama ámbar es la única que tiene.'); learn('use'); } }
const ITEMS = {
  farol: { n: 'Farol', d: 'El farol de la abuela. Pesa poco y alumbra mucho. La llama cambia según el cristal que lleve puesto.', on: () => S.lantern },
  verde: { n: 'Cristal verde', d: 'Da la llama verde, la que descubre lo que se escribió.' + (TOUCH ? '' : ' Se elige con la tecla 2.'), on: () => S.gG },
  azul: { n: 'Cristal azul', d: 'Da la llama azul, la que quita lo que estorba.' + (TOUCH ? '' : ' Se elige con la tecla 3.'), on: () => S.gB },
  mecha: { n: 'Mecha blanca', d: 'Una mecha gruesa, sin estrenar. Con ella el farol aguantaría un amanecer.', on: () => S.wick && !S.dawn },
  alba: { n: 'Amanecer', d: 'El 27 de junio, a las seis y cuarenta y seis. Va dentro del farol y está templado.', on: () => S.dawn }
};
const thumbs = {}; let isel = null, tabNow = 'set';
function makeThumbs() {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x14292b); s.environment = envs.B; s.environmentIntensity = 2.2; const k = new THREE.DirectionalLight(0xffe0b0, 4), f = new THREE.DirectionalLight(0x8fb0ff, 2.5); k.position.set(2, 3, 3); f.position.set(-3, 1, 1); s.add(k, f);
  const c = new THREE.PerspectiveCamera(28, 1, 0.01, 10); renderer.setPixelRatio(1); renderer.setSize(300, 300, false); const gem = q => { const g = new THREE.Group(), o = new THREE.Mesh(new THREE.OctahedronGeometry(0.075), new THREE.MeshStandardMaterial({ color: q, emissive: q, emissiveIntensity: 0.45, roughness: 0.12, flatShading: true })); o.scale.y = 1.55; o.rotation.y = 0.5; g.add(o, halo(q, 0.42, 0.35)); return g; }; const wick = new THREE.Group(); wick.add(cyl(0.02, 0.02, 0.2, M.wax, 0, 0, 0, 16), cyl(0.004, 0.004, 0.05, M.cream, 0, 0.12, 0, 6)); wick.rotation.z = -0.6; const da = new THREE.Group(); da.add(sph(0.045, glow(0xffd0a0, 2.2), 0, 0, 0, 24), halo(0xff8a50, 0.42, 0.9), halo(0xffb070, 0.24, 0.7));
  const L = hand.children[0].clone(); for (const [n, o] of Object.entries({ farol: L, verde: gem(0x46ff8c), azul: gem(0x4f94ff), mecha: wick, alba: da })) { const h = new THREE.Group(); h.add(o); h.rotation.set(0.12, -0.35, 0); s.add(h); h.updateMatrixWorld(true); const b = new THREE.Box3(); h.traverse(q => { if (q.isMesh) b.expandByObject(q); }); const e = b.getCenter(V()), R0 = Math.max(0.11, b.getSize(V()).length() / 2); c.position.copy(e).add(V(0, R0 * 0.4, R0 * 4.1)); c.lookAt(e); renderer.render(s, c); thumbs[n] = renderer.domElement.toDataURL('image/jpeg', 0.9); s.remove(h); }
}
const NEWS = () => $('#leg [data-open=inv]').classList.add('new');
function inventory() {
  const g = $('#igrid'), p = $('#ipap'), own = Object.keys(ITEMS).filter(k => ITEMS[k].on()); g.innerHTML = p.innerHTML = ''; if (!isel || !(own.includes(isel) || S.papers.includes(isel))) isel = S.papers.at(-1) || own[0] || null;
  for (const k of own) { const b = document.createElement('button'); b.style.backgroundImage = `url(${thumbs[k]})`; b.title = ITEMS[k].n; b.setAttribute('aria-label', ITEMS[k].n); b.className = isel === k ? 'on' : ''; b.onclick = () => { isel = k; A.sfx('click'); inventory(); }; g.append(b); } for (let i = own.length; i < 6; i++) g.append(document.createElement('div'));
  if (!S.papers.length) p.textContent = 'Ninguno todavía.'; for (const k of S.papers) { const b = document.createElement('button'); b.textContent = NOTES[k].t; b.className = isel === k ? 'on' : ''; b.onclick = () => { isel = k; A.sfx('paper'); inventory(); if (TOUCH && innerHeight > innerWidth) $('#idet').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; p.append(b); }
  const d = $('#idet'); d.scrollTop = 0; d.innerHTML = !isel ? '<p>Aquí aparecerá todo lo que recojas y cada papel que leas, para volver a mirarlo cuando quieras.</p>' : ITEMS[isel] ? `<div class="im" style="background-image:url(${thumbs[isel]})"></div><h3>${ITEMS[isel].n}</h3><p>${ITEMS[isel].d}</p>` : `<div class="pap"><h3>${NOTES[isel].t}</h3>${NOTES[isel].b.map(x => `<p>${x}</p>`).join('')}</div>`; $('#leg [data-open=inv]').classList.remove('new');
}
function panel(t) { tabNow = t; const first = !$('#panel').classList.contains('on'); document.querySelectorAll('.tab').forEach(e => { e.classList.toggle('on', e.id === 't' + t); e.hidden = e.id !== 't' + t; }); document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t)); if (t === 'inv') { inventory(); learn('inv'); } if (t === 'hint') hints(); if (t === 'set') { const q = HN.filter(h => h.on()); $('#obj').textContent = S.dawn ? 'Lleva el amanecer a lo alto del faro.' : !S.lantern ? 'Lee la carta del escritorio.' : 'Tienes pendiente: ' + q.map(h => h.t.toLowerCase()).join('; ') + '.'; } if (first) open('panel'); }

const MOUSE = '<svg viewBox="0 0 30 42"><rect x="2" y="2" width="26" height="38" rx="13"/>', LC = MOUSE + '<path class="f" d="M4 17V15A11 11 0 0 1 14 4v13z"/><path d="M15 2v16M2 18h26"/></svg>', RC = MOUSE + '<path class="f" d="M26 17V15A11 11 0 0 0 16 4v13z"/><path d="M15 2v16M2 18h26"/></svg>', MV = MOUSE + '<path d="M15 9v7"/></svg>', kb = k => `<kbd>${k}</kbd>`;
const TUT = [
  { id: 'look', on: () => !view, h: MV + '<span>Mueve el ratón para mirar</span>', p: () => tu.yaw / 2.2 },
  { id: 'walk', on: () => !view, h: '<span class="k"><i style="visibility:hidden;position:static"></i><kbd>W</kbd><i style="visibility:hidden;position:static"></i><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>Camina. Con <kbd>Mayús</kbd> vas más rápido</span>', p: () => tu.d / 2 },
  { id: 'use', on: () => !view && !S.lantern, h: LC + '<span>Pon el punto del centro sobre la carta del escritorio y haz clic</span>', p: () => S.lantern ? 1 : 0 },
  { id: 'inv', on: () => S.papers.length && !view, h: kb('F') + '<span>Abre el inventario: ahí se guardan los papeles y los objetos</span>', p: () => 0 },
  { id: 'spot', on: () => !view, h: kb('Espacio') + '<span>Mantén pulsado para ver todo lo que se puede usar</span>', p: () => tu.sp / 0.7 },
  { id: 'zoom', on: () => view && VW[view], h: LC + '<span>Haz clic en las piezas</span>' + RC + '<span>o ' + kb('Q') + ' para alejarte</span>', p: () => tu.z / 9 },
  { id: 'flame', on: () => S.gG && !view && !S.dawn, h: kb('1') + kb('2') + '<span>Cambia la llama del farol. También con la rueda del ratón</span>', p: () => 0 }
];
const tu = { yaw: 0, d: 0, sp: 0, z: 0, cur: null, gap: 1.2 };
function learn(id) { if (S.tut.includes(id)) return; S.tut.push(id); save(); if (tu.cur === id) { tu.gap = 0.7; tu.cur = null; $('#tut').classList.remove('on'); } }
function tutor(dt) {
  if (overlay() || busy || ending) { if (tu.cur) { $('#tut').classList.remove('on'); tu.cur = null; tu.gap = 0.25; } return; } if (view && VW[view]) tu.z += dt; if (keys.Space || eye.t > 0) tu.sp += dt; tu.gap -= dt; const q = TUT.find(t => !S.tut.includes(t.id) && t.on()); const e = $('#tut');
  if (!q) { if (tu.cur) { e.classList.remove('on'); tu.cur = null; } return; } if (q.p() >= 1) { learn(q.id); return; } if (tu.cur !== q.id) { if (tu.cur) { e.classList.remove('on'); tu.cur = null; tu.gap = 0.3; } if (tu.gap > 0) return; tu.cur = q.id; e.innerHTML = (TOUCH ? TIPS[q.id] : q.h) + '<i class="b"></i>'; e.classList.add('on'); } e.querySelector('.b').style.width = Math.min(100, q.p() * 100) + '%';
}

const mkE = []; const mp = V(), mq = V();
const cross = (ax, az, bx, bz, g) => { const d = (bx - ax) * (g.bz - g.az) - (bz - az) * (g.bx - g.ax); if (Math.abs(d) < 1e-6) return false; const t = ((g.ax - ax) * (g.bz - g.az) - (g.az - az) * (g.bx - g.ax)) / d, u = ((g.ax - ax) * (bz - az) - (g.az - az) * (bx - ax)) / d; return t > 0.02 && t < 0.94 && u > 0 && u < 1; };
function marks() {
  const all = (!!keys.Space || eye.t > 0) && !overlay(), show = playing && !busy && !ending && !overlay() && (all || prefs.marks && !view); let n = 0;
  if (show) for (const h of hots) {
    if (h.nm || (view ? h.v !== view : h.v || h.z !== zone) || h.when && !h.when()) continue; h.o.getWorldPosition(mp); mq.copy(mp); const d = mq.distanceTo(cam.position); if (!view) { if (d > (all ? 14 : Math.min(3.1, (h.r || 2.7) + 0.4))) continue; if (!all && hov && hov.h === h) continue; if (SEG.some(g => cross(cam.position.x, cam.position.z, mp.x, mp.z, g))) continue; } mq.project(cam); if (mq.z > 1 || Math.abs(mq.x) > 1 || Math.abs(mq.y) > 1) continue; if (n >= 16) break;
    let e = mkE[n]; if (!e) { e = document.createElement('div'); e.append(document.createElement('span')); $('#mk').append(e); mkE.push(e); } const t = nameOf(h); if (e.n !== t) { e.n = t; e.firstChild.textContent = t; } if (e.a !== all) { e.a = all; e.className = all || TOUCH ? 'all' : ''; } e.style.transform = `translate(${((mq.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - mq.y) / 2 * innerHeight).toFixed(1)}px)`; e.style.opacity = all ? 1 : clamp((3.3 - d) / 0.8) * 0.85; n++;
  }
  for (let i = n; i < mkE.length; i++) if (mkE[i].style.opacity !== '0') mkE[i].style.opacity = 0;
}

function spin(w, arr, i, pt) { const c = w.userData.hit.getWorldPosition(V()), up = pt.y >= c.y ? 1 : -1, n = w.userData.n; arr[i] = (arr[i] + up + n) % n; A.sfx('tick'); spinTo(w, arr[i], up); save(); }
function spinTo(w, i, dir) { const s = w.userData.spin.rotation, a = s.x, n = Math.PI * 2; let d = (w.userData.angle(i) - a) % n; if (dir > 0) d = (d + n) % n; else if (dir < 0) d = -((n - d % n) % n); const k = w.userData.turn = (w.userData.turn || 0) + 1; return tw(0.24, t => { if (w.userData.turn === k) s.x = a + d * t; }); }

const PAT = [0, 1, 0, 0, 1];
function beacon(t) { let x = t % 6.6; for (const p of PAT) { const d = p ? 0.95 : 0.24; if (x < d) return Math.min(1, x * 14, (d - x) * 14); x -= d + 0.42; if (x < 0) return 0; } return 0; }

const REF = m => m ? (x, y) => [-y, -x] : (x, y) => [y, x];
function trace() {
  const seg = [], got = new Set(), st = [[...GEO.src, 0, 1]], seen = new Set();
  while (st.length) { let [x, y, dx, dy] = st.pop(), ax = x, ay = y, n = 0; while (n++ < 40) { x += dx; y += dy; const k = [x, y, dx, dy].join(); if (seen.has(k)) break; seen.add(k); const r = GEO.rec.findIndex(q => q[0] === x && q[1] === y); if (r >= 0) { got.add(r); seg.push([ax, ay, x, y]); break; } if (x < 0 || y < 0 || x > 4 || y > 4 || GEO.blk.some(q => q[0] === x && q[1] === y)) { seg.push([ax, ay, x, y, 1]); break; } const m = GEO.mir.findIndex(q => q[0] === x && q[1] === y); if (m >= 0) { seg.push([ax, ay, x, y]); [dx, dy] = REF(S.mir >> m & 1)(dx, dy); ax = x; ay = y; } else if (x === GEO.spl[0] && y === GEO.spl[1]) { seg.push([ax, ay, x, y]); ax = x; ay = y; st.push([x, y, -dy, -dx]); } } }
  return { seg, got };
}
const wx = i => i < 0 ? 7.02 : i > 4 ? 15.3 : gx(i), wz = j => j < 0 ? -4.1 : j > 4 ? 4.15 : gz(j); let tubeG;
function beams() {
  tubeG ||= new THREE.CylinderGeometry(0.022, 0.022, 1, 10, 1, true); R.beams.clear(); R.srcM.color.setRGB(...(S.beam ? [5, 3.6, 2] : [0.1, 0.07, 0.04])); R.srcH.material.opacity = S.beam ? 0.8 : 0; const T = S.beam ? trace() : { seg: [], got: new Set() };
  for (const [a, b, c, d, e] of T.seg) { const p = V(wx(a), 1.22, b < 0 ? -3.82 : wz(b)), q = V(wx(c), 1.22, wz(d)); if (e && GEO.blk.some(k => k[0] === c && k[1] === d)) q.lerp(p, 0.24 / p.distanceTo(q)); const m = new THREE.Mesh(tubeG, R.beamM); m.position.copy(p).lerp(q, 0.5); m.scale.y = p.distanceTo(q); m.quaternion.setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize()); m.renderOrder = 6; R.beams.add(m); if (e) R.beams.add(halo(0xffc070, 0.28, 0.6, q.x, q.y, q.z)); }
  R.rec.forEach((r, i) => { const on = T.got.has(i); r.m.emissiveIntensity = on ? 3 : 0; r.h.material.opacity = on ? 0.7 : 0; });
  if (S.beam && T.got.size === 2 && !S.dome) { S.dome = true; save(); A.sfx('solve'); say('Las dos dianas a la vez. La campana de cristal de la esquina se levanta.'); tw(1.6, t => { R.dome.position.y = t * 0.85; }); }
}

const door = (o, a, d = 1.6) => tw(d, t => { o.rotation.y = a * t; });
function wire() {
  zoom('signal', [1.35, 3.9, 9.3], [1.35, 3.74, 8.43]); zoom('win', [0.55, 4.1, 12.1], [0.4, 4.02, 13.4], 46); zoom('ortos', [-1.75, 4.12, 10.55], [-2.95, 4.12, 10.55], 52); zoom('glyph', [3.2, 1.5, 0], [4.2, 1.42, 0]); zoom('con', [-13.1, 1.95, 3.8], [-12.62, 0.42, 1.75], 60); zoom('stage', [-11.5, 2.42, -7.9], [-11.5, 1.36, -12.2], 58); zoom('wick', [-11.5, 1.25, -8.35], [-11.5, 0.38, -9.1]); zoom('date', [0, 1.72, -9.5], [0, 1.03, -10.36], 52);
  for (const id in R.notes) if (id !== 'camara') hot(R.notes[id].h, { carta: 'A', cisterna: 'C', optica: 'D', cera: 'E' }[id], () => id === 'carta' && !S.lantern ? 'Carta y farol' : NOTES[id].t, () => read(id));
  hot(R.winHit, 'A', 'Ventana', () => { go('win'); say('Catorce luces en el agua. Y al fondo, el faro de la Perdiguera.'); }, { r: 3.5 }); hot(R.panHit, 'A', 'Placa de señales', () => go('signal')); hot(R.table, 'A', 'Tabla de ortos', () => go('ortos')); hot(R.radioHit, 'A', 'Radio', () => { A.sfx('click'); say('«…visibilidad nula, repito, nula. ¿Alguien ve el faro?»'); }); hot(R.ladHit, 'A', () => S.dawn ? 'Subir a la linterna' : 'Escalera a la linterna', () => S.dawn ? finale() : say('Arriba está la óptica, casi a oscuras. No tiene sentido subir con las manos vacías.'));
  R.levRef = R.lev.map((l, i) => hot(l.h, 0, 'Palanca', () => { S.lev[i] ^= 1; A.sfx('click'); lev(i); save(); }, { v: 'signal', when: () => !S.doorA })); hot(R.levBtn, 0, 'Saludar', greet, { v: 'signal', when: () => !S.doorA });
  hot(R.plaqB, 'B', 'Placa', () => read('rotonda')); hot(R.lockEHit, 'B', 'Cerradura de dibujos', () => go('glyph'), { when: () => !S.doorE, r: 3 });
  R.glyW.forEach((w, i) => hot(w.userData.hit, 0, 'Rueda', p => { spin(w, S.glyph, i, p.point); if (S.glyph.join() === '1,3,0') { S.doorE = true; save(); A.sfx('solve'); busy++; wait(500).then(() => { busy--; leave(); A.sfx('creak'); R.colE.on = false; door(R.doorE, 1.75); say('Pez, luna, ancla. La puerta del taller se abre.'); }); } }, { v: 'glyph', when: () => !S.doorE }));
  R.far.forEach((f, i) => hot(f.ht, 'B', () => 'Farol' + (S.far[i] >= 0 ? ' con llama ' + FN[S.far[i]] : ' apagado'), () => { if (S.doorN) return; S.far[i] = S.fl; A.sfx('flame'); far(i); save(); if (S.far.join() === '2,1,0,2,1') { S.doorN = true; save(); wait(700).then(() => { A.sfx('stone'); A.sfx('solve'); R.colN.on = false; R.doorN.forEach((d, k) => door(d, (k ? -1 : 1) * 1.62, 3)); say('Los cinco faroles, cada uno con su llama. La puerta grande cede.'); }); } else if (!S.far.includes(-1)) { wait(500).then(() => { if (S.doorN) return; A.sfx('wrong'); S.far.fill(-1); R.far.forEach((_, k) => far(k)); save(); say('Los faroles se apagan de golpe. Alguno llevaba una llama que no era la suya.'); }); } }, { r: 4.2, when: () => !S.doorN })); hot(R.doorN[0].children[0], 'B', 'Puerta grande', () => say('Bronce macizo y ni una cerradura. Solo cinco faroles apagados alrededor.'), { when: () => !S.doorN, r: 2.6, pri: -1, nm: 1 });
  hot(R.conHit, 'C', 'Válvulas', () => go('con')); R.valv.forEach((v, i) => hot(v.h, 0, v.v > 0 ? `Sube ${v.v}` : `Baja ${-v.v}`, () => { if (busy) return; const n = S.lvl + v.v, a = v.w.rotation.z; if (n < 0 || n > 9) { A.sfx('metal'); tw(0.35, t => { v.w.rotation.z = a + Math.sin(t * Math.PI * 3) * 0.12 * (1 - t); }); say(n > 9 ? 'No gira: no cabe tanta agua.' : 'No gira: no queda tanta agua.', 2600); return; } S.lvl = n; save(); A.sfx('water'); busy++; tw(1.5, t => { v.w.rotation.z = a - Math.sign(v.v) * t * Math.PI * 2; }).then(() => { busy--; if (S.lvl === 4 && !S.gG) say('El flotador ha quedado justo en la boca de la jaula. Ahora sí se puede coger.'); }); spinTo(R.lvlW, n, Math.sign(v.v)); level(); }, { v: 'con' }));
  hot(R.floatHit, 'C', 'Flotador', () => { if (S.lvl !== 4) return say('Los barrotes no me dejan meter la mano a esa altura.'); S.gG = true; R.cryG.visible = false; A.sfx('pick'); flame(1); NEWS(); drawFl(); save(); say('El cristal verde encaja en el farol. La llama cambia de color.'); }, { r: 3.7, when: () => !S.gG });
  hot(R.srcHit, 'D', 'Lente apagada', () => { S.beam = true; save(); A.sfx('beam'); beams(); say('Acerco el farol y la lente se queda con la luz.'); }, { when: () => !S.beam }); R.mir.forEach((m, i) => hot(m.h, 'D', 'Espejo', () => { S.mir ^= 1 << i; A.sfx('click'); save(); const a = m.a.rotation.y, b = (S.mir >> i & 1 ? 0.25 : 0.75) * Math.PI; tw(0.3, t => { m.a.rotation.y = lerp(a, b, t); }).then(beams); }, { r: 3 })); hot(R.splHit, 'D', 'Cristal divisor', () => say('Deja pasar el haz y a la vez lo refleja. No gira.')); hot(R.cryBHit, 'D', 'Cristal azul', () => { if (!S.dome) return say('Bajo una campana de cristal sin asa ni junta. Tendrá que abrirse sola.'); S.gB = true; R.cryB.visible = false; A.sfx('pick'); flame(2); NEWS(); drawFl(); save(); say('El cristal azul. La llama baja la voz.'); }, { when: () => !S.gB });
  hot(R.hidHit, 'C', 'Muro', () => say('Piedra, como todo lo demás. Aunque el eco suena raro.'), { nm: 1, when: () => !S.hid && S.gB });
  hot(R.stHit, 'E', 'Teatro de sombras', () => go(S.stage && !S.wick ? 'wick' : 'stage')); R.turn.forEach((T, i) => hot(T.h, 0, 'Plato', p => { const d = p.point.x > R.stage.position.x ? 1 : -1; S.turn[i] = (S.turn[i] + d + 12) % 12; A.sfx('tick'); save(); const a = T.rot.rotation.y, b = T.to = (T.to ?? a) + d * Math.PI / 6, k = T.turn = (T.turn || 0) + 1; tw(0.26, t => { if (T.turn === k) T.rot.rotation.y = lerp(a, b, t); }).then(() => { if (S.turn.join() === '0,0,0' && !S.stage) { S.stage = true; save(); A.sfx('solve'); busy++; wait(1500).then(() => { A.sfx('wood'); stageOpen(); busy--; go('wick', 1.4); say('Un barco. Con todas las velas y hasta una gaviota. Se abre el cajón.'); }); } }); }, { v: 'stage', when: () => !S.stage })); hot(R.wickHit, 0, 'Mecha blanca', () => { S.wick = true; R.wick.visible = false; A.sfx('pick'); NEWS(); save(); say('La mecha blanca. Ahora el farol podría cargar con un amanecer.'); }, { v: 'wick', when: () => S.stage && !S.wick, pri: 2 });
  hot(R.plaqF, 'F', 'Placa', () => read('camara')); hot(R.dateHit, 'F', 'Mandos', () => go('date'), { when: () => !S.open }); R.dateW.forEach((w, i) => hot(w.userData.hit, 0, 'Rueda', p => spin(w, S.date, i, p.point), { v: 'date', when: () => !S.open })); hot(R.dateBtnHit, 0, 'Despertar', () => { A.sfx('click'); tw(0.3, t => { R.dateBtn.position.z = 0.045 - Math.sin(t * Math.PI) * 0.014; }); if (S.date.join() === '2,7,5,6,4,6') { S.open = true; save(); A.sfx('power'); A.sfx('solve'); busy++; wait(500).then(() => { busy--; leave(); wake(); say('El 27 de junio, a las seis y cuarenta y seis. Los aros se paran y la esfera se abre.'); }); } else { A.sfx('wrong'); say('Los aros tiemblan y siguen dando vueltas. No es esa mañana.'); } }, { v: 'date', when: () => !S.open });
  hot(R.dawnHit, 'F', () => S.open ? 'Amanecer' : 'Esfera', () => { if (!S.open) return say('Dentro hay algo que da calor. Se mueve como si respirara.'); if (!S.wick) return say('Quema demasiado para mi farol. Necesito una mecha que lo aguante.'); takeDawn(); }, { r: 4.2, when: () => !S.dawn });
}
function lev(i, q) { const l = R.lev[i].l, a = l.rotation.x, b = S.lev[i] ? -0.62 : 0.62; if (q) l.rotation.x = b; else tw(0.14, t => { l.rotation.x = lerp(a, b, t); }); }
async function greet() { if (busy) return; busy++; A.sfx('click'); tw(0.3, t => { R.levB.position.z = 0.008 - Math.sin(t * Math.PI) * 0.01; }); for (let i = 0; i < 5; i++) { R.lev[i].bm.emissiveIntensity = 5; A.sfx(S.lev[i] ? 'glass' : 'tick'); await wait(S.lev[i] ? 420 : 160); R.lev[i].bm.emissiveIntensity = 0; await wait(110); } busy--; if (S.lev.join() === PAT.join()) { S.doorA = true; save(); R.lev.forEach(l => l.bm.emissiveIntensity = 3); A.sfx('solve'); busy++; await wait(600); busy--; leave(); A.sfx('creak'); R.colA.on = false; door(R.doorA, -1.9); say('La Perdiguera me devuelve el saludo. La puerta de la escalera se abre.'); } else { A.sfx('wrong'); say('Al otro lado del agua no contesta nadie.'); } }
function far(i) { const f = R.far[i], c = S.far[i]; if (c < 0) { f.gm.emissive.setHex(0); f.h.material.opacity = 0; return; } f.gm.emissive.setHex(FL[c]); f.gm.emissiveIntensity = 1.9; f.h.material.color.setHex(FL[c]); f.h.material.opacity = 0.75; }
let lvY = null; const lvOf = n => -2.2 + 0.22 * n; function level(q) { const b = lvOf(S.lvl); if (q || lvY === null) { lvY = b; } else { const a = lvY; tw(1.5, t => { lvY = lerp(a, b, t); }); } }
function stageOpen(q) { R.wick.visible = !S.wick; if (q) { R.wDraw.position.z = 3.24; return; } tw(0.9, t => { R.wDraw.position.z = 2.96 + 0.28 * t; }); }
let armK = 0; function wake(q) { if (q) { armK = 1; return; } tw(2.6, t => { armK = t; }); }
async function takeDawn() { S.dawn = true; busy++; A.sfx('power'); const p = R.armG.position.clone(); R.dawn.parent.remove(R.dawn); scene.add(R.dawn); R.dawn.position.copy(p); await tw(2.4, t => { const h = hand.getWorldPosition(V()); R.dawn.position.lerpVectors(p, h, t); R.dawn.scale.setScalar(lerp(1, 0.08, t)); }); R.dawn.visible = false; S.fl = 3; S.dawn = true; save(); drawFl(); A.sfx('solve'); busy--; dim(); say('Pesa lo mismo que un pájaro. Hay que subirlo a la linterna.', 6000); }
const dim = () => { for (const s of LIGHTS) if (s.z === 'F' && s.c.r > 0.9) s.amp = 0.25; };

async function finale() {
  if (busy || ending) return; busy++; ending = 1; S.end = true; save(); free(); hud(); $('#hud').classList.remove('on'); const f = $('#flash'); f.style.background = '#000'; await tw(1.2, t => { f.style.opacity = t; }); hand.visible = false; rpass.scene = END_S.s; cam.near = 0.5; cam.far = 700; ending = 2; endK = 0; endT = 0; A.sea(0.5); A.finaleMusic(); await tw(2, t => { f.style.opacity = 1 - t; }); await wait(1800); A.sfx('power'); tw(14, t => { endK = t * 0.78; }, t => t * t * (3 - 2 * t)); await wait(5200);
  const e = $('#fin'), mm = Math.max(1, Math.round(S.t / 60)), nh = Object.values(S.hints).reduce((a, b) => a + b, 0); e.innerHTML = END.map(p => `<p>${p}</p>`).join('') + `<h2>Albor</h2><p>Has traído la luz en ${mm} ${mm === 1 ? 'minuto' : 'minutos'}, ${nh ? `con ${nh} ${nh === 1 ? 'pista' : 'pistas'}` : 'sin pedir ni una pista'}.</p><p><button class="main" id="again">Volver a empezar</button></p>`; e.querySelector('h2').style.cssText = 'opacity:0;transition:opacity 2s'; await wait(3600); e.classList.add('on'); for (const c of e.children) { c.style.opacity = 1; if (TOUCH) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); await wait(c.tagName === 'P' ? 2600 : 1200); } $('#again').onclick = reset; busy--;
}
let endT = 0; function reset() { playing = false; try { localStorage.removeItem(KEY); } catch { } location.reload(); }

const HN = [
  { id: 'log', t: 'Por dónde empezar', on: () => !S.lantern, h: ['Hay una carta en el escritorio, junto a la lámpara verde.'] },
  { id: 'greet', t: 'El saludo del faro', on: () => S.lantern && !S.doorA, h: ['Asómate a la ventana. A la izquierda, sobre la isla, hay una luz que se enciende y se apaga.', 'Son cinco destellos y un descanso largo. En la placa de la puerta, palanca arriba es largo y abajo es corto.', 'Corto, largo, corto, corto, largo: abajo, arriba, abajo, abajo, arriba. Y pulsa el botón.'] },
  { id: 'water', t: 'La jaula de la cisterna', on: () => S.doorA && !S.gG, h: ['Por el arco de la izquierda, según bajas, está la cisterna. El flotador sube y baja con el agua.', 'La boca de la jaula está en el cuatro. Empieza por la válvula que más baja.', 'Desde el nivel 8: baja 8, sube 6, baja 3, sube 6, baja 8, sube 6, baja 3. Después, coge el flotador desde el puentecillo.'] },
  { id: 'glyph', t: 'La puerta azul de la rotonda', on: () => S.gG && !S.doorE, h: ['La llama verde descubre lo que se escribió. Date una vuelta por la rotonda con ella.', 'Hay tres dibujos en las paredes en esquina. Los puntos de debajo dicen el orden.', 'Pez, luna, ancla.'] },
  { id: 'beam', t: 'Los espejos', on: () => S.doorE && !S.dome, h: ['Primero enciende la lente de la pared acercándole el farol.', 'Sigue el haz y gira el primer espejo donde se pierda. El cristal del centro lo divide: una mitad tiene que ir a la diana de la pared norte y la otra a la de la pared este.', () => 'Gira estos espejos, contando por filas desde la pared de la lente y de izquierda a derecha: ' + mirHint()] },
  { id: 'gb', t: 'La campana de cristal', on: () => S.dome && !S.gB, h: ['Se ha levantado la campana de la esquina del taller. Coge el cristal.'] },
  { id: 'hid', t: 'El muro que estorba', on: () => S.gB && !S.hid, h: ['Los apuntes del taller hablan de una pared de la cisterna. La llama azul quita lo que estorba.', 'Con la llama azul, acércate al centro de la pared larga del fondo de la cisterna y espera un momento.'] },
  { id: 'stage', t: 'El teatro de sombras', on: () => S.hid && !S.stage, h: ['No mires los trastos, mira la sombra. Cada plato gira por separado.', 'Entre los tres forman un barco de vela. Empieza por el plato más cercano a la lámpara: es el casco.', () => (TOUCH ? 'Toques' : 'Clics') + ' en la mitad derecha de cada plato, del más cercano a la lámpara al más lejano: ' + S.turn.map(n => (12 - n) % 12).join(', ') + '.'] },
  { id: 'wick', t: 'El cajón', on: () => S.stage && !S.wick, h: ['El cajón está bajo la lámpara del teatro de sombras.'] },
  { id: 'far', t: 'Los cinco faroles', on: () => S.gG && S.gB && !S.doorN, h: ['Cada farol tiene detrás una marca que solo se ve con una de las tres llamas.', 'Enciende cada uno con la llama que hace visible su marca. Mira la puerta grande con las tres.', 'De izquierda a derecha: azul, verde, ámbar, azul, verde.'] },
  { id: 'date', t: 'Qué mañana pedir', on: () => S.doorN && !S.open, h: ['La carta sin enviar, en el cuarto de la cera, dice qué mañana guardó tu abuela.', 'Naciste la madrugada en que volvió el Santa Elvira. La hoja de la cisterna dice cuándo fue, contando desde San Juan. La hora está en la tabla de la sala de guardia.', '27 de junio, 6:46.'] },
  { id: 'take', t: 'El amanecer', on: () => S.open && !S.dawn, h: ['Hace falta la mecha blanca, que está en el teatro de sombras, y luego basta con cogerlo.'] },
  { id: 'up', t: 'Arriba', on: () => S.dawn, h: ['Vuelve a la sala de guardia y sube por la escalera de mano.'] }
];
function mirHint() { const o = GEO.mir.map((m, i) => ({ m, i })).sort((a, b) => a.m[1] - b.m[1] || a.m[0] - b.m[0]), L = o.map((q, k) => ((S.mir ^ 67) >> q.i & 1) ? k + 1 : 0).filter(Boolean); return L.length ? L.join(', ') + '.' : 'ninguno, ya están bien.'; }
function hints() { const e = $('#hl'); e.innerHTML = ''; const L = HN.filter(h => h.on()); for (const h of L) { const n = S.hints[h.id] || 0, d = document.createElement('div'); d.className = 'th'; d.innerHTML = `<h4>${h.t}</h4>` + h.h.slice(0, n).map(x => `<p>${typeof x === 'function' ? x() : x}</p>`).join(''); if (n < h.h.length) { const b = document.createElement('button'); b.textContent = n === h.h.length - 1 && h.h.length > 2 ? 'Ver la solución' : n ? 'Otra pista' : 'Dame una pista'; b.onclick = () => { S.hints[h.id] = n + 1; save(); A.sfx('paper'); hints(); }; d.append(b); } e.append(d); } }

function sync() {
  S.lev.forEach((_, i) => lev(i, 1)); R.glyW.forEach((w, i) => w.userData.spin.rotation.x = w.userData.angle(S.glyph[i])); R.dateW.forEach((w, i) => w.userData.spin.rotation.x = w.userData.angle(S.date[i])); R.lvlW.userData.spin.rotation.x = R.lvlW.userData.angle(S.lvl); level(1);
  R.doorA.rotation.y = S.doorA ? -1.9 : 0; R.colA.on = !S.doorA; R.doorE.rotation.y = S.doorE ? 1.75 : 0; R.colE.on = !S.doorE; R.doorN.forEach((d, k) => d.rotation.y = S.doorN ? (k ? -1 : 1) * 1.62 : 0); R.colN.on = !S.doorN; R.cryG.visible = !S.gG; R.cryB.visible = !S.gB; R.dome.position.y = S.dome ? 0.85 : 0; R.mir.forEach((m, i) => m.a.rotation.y = (S.mir >> i & 1 ? 0.25 : 0.75) * Math.PI); R.turn.forEach((T, i) => { T.to = T.rot.rotation.y = S.turn[i] * Math.PI / 6; }); if (S.stage) stageOpen(1); R.far.forEach((_, i) => far(i)); if (S.hid) { R.hid.visible = false; R.colH.on = false; R.dis.value = 1; } if (S.open) wake(1); if (S.dawn) { R.dawn.visible = false; dim(); } beams(); hand.visible = S.lantern; drawFl();
}
function begin(c) {
  if (playing) return; S = c && saved ? { ...fresh(), ...saved, end: false } : fresh(); sync(); [P.x, P.z, P.yaw, P.pitch] = S.pos; if (!zoneOf(P.x, P.z)) [P.x, P.z] = [0, 11.4]; P.y = floorY(P.x, P.z); playing = true; A.initAudio(); A.setSound(prefs.mute ? 0 : prefs.vol); A.startMusic(); A.sea(0.2); $('#menu').classList.add('out'); $('#hud').classList.add('on'); view = null; cur.f = 66; zone = zoneOf(P.x, P.z); lampTick(1, true); lampTick(1, true); hud(); lock(); say(c ? 'La partida sigue donde la dejaste.' : 'La abuela dejó una carta en el escritorio.', 6000); save();
}

function move(dt) {
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); if (joy.on) { f = -joy.y; s = joy.x; } if (view || overlay() || busy && !tweens.length || !$('#cta').hidden) f = s = 0; const n = Math.hypot(f, s) || 1, sp = joy.on ? n > 0.94 ? 3.9 : 2.8 : keys.ShiftLeft || keys.ShiftRight ? 4.3 : 2.7, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), tn = joy.on ? 1 : n, tx = (-sn * f + cs * s) / tn * sp, tz = (-cs * f - sn * s) / tn * sp, k = 1 - Math.exp(-dt * 11); P.vx += (tx - P.vx) * k; P.vz += (tz - P.vz) * k;
  const steps = Math.max(1, Math.ceil(Math.hypot(P.vx, P.vz) * dt / 0.12)); const ox = P.x, oz = P.z; for (let i = 0; i < steps; i++) { P.x += P.vx * dt / steps; P.z += P.vz * dt / steps; collide(); } const y = floorY(P.x, P.z); P.y += (y - P.y) * (1 - Math.exp(-dt * 14)); const d = Math.hypot(P.x - ox, P.z - oz); P.bob += d; P.st += d; tu.d += d; if (P.st > 1.25) { P.st = 0; A.sfx('step'); }
}
const RAD = 0.3;
function collide() {
  for (let it = 0; it < 3; it++) {
    for (const g of SEG) { const dx = g.bx - g.ax, dz = g.bz - g.az, t = clamp(((P.x - g.ax) * dx + (P.z - g.az) * dz) / (dx * dx + dz * dz)), qx = P.x - g.ax - dx * t, qz = P.z - g.az - dz * t, d2 = qx * qx + qz * qz; if (d2 < RAD * RAD && d2 > 1e-9) { const d = Math.sqrt(d2), m = (RAD - d) / d; P.x += qx * m; P.z += qz * m; } }
    for (const b of BOXES) { if (!b.on) continue; const cx = clamp(P.x, b.x0, b.x1), cz = clamp(P.z, b.z0, b.z1), qx = P.x - cx, qz = P.z - cz, d2 = qx * qx + qz * qz; if (d2 >= RAD * RAD) continue; if (d2 > 1e-9) { const d = Math.sqrt(d2), m = (RAD - d) / d; P.x += qx * m; P.z += qz * m; } else { const l = P.x - b.x0, r = b.x1 - P.x, u = P.z - b.z0, w = b.z1 - P.z, m = Math.min(l, r, u, w); if (m === l) P.x = b.x0 - RAD; else if (m === r) P.x = b.x1 + RAD; else if (m === u) P.z = b.z0 - RAD; else P.z = b.z1 + RAD; } }
  }
}
const WARM = new THREE.Color(0xffdcb0), lc = new THREE.Color(), tmp = V(), par = { x: 0, y: 0 }; let hidT = 0, hov = null, tk = 0, dripT = 3;
function tick(dt) {
  U.t.value += dt; const t = U.t.value;
  for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; if (!w) continue; w.t += dt; const k = Math.min(1, w.t / w.d); w.fn(w.e(k)); if (k === 1) { tweens.splice(tweens.indexOf(w), 1); w.res(); } }
  if (ending === 2) { endT += dt; END_S.tick(t, dt, endK); const a = 0.05 + endT * 0.012; cam.position.set(-4 + Math.sin(a) * 26 + endK * 3, 7.5 + endK * 3.5, 4 + Math.cos(a) * 5 + endK * 3); cam.lookAt(6 - endK * 1, 9.2, -36); cam.fov = cam.aspect < 1.4 ? 70 : 52; cam.updateProjectionMatrix(); return; }
  if (playing && !overlay()) S.t += dt; if (playing) move(dt);
  if (!playing) { cam.position.set(1.15 + Math.sin(t * 0.12) * 0.18, 1.62, 3.55); cam.rotation.set(0.10, 0.10 + Math.sin(t * 0.1) * 0.03, 0); cur.f = 66; zone = 'B'; }
  else if (view) { par.x += ((mx / innerWidth - 0.5) * 2 - par.x) * Math.min(1, dt * 4); par.y += ((my / innerHeight - 0.5) * 2 - par.y) * Math.min(1, dt * 4); const k = VW[view] ? 1 : 0; cam.position.copy(cur.p); cam.quaternion.copy(cur.q); if (TOUCH) { par.x = par.y = 0; if (view === 'con' && cam.aspect < 1) cam.rotateY(0.24); } cam.rotateY(-par.x * 0.05 * k); cam.rotateX(-par.y * 0.035 * k); }
  else { const b = calm ? 0 : Math.min(1, Math.hypot(P.vx, P.vz) / 2.7); cam.position.set(P.x, P.y + 1.62 + Math.sin(P.bob * 5) * 0.022 * b, P.z); cam.rotation.set(P.pitch, P.yaw, 0); cur.p.copy(cam.position); cur.q.copy(cam.quaternion); cur.f = 66; hand.position.set(0.29 + Math.sin(P.bob * 2.5) * 0.008 * b, -0.235 + Math.abs(Math.sin(P.bob * 2.5)) * 0.009 * b + Math.sin(t * 1.3) * 0.002, -0.5); hand.children[0].rotation.z = Math.sin(P.bob * 2.5) * 0.05 * b + Math.sin(t * 1.1) * 0.012; }
  const f = TOUCH && view && cam.aspect < 1.7 ? Math.min(116, 2 * Math.atan(Math.tan(cur.f * Math.PI / 360) * 1.7 / cam.aspect) * 180 / Math.PI) : cam.aspect < 1.2 ? Math.min(88, cur.f * 1.25) : cur.f; cam.fov = f; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (playing) zone = zoneOf(P.x, P.z) || zone; rooms();
  const lit = S.lantern && playing, k = 1 - Math.exp(-dt * 7), F = U.flame.value; for (const [i, c] of ['x', 'y', 'z', 'w'].entries()) F[c] += ((lit && S.fl === i ? 1 : playing ? 0 : i ? 0 : 1) - F[c]) * k; lc.setHex(FL[S.fl]); if (view) lc.lerp(WARM, 0.6); U.lc.value.lerp(lc, k); hand.visible = lit && !view;
  hand.getWorldPosition(tmp); if (view || !playing) { tmp.set(0.55, 0.5, 0.1).applyQuaternion(cam.quaternion).add(cam.position); } U.lp.value.copy(tmp); spot.position.copy(tmp); cam.getWorldDirection(spot.target.position).multiplyScalar(4).add(cam.position); spot.target.updateMatrixWorld(); near.position.copy(tmp); const fk = 0.94 + Math.sin(t * 11) * 0.03 + Math.sin(t * 27) * 0.03; const I = lit ? [10, 9.5, 14, 16][S.fl] : 0; spot.intensity += (I * (view ? 0.13 : 1) * fk - spot.intensity) * k; near.intensity += ((lit ? S.fl === 3 ? 5 : 1.6 : 0) * (view ? 0.12 : 1) - near.intensity) * k; spot.color.copy(U.lc.value); near.color.copy(U.lc.value); flameS.material.color.copy(U.lc.value).multiplyScalar(5); flameH.material.color.copy(U.lc.value); flameH.scale.setScalar((S.fl === 3 ? 0.42 : 0.24) * fk);
  lampTick(dt); dust.material.uniforms.o.value.copy(cam.position); const vs = visible(zone);
  if (vs.includes('A')) R.sea.uniforms.b.value = beacon(t); if (vs.includes('C')) { U.wy.value = lvY; R.water.position.y = lvY; R.float.position.y = lvY + 0.05 + Math.sin(t * 1.4) * 0.012; }
  if (vs.includes('F')) { R.arm.forEach((g, i) => { const w = 1 - armK; g.userData.a = (g.userData.a || 0) + dt * (0.28 + i * 0.17) * w; g.rotation.set((0.5 + i * 0.9 + g.userData.a) * w + (i === 0 ? 0 : 0.0), g.userData.a * 1.3 * w, i * 0.4 * w); }); R.dp.forEach(p => { const u = p.userData; p.position.set(Math.cos(u.a + t * u.s) * u.r, Math.sin(u.b + t * u.s * 1.3) * u.r, Math.sin(u.a + t * u.s) * u.r); }); if (!S.dawn) { R.dawn.scale.setScalar(1 + armK * 0.35 + Math.sin(t * 1.1) * 0.03); } }
  for (const a of R.anim) a(t, dt); if (playing) { eye.t = Math.max(0, eye.t - dt); marks(); tutor(dt); }
  if (!S.hid && playing) { const near2 = S.fl === 2 && Math.abs(P.x + 11.5) < 2 && P.z < -2.4 && zone === 'C'; hidT = clamp(hidT + (near2 ? dt / 2.2 : -dt)); R.dis.value = hidT; if (near2 && hidT > 0.02 && hidT < 0.04) A.sfx('stone'); if (hidT >= 1) { S.hid = true; R.hid.visible = false; R.colH.on = false; save(); A.sfx('solve'); say('El muro se deshace como si nunca hubiera estado. Detrás huele a cera.'); } }
  if (playing && (zone === 'C' || zone === 'W' || zone === 'B') && (dripT -= dt) < 0) { dripT = 1.5 + Math.random() * 5; A.sfx('drip'); }
  if (playing && !view && !drag && ++tk % 2 === 0) { const c = !overlay() && !busy ? cast(0, 0) : null; hov = c; $('#ret').classList.toggle('on', !!c); const r = $('#rl'); if (c) r.textContent = nameOf(c.h); r.classList.toggle('on', !!c); }
}
let last = 0, acc = [], cool = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000 || 0.016, dt = Math.min(0.05, raw); last = now; if (overlay() && playing && !ending) { if (frame.n = (frame.n || 0) + 1, frame.n % 3) return; } tick(dt); comp.render(dt);
  if (playing && raw < 1.5 && document.visibilityState === 'visible' && !overlay()) { cool -= raw; if (cool < 0) { acc.push(raw); if (acc.length >= 70 || acc.length >= 8 && acc.reduce((a, b) => a + b, 0) > 2.5) { const m = acc.sort((a, b) => a - b)[acc.length >> 1]; acc = []; if (m > (TOUCH ? 0.027 : 0.0195)) { if (scale > 0.62) scale = Math.max(0.6, scale * 0.84); else if (prefs.q > 0) { prefs.q--; scale = 0.85; } else if (scale > 0.45) scale *= 0.85; else return; setupPost(); cool = 1.2; } } } }
}

const tipE = $('#tip'); function tip(t) { if (t) tipE.textContent = t; tipE.style.opacity = t ? 1 : 0; }
function ui() {
  const cv = $('#gl'); let dn = null;
  addEventListener('mousemove', e => { if (locked()) { const s = 0.0021 * prefs.sens; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400 || view || busy && ending) return; P.yaw -= e.movementX * s; tu.yaw += Math.abs(e.movementX * s); P.pitch = clamp(P.pitch - e.movementY * s, -1.45, 1.45); return; } mx = e.clientX; my = e.clientY; if (dn && drag && !view) { P.yaw += (e.clientX - dn.x) * 0.0042 * prefs.sens; tu.yaw += Math.abs(e.clientX - dn.x) * 0.0042; P.pitch = clamp(P.pitch + (e.clientY - dn.y) * 0.0042 * prefs.sens, -1.45, 1.45); dn.m += Math.abs(e.clientX - dn.x) + Math.abs(e.clientY - dn.y); dn.x = e.clientX; dn.y = e.clientY; } tipE.style.transform = `translate(${Math.min(mx + 18, innerWidth - tipE.offsetWidth - 8)}px,${Math.max(4, my - 34)}px)`; if (e.target === cv && playing && !busy && (view || drag)) { const c = cast(mx / innerWidth * 2 - 1, 1 - my / innerHeight * 2); tip(c ? nameOf(c.h) : null); document.body.style.cursor = c ? 'pointer' : ''; } else tip(null); });
  cv.addEventListener('mousedown', e => { if (e.button === 0) dn = { x: e.clientX, y: e.clientY, m: 0 }; }); addEventListener('mouseup', () => setTimeout(() => dn = null));
  cv.addEventListener('click', e => { if (!playing || ending || busy) return; if (!view && !drag && !locked()) return lock(); if (drag && dn && dn.m > 6) return; const c = view || drag ? cast(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2) : cast(0, 0); if (c) { c.h.act(c.i); tip(null); } });
  addEventListener('contextmenu', e => { e.preventDefault(); if (overlay()) close(); else leave(); }); $('#back').onclick = leave; $('#cta').onclick = () => { $('#cta').hidden = true; lock(); };
  addEventListener('keydown', e => {
    if (!playing || ending || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, o = overlay(), P2 = $('#panel').classList.contains('on'); if (/^(Arrow|Space|Tab)/.test(c) && e.target.type !== 'range') e.preventDefault(); if (e.repeat) return;
    if (c === 'KeyM') { prefs.mute = !prefs.mute; vol(); return; }
    if (c === 'Escape') { if (performance.now() - unlockAt < 300) return; if (o) close(); else if (!busy) panel('set'); return; }
    if (c === 'KeyF' || c === 'KeyI' || c === 'KeyH') { const t = c === 'KeyH' ? 'hint' : 'inv'; if (P2 && tabNow === t) close(); else if (!busy) panel(t); return; }
    if (o) { if (c === 'KeyE' || c === 'Enter' && !P2) close(); return; }
    keys[c] = true; const d = /^(?:Digit|Numpad)([123])$/.exec(c); if (d) flame(d[1] - 1); if (busy) return; if (view) { if (/^Key[QWASDE]$/.test(c)) leave(); return; } if (c === 'KeyE') { const q = cast(0, 0); q && q.h.act(q.i); }
  });
  addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); addEventListener('wheel', e => { if (!playing || S.dawn || overlay() || !S.lantern) return; const L = [0, ...(S.gG ? [1] : []), ...(S.gB ? [2] : [])]; if (L.length > 1 && Math.abs(e.deltaY) > 3 && performance.now() - (ui.w || 0) > 220) { ui.w = performance.now(); flame(L[(L.indexOf(S.fl) + (e.deltaY > 0 ? 1 : L.length - 1)) % L.length]); } }, { passive: true });
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = close); document.querySelectorAll('.veil').forEach(v => v.addEventListener('click', e => { if (e.target === v) close(); }));
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { if (!busy) panel(b.dataset.open); }); document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { A.sfx('click'); panel(b.dataset.tab); });
  const vol = () => { A.setSound(prefs.mute ? 0 : prefs.vol); $('#vol').value = prefs.mute ? 0 : prefs.vol * 100; savePrefs(); }; $('#vol').value = prefs.mute ? 0 : prefs.vol * 100; $('#vol').oninput = e => { prefs.vol = e.target.value / 100; prefs.mute = false; vol(); }; $('#vol').onchange = () => A.sfx('glass'); $('#sens').value = prefs.sens * 100; $('#sens').oninput = e => { prefs.sens = e.target.value / 100; savePrefs(); };
  const mk = () => { $('#marks').textContent = prefs.marks ? 'Al acercarme' : TOUCH ? 'Solo con el ojo' : 'Solo con Espacio'; }; mk(); $('#marks').onclick = () => { prefs.marks = !prefs.marks; mk(); savePrefs(); };
  const nf = () => { $('#bFull').textContent = 'Aquí no se puede: usa F11'; }; document.addEventListener('fullscreenchange', () => { const f = !!document.fullscreenElement; $('#bFull').textContent = f ? 'Desactivar' : 'Activar'; if (f) navigator.keyboard?.lock?.(['Escape'])?.catch?.(() => { }); }); $('#bFull').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()?.catch(nf); } catch { nf(); } };
  const q = () => { prefs.q = (prefs.q + 2) % 3; scale = 1; cool = 1; savePrefs(); setupPost(); }; $('#qual').onclick = $('#qual2').onclick = q;
  let sure = false; $('#reset').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Pulsa otra vez para borrar la partida'; return; } reset(); }; if (saved && !saved.end && saved.t > 5) { $('#cont').hidden = false; const s = $('#start'); s.className = 'alt'; s.textContent = 'Empezar de cero'; } $('#cont').onclick = () => { if (TOUCH) wide(); begin(true); }; $('#start').onclick = () => { if (TOUCH) wide(); begin(false); };
  if (TOUCH) {
    const at = (x, y, far) => cast(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, far), reach = (x, y) => { let c = at(x, y); for (const q of [16, 32]) for (let k = 0; k < 8 && !c; k++) c = at(x + Math.cos(k * Math.PI / 4) * q, y + Math.sin(k * Math.PI / 4) * q); return c; };
    setupTouch({
      busy: () => busy, live: () => playing && !ending && !overlay(), near: () => !!view, sfx: A.sfx, panel, pick: reach,
      look(dx, dy) { if (view || busy && !playing) return; const s = 0.0052 * prefs.sens * (cam.fov / 66); P.yaw -= dx * s; P.pitch = clamp(P.pitch - dy * s, -1.45, 1.45); tu.yaw += Math.abs(dx * s) * 1.6; },
      turn(h, s, w) { const c = h.o.getWorldPosition(V()); if (w) c.y += s * 0.03; else c.x += s * 0.1; h.act({ point: c }); },
      tap(x, y) { if (busy) return; const c = reach(x, y); if (c) { navigator.vibrate?.(8); c.h.act(c.i); return; } if (view) return; const q = at(x, y, true); if (q && !q.h.nm && !SEG.some(g => cross(cam.position.x, cam.position.z, q.i.point.x, q.i.point.z, g))) say('Desde aquí no llego. Tengo que acercarme.', 2400); },
      hidden(h) { if (!playing) return; if (h) { save(); A.setSound(0); } else { A.initAudio(); A.setSound(prefs.mute ? 0 : prefs.vol); } },
      lost() { save(); const l = $('#load'); l.classList.remove('out'); $('#lt').textContent = 'El móvil ha cerrado los gráficos para ahorrar memoria. Toca para seguir donde estabas.'; l.onclick = () => location.reload(); }
    });
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(setupPost, 120); }); setInterval(() => { if (playing && !ending) save(); }, 8000);
}

async function boot() {
  await prog(0.04); await Promise.race([Promise.all(['40px Alegreya', 'italic 40px Alegreya', '600 40px Alegreya', '40px Caveat', '40px "Julius Sans One"'].map(f => document.fonts.load(f, 'aáñ0'))).catch(() => { }), wait(5000)]);
  await prog(0.1, 'Tallando la piedra'); let k = 0.1; await buildMaterials(() => prog(k += 0.07)); await prog(0.42, 'Llenando la cisterna'); await buildAll(() => prog(k = Math.max(k, 0.42) + 0.035)); for (const id in ROOMS) { freeze(ROOMS[id]); scene.add(ROOMS[id].g); } END_S = buildEnd(); scene.updateMatrixWorld(true); lights(); buildHand(); buildDust(); wire(); sync(); await prog(0.72, 'Encendiendo los faroles'); buildEnvs(); makeThumbs(); setupPost(); await prog(0.82, 'Limpiando los cristales');
  for (const id in ROOMS) ROOMS[id].g.visible = true; hand.visible = true; scene.environment = envs.B; try { await renderer.compileAsync(scene, cam); await renderer.compileAsync(END_S.s, cam); } catch { } await prog(0.92); const pc = []; scene.traverse(o => { if (o.frustumCulled) { pc.push(o); o.frustumCulled = false; } }); comp.render(0.016); rpass.scene = END_S.s; comp.render(0.016); rpass.scene = scene; pc.forEach(o => o.frustumCulled = true); visKey = ''; ui(); lampTick(1, true); await prog(1); tick(0.016); lampTick(1, true); comp.render(0.016); $('#load').classList.add('out'); last = performance.now(); requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); $('#lt').textContent = 'Tu navegador no ha podido iniciar los gráficos 3D. Prueba con Chrome, Edge o Firefox actualizados.'; });

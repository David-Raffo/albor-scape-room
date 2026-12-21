import { joy, eye } from './touch.js';

export const pad = { on: false, kind: 'x', sel: null };
const $ = s => document.querySelector(s);
const NAMES = {
  x: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', st: 'Menú', se: 'Vista' },
  p: { a: '✕', b: '○', x: '□', y: '△', lb: 'L1', rb: 'R1', st: 'Options', se: 'Create' },
  n: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', st: '+', se: '−' }
};
const kindOf = id => /054c|playstation|dualshock|dualsense|ps[345]|^wireless controller/i.test(id) ? 'p' : /057e|nintendo|switch|joy-?con/i.test(id) ? 'n' : 'x';
const N = () => NAMES[pad.kind], k = b => `<kbd class="pb">${N()[b]}</kbd>`, st = l => `<kbd class="pb ps">${l}</kbd>`;
const TIP = {
  look: () => st('R') + '<span>Mueve el stick derecho para mirar</span>',
  walk: () => st('L') + '<span>Camina con el stick izquierdo. A fondo vas más rápido</span>',
  use: () => k('a') + '<span>Acércate al escritorio, apunta a la carta y púlsalo</span>',
  inv: () => k('x') + '<span>Abre el inventario: ahí se guardan los papeles y los objetos</span>',
  spot: () => k('y') + '<span>Mantenlo pulsado para ver todo lo que se puede usar</span>',
  zoom: () => st('L') + '<span>Elige una pieza y muévela. Con</span>' + k('b') + '<span>te alejas</span>',
  flame: () => k('lb') + k('rb') + '<span>Cambia la luz del farol</span>'
};
export const padTip = id => TIP[id]();
const CTL = () => [[st('L'), 'Caminar. A fondo vas más rápido'], [st('R'), 'Mirar alrededor'], [k('a'), 'Usar lo que tienes en el centro de la pantalla'], [k('b'), 'Volver o cerrar'], [k('y'), 'Mantén pulsado para ver todo lo que se puede usar'], [k('lb') + ' ' + k('rb'), 'Cambiar la luz del farol y pasar de pestaña'], [k('x'), 'Inventario: objetos y papeles'], [k('se'), 'Pistas'], [k('st'), 'Pausa y ajustes'], ['Cruceta', 'En los puzles, elegir pieza y girar ruedas y platos']];

export function setupPad(g) {
  const was = {}, rep = {}, orig = new Map(); let foc = null, box = null, mine = false, lastRect = null, ctl = null, how = null;
  const keep = e => { if (e && !orig.has(e)) orig.set(e, e.textContent); return e; };
  const label = () => {
    const L = { '#leg [data-open=inv] kbd': 'x', '#leg [data-open=hint] kbd': 'se', '#leg [data-open=set] kbd': 'st', '#back kbd': 'b' };
    for (const q in L) { const e = keep($(q)); if (e) e.textContent = pad.on ? N()[L[q]] : orig.get(e); }
    const c = $('#tctl .ctl'); ctl ??= c.innerHTML; c.innerHTML = pad.on ? CTL().map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('') : ctl;
    const h = $('#menu .how'); how ??= h.textContent; h.textContent = pad.on ? `Mando conectado. Pulsa ${N().a} para empezar.${navigator.userActivation?.hasBeenActive === false ? (matchMedia('(pointer:coarse)').matches ? ' Toca antes la pantalla para que haya sonido.' : ' Haz antes un clic para que haya sonido.') : ''}` : how;
  };
  const focus = e => { foc?.classList.remove('foc'); foc = e; if (e) { e.classList.add('foc'); e.scrollIntoView?.({ block: 'nearest' }); lastRect = e.getBoundingClientRect(); } };
  const set = v => { if (pad.on === v) return; pad.on = v; document.body.classList.toggle('pad', v); if (!v) { focus(null); pad.sel = null; $('#sel').classList.remove('on'); if (mine) { joy.on = false; joy.x = joy.y = 0; mine = false; } } label(); g.mode(v); };
  addEventListener('mousemove', e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) set(false); }, true);
  for (const t of ['keydown', 'mousedown', 'touchstart']) addEventListener(t, () => set(false), true);
  for (const t of ['click', 'pointerup', 'keydown']) addEventListener(t, e => { if (!e.isTrusted) return; g.wake(); if (pad.on) label(); }, true);
  addEventListener('gamepadconnected', e => { pad.kind = kindOf(e.gamepad.id); g.found(); });
  addEventListener('gamepaddisconnected', () => { if (pad.on) { set(false); g.gone(); } });

  const shown = e => { if (e.disabled || e.closest('[hidden]')) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; };
  const place = () => { const q = $('#giro'); if (getComputedStyle(q).display !== 'none') return q; for (const s of ['#fin.on', '.veil.on', '#pro.on']) { const e = $(s); if (e) return e; } return g.playing() ? null : $('#menu'); };
  const list = b => [...b.querySelectorAll('button,input')].filter(shown);
  const first = L => L.find(e => e.matches('#cont,#start.main,#go,#gira,#again')) || L.find(e => !e.closest('#tabs') && !e.classList.contains('x') && !e.closest('.foot')) || L.find(e => e.matches('.main,.pill')) || L[0];
  const mid = r => [r.left + r.width / 2, r.top + r.height / 2];
  const near = (from, L, dx, dy) => { let b = null, s = 1e9; for (const o of L) { const x = o.x - from[0], y = o.y - from[1], a = x * dx + y * dy, c = Math.abs(x * dy) + Math.abs(y * dx); if (a < 6 || c > a * 3 + 30) continue; const q = a + c * 2; if (q < s) { s = q; b = o; } } return b; };
  const step = (id, v, dt) => { if (!v) { rep[id] = 0; return false; } if (!rep[id]) { rep[id] = 0.38; return true; } rep[id] -= dt; if (rep[id] <= 0.0001) { rep[id] = 0.13; return true; } return false; };
  const dz = (x, y) => { const m = Math.hypot(x, y); if (m < 0.17) return [0, 0, 0]; const q = Math.min(1, (m - 0.17) / 0.78); return [x / m * q, y / m * q, q]; };
  const buzz = (gp, d, s) => { try { gp.vibrationActuator?.playEffect?.('dual-rumble', { duration: d, strongMagnitude: s, weakMagnitude: s * 1.4 })?.catch?.(() => { }); } catch { } };

  function menu(b, D, hit, ry, dt) {
    const L = list(b); if (!L.length) return; if (!foc || !L.includes(foc)) { let n = null; if (box === b && lastRect) { const [x, y] = mid(lastRect); n = L.map(e => [e, Math.hypot(...mid(e.getBoundingClientRect()).map((v, i) => v - [x, y][i]))]).filter(q => q[1] < 60).sort((a, c) => a[1] - c[1])[0]?.[0]; } focus(n || first(L)); } box = b;
    const range = foc.type === 'range';
    if (range && (D.l || D.r)) { foc.value = +foc.value + (D.r ? 5 : -5); foc.dispatchEvent(new Event('input', { bubbles: true })); foc.dispatchEvent(new Event('change', { bubbles: true })); }
    else for (const [q, x, y] of [['l', -1, 0], ['r', 1, 0], ['u', 0, -1], ['d', 0, 1]]) if (D[q]) { const n = near(mid(foc.getBoundingClientRect()), L.filter(e => e !== foc).map(e => { const [a, c] = mid(e.getBoundingClientRect()); return { e, x: a, y: c }; }), x, y); if (n) { focus(n.e); g.sfx('tick'); } }
    if (ry) { const e = [...b.querySelectorAll('.sheet,#idet,.tab.on')].concat(b).find(e => e.scrollHeight - e.clientHeight > 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (e) e.scrollTop += ry * 900 * dt; }
    const tabs = [...b.querySelectorAll('[data-tab]')]; if (tabs.length && (hit.lb || hit.rb)) { const i = tabs.findIndex(e => e.classList.contains('on')); tabs[(i + (hit.rb ? 1 : tabs.length - 1)) % tabs.length].click(); focus(first(list(b))); return; }
    if (hit.a && !range) { const e = foc; e.click(); if (!e.isConnected) foc = null; return; }
    if (hit.b) { if (b.id === 'giro') $('#vert').click(); else if (b.classList.contains('veil')) { g.close(); focus(null); } return; }
    if (b.id === 'panel') { const t = hit.x ? 'inv' : hit.se ? 'hint' : hit.st ? 'set' : null; if (t) { if (g.tab() === t || t === 'set') g.close(); else g.panel(t); focus(null); } }
  }
  function close(D, hit) {
    const L = g.items(), S = $('#sel'); let s = L.find(o => o.h === pad.sel) || L.sort((a, b) => a.x - b.x || a.y - b.y)[0]; pad.sel = s?.h || null; S.classList.toggle('on', !!s && !g.busy());
    if (hit.b) return g.leave(); if (!s) return;
    if (!g.busy()) {
      const w = s.name === 'Rueda', p = s.name === 'Plato';
      if (w && (D.u || D.d)) g.turn(s.h, D.d ? 1 : -1, true); else if (p && (D.l || D.r)) g.turn(s.h, D.r ? 1 : -1, false); else for (const [q, x, y] of [['l', -1, 0], ['r', 1, 0], ['u', 0, -1], ['d', 0, 1]]) if (D[q]) { const n = near([s.x, s.y], L.filter(o => o !== s), x, y); if (n) { s = n; pad.sel = n.h; g.sfx('tick'); } }
      if (hit.a) { if (w || p) g.turn(s.h, 1, w); else g.use(s.h); return; }
    }
    S.style.transform = `translate(${s.x}px,${s.y}px)`; S.lastChild.textContent = s.name;
  }
  return function poll(dt) {
    let gp = null; try { for (const q of navigator.getGamepads?.() || []) if (q?.connected && (!gp || q.buttons.some(b => b.pressed))) gp = q; } catch { } if (!gp) return;
    const B = i => !!gp.buttons[i]?.pressed || (gp.buttons[i]?.value || 0) > 0.5, X = i => gp.axes[i] || 0, [lx, ly, lm] = dz(X(0), X(1)), [rx, ry, rm] = dz(X(2), X(3));
    const now = { a: B(0) || B(7), b: B(1), x: B(2), y: B(3), lb: B(4), rb: B(5), se: B(8), st: B(9) }, any = lm > 0.25 || rm > 0.25 || gp.buttons.some(b => b.pressed), hit = {}; for (const q in now) { hit[q] = now[q] && !was[q]; was[q] = now[q]; }
    if (any && !pad.on) { pad.kind = kindOf(gp.id); set(true); for (const q in hit) if (g.playing()) hit[q] = false; } if (!pad.on) return;
    const D = { l: step('l', B(14) || lx < -0.55, dt), r: step('r', B(15) || lx > 0.55, dt), u: step('u', B(12) || ly < -0.55, dt), d: step('d', B(13) || ly > 0.55, dt) };
    const rest = () => { if (mine) { joy.on = false; joy.x = joy.y = 0; mine = false; } }, b = place();
    if (b) { rest(); $('#sel').classList.remove('on'); menu(b, D, hit, ry, dt); return; } if (foc) focus(null); box = null;
    if (g.ending()) return rest();
    if (now.y) eye.t = Math.max(eye.t, 0.2);
    if (!g.busy()) { if (hit.x) return g.panel('inv'); if (hit.se) return g.panel('hint'); if (hit.st) return g.panel('set'); }
    if (hit.lb || hit.rb) g.flame(hit.rb ? 1 : -1);
    if (g.view()) { rest(); close(D, hit); return; } $('#sel').classList.remove('on'); pad.sel = null;
    if (lm) { joy.on = mine = true; joy.x = lx; joy.y = ly; } else rest();
    if (rm) g.look(rx * rm, ry * rm, dt); if (hit.a && !g.busy() && g.aim()) buzz(gp, 60, 0.22);
  };
}

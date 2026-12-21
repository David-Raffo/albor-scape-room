export const TOUCH = matchMedia('(pointer:coarse)').matches;
export const joy = { on: false, x: 0, y: 0 };
export const eye = { t: 0 };

const $ = s => document.querySelector(s);
const HAND = '<svg viewBox="0 0 34 42"><path d="M12 24V8a3.5 3.5 0 0 1 7 0v11l8 2.4c2.6.8 4 2.6 3.6 5.4L29 38H14L6.4 28.6c-2-2.6 1-5.6 3.4-3.6z"/>', TAP = HAND + '<path class="r" d="M7 9a9 9 0 0 1 17 0"/></svg>', SIDE = HAND + '<path class="r" d="M2 8h6M23 8h9M5 5L2 8l3 3M29 5l3 3-3 3"/></svg>';
const ic = p => `<svg class="i" viewBox="0 0 24 24">${p}</svg>`;
export const ICON = {
  eye: ic('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  bag: ic('<path d="M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2M9 13h6"/>'),
  bulb: ic('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>'),
  pause: ic('<path d="M9 6v12M15 6v12"/>')
};
export const TIPS = {
  look: SIDE + '<span>Desliza el dedo por la derecha para mirar</span>',
  walk: '<span class="jy"></span><span>Pon el pulgar a la izquierda y arrástralo para caminar. Cuanto más lejos, más rápido</span>',
  use: TAP + '<span>Acércate al escritorio y toca la carta</span>',
  inv: ICON.bag + '<span>Toca la bolsa: ahí se guardan los papeles y los objetos</span>',
  spot: ICON.eye + '<span>Toca el ojo para ver todo lo que se puede usar</span>',
  zoom: TAP + '<span>Toca las piezas. Las ruedas y los platos giran deslizando el dedo</span>',
  flame: TAP + '<span>Toca los colores de abajo a la derecha para cambiar la luz del farol</span>'
};
const CTL = [['Pulgar izquierdo', 'Caminar. Cuanto más lejos lo arrastres, más rápido'], ['Pulgar derecho', 'Mirar alrededor'], ['Un toque', 'Usar lo que tocas, si estás cerca'], [ICON.eye, 'Ver durante unos segundos todo lo que se puede usar'], [ICON.bag, 'Inventario: objetos y papeles'], [ICON.bulb, 'Pistas'], [ICON.pause, 'Pausa y ajustes'], ['Los colores de abajo', 'Cambiar la luz del farol'], ['Deslizar', 'Girar ruedas y platos. También puedes tocarlos'], ['Volver', 'Alejarte de lo que estás mirando']];

const root = document.documentElement, full = () => document.fullscreenElement || document.webkitFullscreenElement;
let off = false;
const lay = () => { try { screen.orientation?.lock?.('landscape')?.catch?.(() => { }); } catch { } };
export function wide(lock = !document.body.classList.contains('vertical')) {
  if (off) return; if (full()) { if (lock) lay(); return; }
  try { const p = (root.requestFullscreen || root.webkitRequestFullscreen)?.call(root, { navigationUI: 'hide' }); Promise.resolve(p).then(() => { if (lock) lay(); }).catch(() => { }); } catch { }
}
if (TOUCH) {
  document.body.classList.add('touch');
  const can = document.fullscreenEnabled && screen.orientation?.lock; $('#gira').hidden = !can; $('#gira').onclick = () => wide(true); $('#vert').onclick = () => document.body.classList.add('vertical');
  const flat = () => (screen.orientation?.type || '').startsWith('landscape') || !screen.orientation && innerWidth > innerHeight;
  screen.orientation?.addEventListener?.('change', () => { if (flat()) wide(false); });
  addEventListener('touchend', e => { if (e.target.closest?.('#bFull,#giro')) return; if (flat()) wide(false); }, true);
  document.addEventListener('click', e => { if (e.target.closest?.('#bFull')) off = !!full(); }, true);
}

export function setupTouch(g) {
  const cv = $('#gl'), ring = $('#joy'), knob = ring.firstElementChild, fingers = new Map(), R = 58;
  $('#tb').hidden = false;
  $('#tb').innerHTML = `<button data-t="eye" aria-label="Ver lo que se puede usar">${ICON.eye}</button><button data-t="inv" aria-label="Inventario">${ICON.bag}</button><button data-t="hint" aria-label="Pistas">${ICON.bulb}</button><button data-t="set" aria-label="Pausa">${ICON.pause}</button>`;
  $('#tb').onclick = e => { const b = e.target.closest('button'); if (!b || g.busy()) return; if (b.dataset.t === 'eye') { eye.t = 4; g.sfx('glass'); } else g.panel(b.dataset.t); };
  $('#tctl .ctl').innerHTML = CTL.map(([a, b]) => `<div><span>${a}</span><span>${b}</span></div>`).join('');
  $('#menu .how').textContent = 'Se juega con los dos pulgares. Los controles se explican al empezar.';
  $('#vsens').textContent = 'Velocidad al mirar';
  $('#marks').textContent = $('#marks').textContent.replace('Espacio', 'el ojo');

  const rest = () => { joy.on = false; joy.x = joy.y = 0; ring.classList.remove('on'); };
  const free = () => { fingers.clear(); rest(); };
  const start = e => {
    e.preventDefault(); if (!g.live()) return;
    for (const t of e.changedTouches) {
      const f = { x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t: performance.now(), m: 0, k: 'look', acc: 0 };
      if (g.near()) { const c = g.pick(f.x, f.y); f.k = c && ['Rueda', 'Plato'].includes(c.h.name) ? c.h.name : 'tap'; f.c = c; }
      else if (f.x < innerWidth * 0.42 && ![...fingers.values()].some(q => q.k === 'joy')) f.k = 'joy';
      fingers.set(t.identifier, f);
    }
  };
  const move = e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const f = fingers.get(t.identifier); if (!f) continue; const dx = t.clientX - f.x, dy = t.clientY - f.y; f.x = t.clientX; f.y = t.clientY; f.m = Math.max(f.m, Math.hypot(f.x - f.x0, f.y - f.y0));
      if (f.k === 'look') g.look(dx, dy);
      else if (f.k === 'joy') { if (f.m < 9 && !joy.on) continue; if (!joy.on) { joy.on = true; ring.style.transform = `translate(${f.x0}px,${f.y0}px)`; ring.classList.add('on'); } const x = f.x - f.x0, y = f.y - f.y0, d = Math.hypot(x, y) || 1, c = Math.min(1, d / R), q = c < 0.14 ? 0 : (c - 0.14) / 0.86; joy.x = x / d * q; joy.y = y / d * q; knob.style.transform = `translate(${x / d * c * R}px,${y / d * c * R}px)`; ring.classList.toggle('run', q > 0.94); }
      else if (f.k === 'Rueda' || f.k === 'Plato') { const w = f.k === 'Rueda', step = w ? 24 : 32; f.acc += w ? dy : dx; if (Math.abs(f.acc) >= step && !g.busy()) { const s = Math.sign(f.acc); f.acc -= s * step; g.turn(f.c.h, s, w); } }
    }
  };
  const end = e => {
    e.preventDefault();
    for (const t of e.changedTouches) { const f = fingers.get(t.identifier); if (!f) continue; fingers.delete(t.identifier); if (f.k === 'joy') rest(); if (e.type === 'touchend' && f.m < 11 && performance.now() - f.t < 450) g.tap(f.x0, f.y0); }
  };
  const o = { passive: false }; cv.addEventListener('touchstart', start, o); cv.addEventListener('touchmove', move, o); cv.addEventListener('touchend', end, o); cv.addEventListener('touchcancel', end, o);
  for (const k of ['gesturestart', 'dblclick']) document.addEventListener(k, e => e.preventDefault(), o);
  document.addEventListener('visibilitychange', () => { free(); g.hidden(document.hidden); });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); g.lost(); });
  return { free };
}

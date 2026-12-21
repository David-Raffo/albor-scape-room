import assert from 'node:assert/strict';
import fs from 'node:fs';

const leer = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
const GEO = Function('return ' + /export const GEO = (\{.*?\});/.exec(leer('rooms.js'))[1])();
const VALV = JSON.parse(/R\.valv = (\[[^\]]+\])/.exec(leer('rooms.js'))[1]);

const cola = [[8, 0]], vistos = new Set([8]);
let pasos = null;
while (cola.length && pasos === null) {
  const [n, d] = cola.shift();
  if (n === 4) pasos = d;
  for (const v of VALV) { const k = n + v; if (k >= 0 && k <= 9 && !vistos.has(k)) { vistos.add(k); cola.push([k, d + 1]); } }
}
assert.equal(pasos, 7);

const igual = (q, x, y) => q[0] === x && q[1] === y;
function dianas(estado) {
  const dadas = new Set(), haz = [[...GEO.src, 0, 1]], vistos = new Set();
  while (haz.length) {
    let [x, y, dx, dy] = haz.pop();
    while (true) {
      x += dx; y += dy;
      const k = [x, y, dx, dy].join(); if (vistos.has(k)) break; vistos.add(k);
      const r = GEO.rec.findIndex(q => igual(q, x, y)); if (r >= 0) { dadas.add(r); break; }
      if (x < 0 || y < 0 || x > 4 || y > 4 || GEO.blk.some(q => igual(q, x, y))) break;
      const m = GEO.mir.findIndex(q => igual(q, x, y));
      if (m >= 0) [dx, dy] = estado >> m & 1 ? [-dy, -dx] : [dy, dx];
      else if (igual(GEO.spl, x, y)) haz.push([x, y, -dy, -dx]);
    }
  }
  return dadas.size;
}
const buenas = Array.from({ length: 1 << GEO.mir.length }, (_, i) => i).filter(i => dianas(i) === GEO.rec.length);
assert.deepEqual(buenas, [67]);
console.log('Válvulas: 7 movimientos como mínimo. Espejos: una única solución entre 128.');

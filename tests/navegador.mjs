import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '../public');
const TIPOS = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json' };
const CSP = /Content-Security-Policy "([^"]+)"/.exec(fs.readFileSync(path.resolve(RAIZ, '../nginx.conf'), 'utf8'))[1];
const HILO = `
window.G = {
  get S() { return S; }, R, P, VW, cur, cam, tick, hots, scene,
  joy, eye, pad, poll: dt => poll(dt), get overlay() { return !!overlay(); },
  get view() { return view; }, get busy() { return busy; }, get zone() { return zone; }, cast,
  V, render() { comp.render(0.016); },
  at(x, z, yaw, pitch = 0) { P.x = x; P.z = z; P.y = floorY(x, z); P.yaw = yaw; P.pitch = pitch; P.vx = P.vz = 0; zone = zoneOf(x, z); view = null; tick(0.05); lampTick(1, true); lampTick(1, true); for (let i = 0; i < 14; i++) tick(0.05); },
  zoom(id) { const v = VW[id]; view = id; cur.p.copy(v.p); cur.q.copy(v.q); cur.f = v.f; hud(); tick(0.02); }, sync
};
window.requestAnimationFrame = () => 0;`;

export async function abrir({ ancho = 960, alto = 540, calidad = 0, partida = null, gl = true, movil = false } = {}) {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: gl ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] : ['--disable-gpu', '--disable-3d-apis', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: ancho, height: alto }, ...(movil && { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) }), errs = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|parallel_shader/.test(m.text())) errs.push(m.text().slice(0, 900)); });
  p.on('pageerror', e => errs.push(e.stack));
  await p.route('**/*', r => {
    const u = new URL(r.request().url()), f = path.join(RAIZ, u.pathname === '/' ? 'index.html' : u.pathname);
    if (u.hostname !== 'albor.test') { errs.push('petición externa: ' + u.href); return r.abort(); }
    if (!fs.existsSync(f)) { errs.push('falta ' + u.pathname); return r.fulfill({ status: 404, body: '' }); }
    let body = fs.readFileSync(f); if (u.pathname === '/main.js') body = body + HILO;
    r.fulfill({ body, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', headers: { 'content-security-policy': CSP } });
  });
  await p.addInitScript(([q, s]) => { localStorage.setItem('albor-v1-p', JSON.stringify({ q, vol: 1 })); if (s) localStorage.setItem('albor-v1', JSON.stringify(s)); }, [calidad, partida]);
  await p.goto('https://albor.test/');
  await p.waitForFunction(() => document.querySelector('#load').classList.contains('out') || /no ha podido|No se ha podido|no tiene activados/.test(document.querySelector('#lt').textContent), null, { timeout: 240000, polling: 200 });
  return { b, p, errs };
}

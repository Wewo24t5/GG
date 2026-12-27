/* Симуляция темпа: node socks/sim.mjs — примерный игрок, покупает самое дешёвое полезное. */
import { Game, ROOMS, TOTAL, UP } from './logic.js';
const LEG = 2.6, g = new Game(null, (t, d) => { if (t === 'door') log(`дверь: ${ROOMS[d].name}`); if (t === 'link') log(`участок ${d + 1}`); if (t === 'win') log('ПОБЕДА'); });
const s = g.s, log = (m) => console.log(`${(s.time / 60).toFixed(1).padStart(6)} мин  ${m}   переработано ${s.rec}`);
let busy = 0, bots = [], next = 0;
const room = () => ROOMS.findIndex((_, i) => g.open(i) && s.rooms[i] > 0);
while (!s.won && s.time < 3600 * 12) {
  g.step(0.1); busy -= 0.1;
  while (bots.length < s.lv.bots) bots.push({ t: 0, n: 0 });
  for (const b of bots) if ((b.t -= 0.1) <= 0) { s.hop += b.n; const r = room(); b.n = r < 0 ? 0 : g.take(r, g.botCap); b.t = 11; }
  if (busy > 0) continue;
  if (s.time > next) {
    next = s.time + 10;
    let l = ['seg', ...Object.keys(UP)].filter((k) => !g.locked(k) && g.cost(k) < Infinity).sort((a, b) => g.cost(a) - g.cost(b));
    if (l[0] && g.cost(l[0]) <= s.coins) { const k = l[0]; g.buy(k); if (k === 'seg') g.place(s.seg.indexOf(0)); busy = 2; next = 0; continue; }
  }
  const did = ['rec', 'iron', 'dry', 'wash', 'hop'].some((k) => {
    if (k === 'hop' && !g.link(0)) return false;
    const p = g.peek(k); if (!p.act) return false;
    if (k === 'wash' && p.t.startsWith('Запустить') && room() >= 0) return false;
    const [w] = p.act(); busy = w === 'iron' ? 0.25 : LEG / (1 + 0.15 * s.lv.boots); return true;
  });
  if (!did) { const r = room(); if (r >= 0 && g.grab(r)) busy = LEG + 1; }
  if (g.count(bots.reduce((a, b) => a + b.n, 0)) !== TOTAL) throw new Error('носки потерялись');
}
log('конец ' + JSON.stringify(s.lv) + ' монет ' + Math.round(s.coins));

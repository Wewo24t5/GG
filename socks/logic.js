/* Миллион носков — чистая логика (без графики): экономика, машины, конвейер. Числа носков всегда целые,
   сумма по всему дому всегда ровно TOTAL. */
export const ROOMS = [
  { name: 'Прачечная', socks: 300, need: 0 },
  { name: 'Холл', socks: 2700, need: 120 },
  { name: 'Гостиная', socks: 17000, need: 1800 },
  { name: 'Библиотека', socks: 80000, need: 13000 },
  { name: 'Бальный зал', socks: 300000, need: 70000 },
  { name: 'Бассейн', socks: 600000, need: 280000 },
];
export const TOTAL = ROOMS.reduce((a, r) => a + r.socks, 0);

export const HANDS = [['Одна рука', 1], ['Две руки', 3], ['Охапка', 8], ['Корзина', 20], ['Большая корзина', 60], ['Носкосос', 200], ['Носкосос Турбо', 800], ['Носкосос Ураган', 3000]];
export const GOODS = [['нитки', 1], ['тряпки', 2], ['варежки', 4], ['шарфы', 8], ['свитера', 16], ['ковры', 32], ['гобелены', 64]];
const geo = (a, k) => (l) => Math.round(a * k ** l);
export const UP = {
  hands: { max: HANDS.length - 1, cost: (l) => [4, 20, 120, 900, 12000, 150000, 1500000][l] },
  wash: { max: 10, cost: geo(30, 3.35) },
  dry: { max: 10, cost: geo(25, 3.35) },
  iron: { max: 10, cost: geo(25, 3.35) },
  rec: { max: GOODS.length - 1, cost: (l) => [60, 700, 9000, 90000, 800000, 6000000][l] },
  boots: { max: 4, cost: (l) => [35, 600, 15000, 300000][l] },
  bots: { max: 8, cost: geo(700, 3) },
  botcap: { max: 7, cost: geo(1200, 3.6) },
};
export const SEG = 3, LINKS = 4;                       // 4 участка конвейера по 3 секции
export const segCost = (i) => Math.round(10 * 1.34 ** i);
export const WASH_T = 6, DRY_T = 8, IRON_T = 6, BELT_T = 1.7;

export const RARE = [
  ['Носок с дыркой', 'Дырка в идеальном состоянии.'], ['Парадный носок', 'Надевали один раз. На руку.'],
  ['Носок дворецкого', 'Накрахмален до твёрдости фанеры.'], ['Левый носок', 'Утверждает, что он правый.'],
  ['Диванный носок', 'Жил между подушек с 1987 года.'], ['Носок с пультом', 'Пульт внутри. Батареек нет.'],
  ['Носок-закладка', 'Заложен на самом интересном месте.'], ['Учёный носок', 'Прочёл всю полку. Ничего не понял.'],
  ['Танцующий носок', 'Стоптан в ритме вальса.'], ['Хрустальный носок', 'В полночь превращается в тапок.'],
  ['Носок-водолаз', 'Видел дно бассейна. Молчит.'], ['Тот самый носок', 'Пара к нему нашлась. Это ты.'],
];
const RARE_AT = [0.15, 0.7];

export const fresh = (ng = 0) => ({
  v: 1, ng, rec: 0, coins: 0, time: 0, rooms: ROOMS.map((r) => r.socks), carry: { k: '', n: 0 },
  wash: { in: 0, n: 0, t: 0, out: 0, idle: 0 }, dry: { b: [], out: 0 }, iron: { in: 0, out: 0, acc: 0 }, hop: 0,
  seg: Array(SEG * LINKS).fill(0), bought: 0, tr: [[], [], [], []], beat: 0,
  lv: Object.fromEntries(Object.keys(UP).map((k) => [k, 0])), found: [], won: false,
});

export class Game {
  constructor(s, ev = () => {}) { this.s = s || fresh(); this.ev = ev; this.s.col ||= {}; }
  // ——— цвета: у каждого места список цветов лежащих там носков (для вида хватает последних 40)
  colors(k) { return this.s.col[k] ||= []; }
  put(k, c) { const l = this.colors(k); l.push(...c); if (l.length > 40) l.splice(0, l.length - 40); }
  pull(k, n, first) { const l = this.colors(k); return first ? l.splice(0, n) : l.splice(Math.max(0, l.length - n), n); }
  shift(a, b, n, first) { const c = this.pull(a, n, first); if (b) this.put(b, c); return c; }
  // ——— справки
  get handCap() { return HANDS[this.s.lv.hands][1]; }
  cap(k) { return 10 * 2 ** this.s.lv[k]; }
  get botCap() { return 20 * 2 ** this.s.lv.botcap; }
  get value() { return GOODS[this.s.lv.rec][1] * (1 + 0.1 * this.s.found.length) * 2 ** this.s.ng; }
  link(i) { for (let j = 0; j < SEG; j++) if (!this.s.seg[i * SEG + j]) return false; return true; }
  get placed() { return this.s.seg.reduce((a, b) => a + b, 0); }
  get parts() { return this.s.bought - this.placed; }
  open(r) { return this.s.rec >= ROOMS[r].need; }
  moving(i) { return this.s.tr[i].reduce((a, p) => a + p.n, 0); }
  get drying() { return this.s.dry.b.reduce((a, b) => a + b.n, 0); }
  free(k) { const s = this.s; return k === 'wash' ? this.cap('wash') - s.wash.in - this.moving(0) : k === 'dry' ? this.cap('dry') - this.drying - this.moving(1) : this.cap('iron') - s.iron.in - this.moving(2); }
  count(extra = 0) {
    const s = this.s; let n = extra + s.rec + s.carry.n + s.wash.in + s.wash.n + s.wash.out + this.drying + s.dry.out + s.iron.in + s.iron.out + s.hop;
    for (const r of s.rooms) n += r; for (let i = 0; i < 4; i++) n += this.moving(i); return n;
  }
  // ——— покупки
  cost(k) { return k === 'seg' ? (this.s.bought < SEG * LINKS ? segCost(this.s.bought) : Infinity) : this.s.lv[k] < UP[k].max ? UP[k].cost(this.s.lv[k]) : Infinity; }
  locked(k) {
    const s = this.s;
    if (k === 'seg' && s.rec < 10) return 'после 10 переработанных';
    if ((k === 'bots' || k === 'botcap') && !this.link(0)) return 'нужен приёмный конвейер';
    if (k === 'botcap' && !s.lv.bots) return 'сначала купи робота';
    return '';
  }
  buy(k) {
    const c = this.cost(k); if (this.locked(k) || !(this.s.coins >= c)) return false;
    this.s.coins -= c; if (k === 'seg') this.s.bought++; else this.s.lv[k]++;
    this.ev('buy', k); return true;
  }
  place(i) { if (this.s.seg[i] || this.parts < 1) return false; this.s.seg[i] = 1; this.ev('place', i); if (this.link(Math.floor(i / SEG))) this.ev('link', Math.floor(i / SEG)); return true; }
  // ——— носки
  take(room, n) {
    const s = this.s, tot = ROOMS[room].socks; n = Math.min(n, s.rooms[room]); s.rooms[room] -= n;
    RARE_AT.forEach((a, j) => { const id = room * 2 + j; if (!s.found.includes(id) && 1 - s.rooms[room] / tot >= a) { s.found.push(id); this.ev('rare', id); } });
    return n;
  }
  room4(k) { const c = this.s.carry; return c.n && c.k !== k ? 0 : this.handCap - c.n; }
  hold(k, n) { const c = this.s.carry; c.k = k; c.n += n; }
  drop(n) { const c = this.s.carry; c.n -= n; if (!c.n) c.k = ''; }
  grab(room, max = Infinity) { const n = Math.min(this.room4('dirty'), max); if (n <= 0) return 0; const g = this.take(room, n); if (g) this.hold('dirty', g); return g; }
  /** Что сделает нажатие у станции: {t: подпись, act?, why?} */
  peek(st) {
    const s = this.s, c = s.carry, is = (k) => c.n > 0 && c.k === k;
    if (st === 'hop') {
      if (!this.link(0)) return { t: 'Поставь 3 секции от приёмника до стиралки' };
      return is('dirty') ? { t: `Высыпать ${c.n}`, act: () => { const n = c.n; s.hop += n; this.drop(n); return ['put', n, this.shift('hand', 'hop', n)]; } } : { t: 'Сюда бросают грязные носки' };
    }
    if (st === 'wash') {
      const f = this.free('wash');
      if (is('dirty') && f > 0) return { t: `Загрузить ${Math.min(c.n, f)}`, act: () => { const n = Math.min(c.n, this.free('wash')); s.wash.in += n; s.wash.idle = 0; this.drop(n); return ['put', n, this.shift('hand', 'washIn', n)]; } };
      if (s.wash.out && this.room4('wet') > 0) return this.#pick(s.wash, 'wet', 'мокрые');
      if (!s.wash.n && s.wash.in && !c.n) return { t: `Запустить (${s.wash.in} из ${this.cap('wash')})`, once: true, act: () => { this.#spin(); return ['start', 0]; } };
      return { t: s.wash.n ? 'Стирает…' : is('dirty') ? 'Барабан полон' : c.n ? 'Руки заняты' : 'Принеси грязные носки' };
    }
    if (st === 'dry') {
      const f = this.free('dry');
      if (is('wet')) return f > 0 ? { t: `Развесить ${Math.min(c.n, f)}`, act: () => { const n = Math.min(c.n, this.free('dry')); s.dry.b.push({ n, t: 0 }); this.drop(n); return ['put', n, this.shift('hand', 'line', n)]; } } : { t: 'Верёвка занята, подожди' };
      if (s.dry.out && this.room4('dry') > 0) return this.#pick(s.dry, 'dry', 'сухие');
      return { t: this.drying ? 'Сохнет…' : c.n ? 'Сюда вешают мокрые носки' : 'Принеси мокрые носки' };
    }
    if (st === 'iron') {
      const f = this.free('iron');
      if (is('dry') && f > 0) return { t: `Положить ${Math.min(c.n, f)}`, act: () => { const n = Math.min(c.n, this.free('iron')); s.iron.in += n; this.drop(n); return ['put', n, this.shift('hand', 'ironIn', n)]; } };
      if (s.iron.in) return { t: 'Гладить (держи)', act: () => { const n = Math.min(s.iron.in, Math.ceil(this.cap('iron') / 10)); s.iron.in -= n; s.iron.out += n; this.shift('ironIn', 'ironed', n); return ['iron', n]; } };
      if (s.iron.out && this.room4('ironed') > 0) return this.#pick(s.iron, 'ironed', 'глаженые');
      return { t: c.n ? 'Сюда кладут сухие носки' : 'Принеси сухие носки' };
    }
    if (st === 'rec') return is('ironed') ? { t: `Переработать ${c.n}`, act: () => { const n = c.n; this.drop(n); this.sell(n); return ['put', n, this.shift('hand', null, n)]; } } : { t: 'Принимает глаженые носки' };
    return { t: '' };
  }
  #pick(box, k, word) { return { t: `Забрать ${word}: ${Math.min(box.out, this.room4(k))}`, act: () => { const n = Math.min(box.out, this.room4(k)); box.out -= n; this.hold(k, n); return ['pick', n, this.shift(k, 'hand', n)]; } }; }
  #spin() { const w = this.s.wash, n = w.in; w.in = 0; w.n = n; w.t = 0; this.shift('washIn', 'drum', n); this.ev('spin', n); }
  sell(n) {
    const s = this.s, was = ROOMS.map((_, i) => this.open(i)), m = n * this.value; s.coins += m; s.rec += n; this.ev('sell', { n, m });
    ROOMS.forEach((_, i) => { if (!was[i] && this.open(i)) this.ev('door', i); });
    if (s.rec >= TOTAL && !s.won) { s.won = true; this.ev('win'); }
  }
  step(dt) {
    const s = this.s, w = s.wash; if (!s.won) s.time += dt;
    w.idle += dt;
    if (w.n) { w.t += dt; if (w.t >= WASH_T) { w.out += w.n; this.shift('drum', 'wet', w.n); w.n = 0; this.ev('washed'); } }
    if (!w.n && w.in && (w.in >= this.cap('wash') || (this.link(0) && w.idle > 1.2))) this.#spin();
    for (const b of s.dry.b) b.t += dt;
    while (s.dry.b.length && s.dry.b[0].t >= DRY_T) { const n = s.dry.b.shift().n; s.dry.out += n; this.shift('line', 'dry', n, true); this.ev('dried'); }
    if (this.link(2) && s.iron.in) { s.iron.acc += dt * this.cap('iron') / IRON_T; const n = Math.min(s.iron.in, Math.floor(s.iron.acc)); s.iron.acc -= n; s.iron.in -= n; s.iron.out += n; if (n) this.shift('ironIn', 'ironed', n); if (!s.iron.in) s.iron.acc = 0; }
    for (let i = 0; i < 4; i++) {
      const q = s.tr[i]; for (const p of q) p.t += dt;
      while (q.length && q[0].t >= BELT_T) {
        const { n, c = [] } = q.shift(); if (i < 3) this.put(['washIn', 'line', 'ironIn'][i], c);
        if (i === 0) { w.in += n; w.idle = 0; } else if (i === 1) { const l = s.dry.b[s.dry.b.length - 1]; if (l && l.t < 0.25) l.n += n; else s.dry.b.push({ n, t: 0 }); } else if (i === 2) s.iron.in += n; else this.sell(n);
      }
    }
    s.beat += dt;
    if (s.beat >= 0.3) {
      s.beat = Math.min(s.beat - 0.3, 0.3);
      const src = [[s, 'hop'], [w, 'out'], [s.dry, 'out'], [s.iron, 'out']], dst = ['wash', 'dry', 'iron', null];
      for (let i = 0; i < 4; i++) if (this.link(i)) {
        const [o, f] = src[i], c = dst[i] ? this.cap(dst[i]) : this.cap('iron');
        const n = Math.min(o[f], Math.ceil(c / 8), dst[i] ? this.free(dst[i]) : Infinity);
        if (n > 0) { o[f] -= n; s.tr[i].push({ n, t: 0, c: this.pull(['hop', 'wet', 'dry', 'ironed'][i], n) }); }
      }
    }
  }
}

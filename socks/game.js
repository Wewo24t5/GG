/* Миллион носков — игрок, интерфейс, звук, роботы. Логика в logic.js, мир в world.js. */
import * as THREE from 'three';
import { Game, ROOMS, TOTAL, UP, HANDS, GOODS, RARE, SEG, BELT_T, WASH_T, DRY_T, fresh } from './logic.js';
import { R, DOORS, CHUTES, ST, LINK, BELT_Y, BELT_Z, DW, PAL, segPos, buildHouse, buildMachines, Pile, sockGeo, sockMat, mesh, rbox, M, mobile } from './world.js';

const $ = (id) => document.getElementById(id), KEY = 'million-socks-v1', V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hot = window.claude?.hot;
const fmt = (n) => { n = Math.floor(n + 1e-6); if (n < 1e6) return String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0'); const [d, s] = n < 1e9 ? [1e6, 'млн'] : [1e9, 'млрд']; return (Math.floor(n / d * 100) / 100).toString().replace('.', ',') + ' ' + s; };
const full = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const word = (n, a, b, c) => { const x = n % 100, y = n % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
const KIND = { dirty: ['грязный', 'грязных'], wet: ['мокрый', 'мокрых'], dry: ['сухой', 'сухих'], ironed: ['глаженый', 'глаженых'] };

function boot(hotData) {
  // ——— сохранение
  let save = hotData?.s ? hotData : null; try { save ||= JSON.parse(localStorage.getItem(KEY)); } catch {}
  const ok = save?.s?.v === 1; let wiped = false;
  const G = new Game(ok ? save.s : fresh(), onEvent), s = G.s;
  const state = () => { const c = JSON.parse(JSON.stringify(s)); c.hop += bots.reduce((a, b) => a + b.n, 0); return { s: c, piles: piles.map((p) => p.save()), snd: sound, pos: tour ? back : [P.x, P.z, yaw] }; };
  const store = () => { if (!wiped) try { localStorage.setItem(KEY, JSON.stringify(state())); } catch {} };

  // ——— сцена
  const cv = $('cv'); let ren;
  try { ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch { $('lead').textContent = 'Игре нужен WebGL, а браузер его не дал. Попробуй другой браузер или включи аппаратное ускорение.'; $('go').hidden = true; return; }
  let pr = Math.min(devicePixelRatio, mobile ? 1.5 : 2); ren.setPixelRatio(pr); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9c9a0'); scene.fog = new THREE.Fog('#e9c9a0', 26, 75);
  const cam = new THREE.PerspectiveCamera(72, 1, 0.08, 90); cam.rotation.order = 'YXZ';
  scene.add(new THREE.HemisphereLight('#fff3dc', '#b98a86', 2.1));
  const sun = new THREE.DirectionalLight('#ffe2b0', 1.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; scene.add(sun, sun.target);
  const rooms = buildHouse(scene), S = buildMachines(rooms[0].g, rooms[0].solid);
  const piles = rooms.map((r, i) => new Pile(r, i, s.rooms[i], ok ? save.piles?.[i] : null));
  rooms.forEach((r, i) => { r.g.visible = G.open(i); if (r.door && G.open(i)) r.door.open = 1; });

  // все подвижные носки (лента, верёвка, корзины, руки, полёт) — один набор экземпляров
  const DYN = 420, dyn = new THREE.InstancedMesh(sockGeo, sockMat, DYN); dyn.castShadow = true; dyn.frustumCulled = false; scene.add(dyn); let dn = 0;
  const m4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), sc = V(), pv = V(), col = new THREE.Color();
  const sock = (x, y, z, rx, ry, rz, c, clean = 1, k = 1, base) => { if (dn >= DYN) return; m4.compose(pv.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), sc.setScalar(k)); if (base) m4.premultiply(base); dyn.setMatrixAt(dn, m4); dyn.setColorAt(dn++, col.set(PAL[Math.abs(c | 0) % PAL.length]).multiplyScalar(clean ? 1.08 : 0.78)); };
  const hue = (k, i) => G.colors(k)[i] ?? i * 3;
  const fly = []; const toss = (a, b, n, clean = 1, h = 0.8, cols = []) => { for (let i = 0; i < Math.min(n, 9); i++) if (fly.length < 60) fly.push({ a: a.clone().add(V((Math.random() - 0.5) * 0.4, 0, (Math.random() - 0.5) * 0.4)), b, t: -i * 0.035, h, c: cols[i] ?? Math.floor(Math.random() * 10), r: Math.random() * 7, clean }); };
  // корзины с готовыми носками у машин
  const outAt = { wash: V(-3.35, 0, -2.6), dry: V(1.1, 0, -2.5), iron: V(5.7, 0, -2.6) };
  for (const k in outAt) { const b = mesh(new THREE.CylinderGeometry(0.42, 0.33, 0.42, 14, 1, true), M(k === 'wash' ? '#3f6fb5' : k === 'dry' ? '#c98b4a' : '#ee8a9b', { side: 2 }), outAt[k].x, 0.22, outAt[k].z, rooms[0].g); mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 20), '#fff6e3', 0, 0.21, 0, b).rotation.x = Math.PI / 2; }
  // инструменты в руках
  const tools = [0, 1].map(() => new THREE.Group()); tools.forEach((t) => { cam.add(t); t.visible = false; }); scene.add(cam);
  mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.26, 16, 1, true), M('#c98b4a', { side: 2 }), 0, -0.5, -0.8, tools[0], false); mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 22), '#e0a765', 0, -0.37, -0.8, tools[0], false).rotation.x = Math.PI / 2;
  tools[0].scale.set(0.8, 1, 0.8); tools[0].position.z = -0.12;
  { const t = tools[1]; const a = mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.7, 16), '#cfd8d6', 0.34, -0.3, -0.85, t, false); a.rotation.x = -Math.PI / 2 + 0.12; const f = mesh(new THREE.CylinderGeometry(0.2, 0.09, 0.22, 18, 1, true), M('#f2b632', { side: 2 }), 0.34, -0.25, -1.25, t, false); f.rotation.x = -Math.PI / 2 + 0.12; mesh(rbox(0.26, 0.28, 0.5, 0.1), '#e4523b', 0.34, -0.4, -0.5, t, false); }

  // ——— роботы-носкоброды
  const bots = []; const botGroup = () => { const g = new THREE.Group(); scene.add(g); mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.24, 20), '#5cc0c7', 0, 0.2, 0, g); mesh(new THREE.TorusGeometry(0.44, 0.05, 8, 24), '#fff6e3', 0, 0.2, 0, g).rotation.x = Math.PI / 2; for (const x of [-0.14, 0.14]) { mesh(new THREE.SphereGeometry(0.1, 12, 8), '#ffffff', x, 0.4, 0.28, g); mesh(new THREE.SphereGeometry(0.05, 8, 6), '#3b2530', x, 0.41, 0.36, g); } mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.26, 16, 1, true), M('#f2b632', { side: 2 }), 0, 0.45, -0.1, g); return g; };
  const chain = (r) => { const l = [r]; while (r) l.push(r = DOORS[r].from); return l; };
  const route = (a, b) => { const A = chain(a), B = chain(b), j = A.find((r) => B.includes(r)), up = A.slice(0, A.indexOf(j)), dn = B.slice(0, B.indexOf(j)).reverse(); return [...up, ...dn].map((r) => V(DOORS[r].x, 0, DOORS[r].z)); };
  const front = (i) => i ? V(CHUTES[i].x + (i === 5 ? 0 : i === 1 || i === 3 ? -1.1 : 1.1), 0, CHUTES[i].z + (i === 5 ? 1.1 : 0)) : V(-8.6, 0, -2.3);
  function botStep(b, dt, k) {
    if (b.wait > 0) { b.wait -= dt; } else if (b.way.length) {
      const t = b.way[0], d = Math.hypot(t.x - b.p.x, t.z - b.p.z), v = 3.6 * dt; if (d <= v) { b.p.x = t.x; b.p.z = t.z; b.way.shift(); } else { b.p.x += (t.x - b.p.x) / d * v; b.p.z += (t.z - b.p.z) / d * v; let a = Math.atan2(t.x - b.p.x, t.z - b.p.z) - b.a; a = Math.atan2(Math.sin(a), Math.cos(a)); b.a += a * Math.min(1, dt * 8); }
    } else if (b.n) { s.hop += b.n; const c = b.r ? CHUTES[b.r] : ST.hop; toss(b.p.clone().setY(0.6), c.clone(), b.n, 0, 0.8, b.c); G.put('hop', b.c); b.n = 0; b.wait = 0.5; } else if (b.goal) {
      const n = G.take(b.r, G.botCap); if (n) { b.c = piles[b.r].dig(b.goal, n); b.n = n; b.way = [front(b.r)]; } b.goal = null; b.wait = 0.6;
    } else { const r = ROOMS.findIndex((_, i) => G.open(i) && s.rooms[i] > 0); if (r < 0) { b.wait = 1; } else { const g = piles[r].spot(); b.way = [...(r === b.r ? [] : route(b.r, r)), V(g.x, 0, g.z)]; b.goal = g; b.r = r; } }
    b.p.y += (piles[b.r].height(b.p.x, b.p.z) - b.p.y) * Math.min(1, dt * 8); b.g.position.copy(b.p); b.g.position.y += Math.abs(Math.sin(now * 9 + k)) * 0.03; b.g.rotation.y = b.a;
    for (let i = 0; i < Math.min(b.n, 5); i++) sock(b.p.x + Math.sin(i * 2.2) * 0.15, b.p.y + 0.55 + i * 0.07, b.p.z + Math.cos(i * 2.2) * 0.15, -1.5, 0.3 * i, i * 2, b.c[i] ?? i * 3 + k, 0);
  }

  // ——— звук
  let sound = save?.snd ?? true, ac, out; const wake = () => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = sound ? 0.5 : 0; out.connect(ac.destination); } ac.resume?.(); } catch {} };
  const tone = (f, d = 0.12, type = 'sine', v = 0.2, to = f, at = 0) => { if (!ac || !sound) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.02); };
  let lastPop = 0; const sfx = { pick: () => tone(340 + Math.random() * 120, 0.09, 'sine', 0.25, 620), put: () => tone(420, 0.12, 'sine', 0.25, 190), no: () => tone(150, 0.12, 'triangle', 0.15, 120), iron: () => { tone(900, 0.16, 'sawtooth', 0.02, 300); tone(260, 0.08, 'triangle', 0.15, 200); }, start: () => { tone(110, 0.8, 'triangle', 0.25, 190); }, sell: () => { if (now - lastPop < 0.12) return; lastPop = now; tone(880, 0.1, 'triangle', 0.12); tone(1318, 0.16, 'triangle', 0.12, 1318, 0.06); }, buy: () => [523, 659, 784].forEach((f, i) => tone(f, 0.15, 'triangle', 0.2, f, i * 0.06)), place: () => { tone(130, 0.2, 'square', 0.12, 70); tone(700, 0.1, 'triangle', 0.15, 900, 0.1); }, fan: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.2, f, i * 0.11)), step: () => tone(95, 0.06, 'sine', 0.13, 60) };
  let note = 0, nextNote = 0; const TUNE = [0, 4, 7, 4, 2, 5, 9, 5, 0, 4, 7, 12, 11, 7, 5, 2]; const music = () => { if (!ac || !sound || now < nextNote) return; nextNote = now + 0.36; const n = TUNE[note % 16] + (Math.floor(note / 32) % 2 ? 5 : 0); if (note % 4 !== 3) tone(261.6 * 2 ** (n / 12), 0.3, 'triangle', 0.035); if (note % 4 === 0) tone(65.4 * 2 ** ((Math.floor(note / 32) % 2 ? 5 : 0) / 12), 0.5, 'sine', 0.09); note++; };

  // ——— события логики
  function toast(t, d, gold, ms = 4200) { const e = document.createElement('div'); e.className = 'toast tag' + (gold ? ' gold' : ''); const b = document.createElement('b'); b.textContent = t; e.append(b, d || ''); $('toasts').append(e); while ($('toasts').children.length > 2) $('toasts').firstChild.remove(); setTimeout(() => e.remove(), ms); }
  const sold = []; let inc = 0;
  function onEvent(t, d) {
    if (t === 'sell') { sold.push([now, d.m]); if (curRoom === 0) { sfx.sell(); if (now - inc > 0.25) { inc = now; const p = project(ST.rec.clone().setY(2.4)); if (p) { const e = document.createElement('div'); e.className = 'plus'; e.textContent = '+' + fmt(d.m); e.style.left = p[0] - 20 + 'px'; e.style.top = p[1] + 'px'; $('hud').append(e); setTimeout(() => e.remove(), 1000); } } } }
    if (t === 'spin' && curRoom === 0) sfx.start(); if (t === 'washed' && curRoom === 0) tone(1046, 0.25, 'triangle', 0.1);
    if (t === 'door') { rooms[d].g.visible = true; sfx.fan(); toast(`Открыта дверь: ${ROOMS[d].name}`, `Там ещё ${full(ROOMS[d].socks)} носков.`); }
    if (t === 'rare') { sfx.fan(); toast(RARE[d][0], RARE[d][1] + ' Доход +10%.', true, 5500); }
    if (t === 'link') { sfx.fan(); toast(['Приёмный конвейер готов', 'Стирка сама отдаёт носки сушке', 'Сушка сама отдаёт носки глажке', 'Глажка сама сдаёт носки'][d], ['Сыпь носки в приёмник. В каждой комнате теперь работает бельевая шахта.', '', 'И утюг теперь гладит сам!', ''][d]); }
    if (t === 'place') sfx.place(); if (t === 'win') setTimeout(ending, 1500);
  }

  // ——— экскурсия: все двери открыты, но прогресс не меняется
  let tour = false, back = null; const seen = (i) => tour || G.open(i);
  const VIEW = [[2.6, 0.7, 1.5], [0, 8, Math.PI], [-9, 12, Math.PI / 2], [9, 12, -Math.PI / 2], [0, 26, Math.PI], [19, 38, -Math.PI / 2]];
  const visit = (i) => { i = (i + 6) % 6; [P.x, P.z, yaw] = VIEW[i]; pitch = -0.1; curRoom = i; };
  const doors = (snap) => rooms.forEach((r, i) => { r.g.visible = seen(i); if (r.door && snap) r.door.open = seen(i) ? 1 : 0; });
  function setTour(on) { if (on === tour) return; if (on) back = [P.x, P.z, yaw]; tour = on; doors(true); $('tour').hidden = !on; $('carry').hidden = on; if (on) visit(1); else { [P.x, P.z, yaw] = back; curRoom = roomAt(P.x, P.z); } }

  // ——— игрок
  const P = V(...(ok && save.pos ? [save.pos[0], 0, save.pos[1]] : [2.6, 0, 0.7])); let yaw = ok && save.pos ? save.pos[2] : 1.5, pitch = -0.16, eye = 1.65, bob = 0, curRoom = 0, now = 0;
  const inside = (b, x, z, m) => x > b[0] + m && x < b[1] - m && z > b[2] + m && z < b[3] - m;
  const roomAt = (x, z) => { const i = R.findIndex((r) => inside(r.b, x, z, 0)); return i < 0 ? curRoom : i; };
  function can(x, z) {
    let good = false; R.forEach((r, i) => { if (seen(i) && inside(r.b, x, z, 0.4)) good = !rooms[i].solid.some((o) => x > o[0] - 0.32 && x < o[1] + 0.32 && z > o[2] - 0.32 && z < o[3] + 0.32); });
    if (!good) DOORS.forEach((d, i) => { if (d && seen(i)) { const a = d.ax === 'z' ? x - d.x : z - d.z, b = d.ax === 'z' ? z - d.z : x - d.x; if (Math.abs(a) < DW / 2 - 0.3 && Math.abs(b) < 0.8) good = true; } }); return good;
  }
  if (!can(P.x, P.z)) P.set(0, 0, 0);

  // ——— управление
  let playing = false, touch = mobile; const key = {}, mv = { x: 0, y: 0 }; let holding = false, noLock = false, drag = null;
  document.body.classList.toggle('touch', touch); $('keys').textContent = touch ? 'Левый палец ходит, правый смотрит. Красная кнопка делает всё остальное.' : 'WASD ходить, мышь смотреть, клик или E действовать (можно держать), Tab каталог, Esc меню.';
  const lock = () => { if (touch || noLock) return; try { const r = cv.requestPointerLock(); r?.catch?.(() => { noLock = true; }); } catch { noLock = true; } };
  document.addEventListener('pointerlockerror', () => { noLock = true; });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) { holding = false; } });
  const look = (dx, dy, k) => { yaw -= dx * k; pitch = THREE.MathUtils.clamp(pitch - dy * k, -1.45, 1.35); };
  document.addEventListener('mousemove', (e) => { if (playing && document.pointerLockElement === cv) look(e.movementX, e.movementY, 0.0023); });
  const fing = {};
  cv.addEventListener('pointerdown', (e) => {
    wake(); if (!playing) return; if (e.pointerType === 'touch' && !touch) { touch = true; document.body.classList.add('touch'); }
    if (e.pointerType !== 'touch') { if (document.pointerLockElement === cv) { holding = true; act(); } else { if (!noLock) lock(); drag = [e.clientX, e.clientY, 0]; cv.setPointerCapture(e.pointerId); } return; }
    e.preventDefault(); const left = e.clientX < innerWidth * 0.42 && !Object.values(fing).some((f) => f.left); fing[e.pointerId] = { left, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, d: 0 };
    if (left) { $('stick').style.left = e.clientX + 'px'; $('stick').style.top = e.clientY + 'px'; $('stick').style.bottom = 'auto'; }
  });
  cv.addEventListener('pointermove', (e) => {
    if (drag && e.pointerType !== 'touch' && document.pointerLockElement !== cv) { const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; look(dx, dy, 0.005); drag = [e.clientX, e.clientY, drag[2] + Math.abs(dx) + Math.abs(dy)]; }
    const f = fing[e.pointerId]; if (!f) return; if (f.left) { let x = (e.clientX - f.x0) / 52, y = (e.clientY - f.y0) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } mv.x = x; mv.y = y; $('stick').firstChild.style.transform = `translate(${x * 44}px,${y * 44}px)`; } else { const dx = e.clientX - f.x, dy = e.clientY - f.y; f.d += Math.abs(dx) + Math.abs(dy); look(dx, dy, 0.0062); } f.x = e.clientX; f.y = e.clientY;
  });
  const up = (e) => { if (e.pointerType !== 'touch') { holding = false; if (drag && noLock && drag[2] < 6 && playing) act(); drag = null; } const f = fing[e.pointerId]; if (f) { if (f.left) { mv.x = mv.y = 0; $('stick').firstChild.style.transform = ''; $('stick').removeAttribute('style'); } else if (f.d < 8 && playing) act(); delete fing[e.pointerId]; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  $('act').addEventListener('pointerdown', (e) => { e.preventDefault(); wake(); holding = true; $('act').setPointerCapture(e.pointerId); act(); }); for (const t of ['pointerup', 'pointercancel']) $('act').addEventListener(t, () => { holding = false; }); $('act').addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.code === 'Tab' && ($('start').hidden)) { e.preventDefault(); if (!e.repeat) $('shop').hidden ? openShop() : closeShop(); return; }
    if (e.code === 'Escape' && !$('shop').hidden) return closeShop(); if (e.code === 'Escape' && playing) return menu(); if (!playing) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (e.code === 'KeyE' || e.code === 'Space') { if (!e.repeat) { holding = true; act(); } } if (tour) { if (e.code === 'KeyQ') visit(curRoom - 1); if (e.code === 'KeyR') visit(curRoom + 1); if (e.code === 'KeyF') setTour(false); } key[e.code] = true;
  });
  addEventListener('keyup', (e) => { key[e.code] = false; if (e.code === 'KeyE' || e.code === 'Space') holding = false; });
  addEventListener('blur', () => { for (const k in key) key[k] = false; holding = false; });

  // ——— цель под прицелом
  let aim = null, actT = 0; const dir = V(), tmp = V();
  const spots = () => { const l = []; if (curRoom === 0) { for (const k in ST) l.push({ k, st: k, p: ST[k], r: 0.95 }); if (G.parts > 0) S.segs.forEach((_, i) => { if (!s.seg[i]) l.push({ k: 'seg' + i, seg: i, p: tmp.clone().set(segPos(i).x, 0.6, BELT_Z), r: 0.42 }); }); } else if (CHUTES[curRoom]) l.push({ k: 'chute', st: 'hop', p: CHUTES[curRoom], r: 0.9 }); return l; };
  function findAim() {
    cam.getWorldDirection(dir); const o = cam.position; let best = null, bs = 1;
    for (const q of spots()) { const d = q.p.distanceTo(o); if (d > 3.7) continue; const a = Math.acos(THREE.MathUtils.clamp(tmp.copy(q.p).sub(o).dot(dir) / d, -1, 1)) / Math.atan2(q.r, d); if (a < bs) { bs = a; best = q; } }
    if (best) { if (best.seg !== undefined) return { ...best, t: 'Поставить секцию', act: () => { G.place(best.seg); return null; } }; return { ...best, ...G.peek(best.st) }; }
    const h = piles[curRoom].hit(o, dir, 3.4); if (!h) return null; if (!G.open(curRoom)) return { k: 'pile', t: 'Пока только посмотреть' }; const room = G.room4('dirty'), n = Math.min(room, s.rooms[curRoom]);
    if (n > 0) return { k: 'pile', h, t: `Взять ${n === 1 ? 'носок' : fmt(n) + ' ' + word(n, 'носок', 'носка', 'носков')}`, act: () => { const g = G.grab(curRoom); if (!g) return null; const c = piles[curRoom].dig(h, g); G.put('hand', c); toss(V(h.x, h.y, h.z), 'hand', g, 0, 0.35, c); sfx.pick(); return null; } };
    return { k: 'pile', t: s.carry.k === 'dirty' ? `Больше не унести (${fmt(s.carry.n)})` : 'Сначала отнеси то, что в руках' };
  }
  let kick = 0;
  function act(held) {
    actT = 0.24; aim = findAim(); if (held && aim?.once) return; if (!aim?.act) { if (aim) sfx.no(); return; }
    const from = cam.localToWorld(V(0, -0.4, -0.8)), kind = s.carry.k, r = aim.act(); kick = 1; if (!r) return;
    const [w, n, c] = r, p = aim.p.clone().setY(aim.st === 'hop' ? 1.4 : aim.st === 'rec' ? 2.1 : aim.st === 'dry' ? 2 : 1);
    if (w === 'put') { toss(from, p, n, kind !== 'dirty', 0.8, c); sfx.put(); } else if (w === 'pick') { toss(outAt[aim.st].clone().setY(0.4), 'hand', n, 1, 0.4, c); sfx.pick(); } else if (w === 'iron') { ironT = 0.24; sfx.iron(); }
  }
  let ironT = 0;

  // ——— цель (подсказка)
  function goal() {
    if (tour) return [`Экскурсия: ${ROOMS[curRoom].name}, ${full(s.rooms[curRoom])} ${word(s.rooms[curRoom], 'носок', 'носка', 'носков')}`, null, curRoom];
    const c = s.carry, near = (r) => piles[r].peak(), L = (i) => G.link(i);
    if (s.won) return ['Дом чист. Ты свободен.', null, 0];
    if (G.parts > 0) { const i = s.seg.indexOf(0), z = segPos(i); return ['Поставь секцию конвейера на жёлтое место', V(z.x, 1.3, BELT_Z), 0]; }
    if (c.k === 'dirty') return L(0) ? ['Высыпь носки в ' + (curRoom ? 'бельевую шахту' : 'приёмник'), curRoom ? CHUTES[curRoom] : ST.hop, curRoom] : c.n < Math.min(G.handCap, G.free('wash')) && s.rooms[curRoom] && curRoom ? ['Набери ещё носков или неси в стиралку', null, curRoom] : ['Загрузи носки в стиралку', ST.wash, 0];
    if (c.k === 'wet') return ['Развесь мокрые носки', ST.dry, 0]; if (c.k === 'dry') return ['Положи сухие носки под утюг', ST.iron, 0]; if (c.k === 'ironed') return ['Сдай носки на переработку', ST.rec, 0];
    if (s.iron.out && !L(3)) return ['Забери глаженые носки', ST.iron, 0]; if (s.iron.in && !L(2)) return ['Погладь носки: держи кнопку', ST.iron, 0]; if (s.dry.out && !L(2)) return ['Сними сухие носки', ST.dry, 0]; if (s.wash.out && !L(1)) return ['Забери мокрые носки из стиралки', ST.wash, 0];
    if (s.rec < 10 && s.wash.in < G.cap('wash') && !s.wash.n) return [`Собери носки и загрузи стиралку: ${s.wash.in} из ${G.cap('wash')}`, near(0), 0];
    const r = ROOMS.findIndex((_, i) => G.open(i) && s.rooms[i] > 0), n = ROOMS.findIndex((_, i) => !G.open(i));
    if (r < 0) return s.wash.in && !s.wash.n && !L(0) ? ['Запусти стиралку с тем, что есть', ST.wash, 0] : ['Дождись, пока всё достирается', null, 0];
    const tail = n > 0 ? ` До двери «${ROOMS[n].name}»: ${fmt(ROOMS[n].need - s.rec)}` : ''; const need = curRoom !== r && s.rooms[curRoom] === 0; return ['Собирай носки.' + tail, need ? near(r) : s.rooms[r] < 20 ? near(r) : null, need || s.rooms[r] < 20 ? r : curRoom];
  }

  // ——— подписи в мире
  const labels = {}; const label = (id) => labels[id] ||= (() => { const e = document.createElement('div'); e.className = 'lab tag'; const b = document.createElement('b'), t = document.createElement('span'); e.append(b, t); $('labels').append(e); return { e, b, t, a: '', c: '' }; })();
  const project = (p) => { const q = p.clone().project(cam); return q.z > 1 || Math.abs(q.x) > 1.15 || Math.abs(q.y) > 1.15 ? null : [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; };
  function show(id, p, a, c, max = 11) { const l = label(id), d = p.distanceTo(cam.position), q = d < max && project(p); l.used = !!q; if (!q) return; if (l.a !== a) l.b.textContent = l.a = a; if (l.c !== c) l.t.textContent = l.c = c; l.e.classList.toggle('aim', !!aim && aim.k === id); l.e.style.transform = `translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px) translate(-50%,-100%) scale(${THREE.MathUtils.clamp(5.5 / d, 0.62, 1).toFixed(3)})`; }
  function drawLabels() {
    for (const k in labels) labels[k].used = false; const w = s.wash, f = fmt;
    if (curRoom === 0) {
      show('hop', V(ST.hop.x, 1.95, ST.hop.z), 'Приёмник', G.link(0) ? f(s.hop) : 'нет конвейера');
      show('wash', V(ST.wash.x, 2.35, ST.wash.z), 'Стирка', w.n ? `стирает ${f(w.n)}: ${Math.ceil(WASH_T - w.t)} с` : `${f(w.in)} из ${f(G.cap('wash'))}`);
      show('dry', V(ST.dry.x, 2.75, ST.dry.z), 'Сушка', G.drying ? `сохнет ${f(G.drying)} из ${f(G.cap('dry'))}` : `мест: ${f(G.cap('dry'))}`);
      show('iron', V(ST.iron.x, G.link(2) ? 2.6 : 1.75, ST.iron.z), 'Глажка', `${f(s.iron.in)} из ${f(G.cap('iron'))}`);
      show('rec', V(ST.rec.x, 2.55, ST.rec.z), 'Переработка', `${GOODS[s.lv.rec][0]}, +${f(G.value)} за носок`);
      for (const [k, n] of [['wash', w.out], ['dry', s.dry.out], ['iron', s.iron.out]]) if (n) show('o' + k, V(outAt[k].x, 0.95, outAt[k].z), f(n), 'готово', 8);
    } else if (CHUTES[curRoom]) show('chute', CHUTES[curRoom].clone().setY(2.15), 'Бельевая шахта', G.link(0) ? 'в прачечную' : 'нужен приёмный конвейер', 14);
    DOORS.forEach((d, i) => { if (d && !seen(i) && d.from === curRoom) show('d' + i, V(d.x + (d.ax === 'x' ? Math.sign(R[d.from].b[0] + R[d.from].b[1] - 2 * d.x) * 0.3 : 0), 1.95, d.z - (d.ax === 'z' ? 0.3 : 0)), ROOMS[i].name, `ещё ${full(ROOMS[i].need - s.rec)}`, 22); });
    for (const k in labels) { const l = labels[k]; if (l.vis !== l.used) { l.vis = l.used; l.e.style.display = l.used ? '' : 'none'; } }
  }

  // ——— каталог
  const ITEMS = [
    ['seg', () => 'Секция конвейера', () => { const i = s.bought; return i >= 12 ? 'Весь конвейер собран' : `${['Приёмник и стиралка', 'Стиралка и сушка', 'Сушка и глажка', 'Глажка и переработка'][Math.floor(i / 3)]}: купи и поставь сам. ${i} из 12`; }],
    ['hands', (l) => HANDS[Math.min(l + 1, 7)][0], (l) => l < 7 ? `Носков за раз: ${HANDS[l][1]} → ${HANDS[l + 1][1]}` : `Носков за раз: ${HANDS[l][1]}`],
    ['wash', () => 'Барабан побольше', () => cap2('wash', 'Стирка')], ['dry', () => 'Верёвка подлиннее', () => cap2('dry', 'Сушка')], ['iron', () => 'Утюг пошире', () => cap2('iron', 'Глажка')],
    ['rec', (l) => 'Делать ' + GOODS[Math.min(l + 1, 6)][0], (l) => l < 6 ? `Монет за носок: ${GOODS[l][1]} → ${GOODS[l + 1][1]}` : 'Лучший товар в городе'],
    ['boots', () => 'Быстрые тапки', () => 'Скорость ходьбы +18%'], ['bots', () => 'Робот-носкоброд', (l) => `Сам носит носки из комнат. ${l} из 8`], ['botcap', () => 'Кузов роботов', (l) => `Носков за рейс: ${fmt(G.botCap)}` + (l < 7 ? ` → ${fmt(G.botCap * 2)}` : '')]];
  const cap2 = (k, n) => `${n} за раз: ${fmt(G.cap(k))}` + (s.lv[k] < UP[k].max ? ` → ${fmt(G.cap(k) * 2)}` : '');
  const rows = ITEMS.map(([k]) => { const d = document.createElement('div'); d.className = 'it'; const b = document.createElement('b'), t = document.createElement('span'), u = document.createElement('button'); d.append(b, t, u); $('list').append(d); u.onclick = () => { if (G.buy(k)) { sfx.buy(); syncRobots(); drawShop(); store(); } }; return { d, b, t, u }; });
  function drawShop() {
    $('sc').textContent = fmt(s.coins) + ' ' + word(Math.floor(s.coins), 'монета', 'монеты', 'монет');
    ITEMS.forEach(([k, n, t], i) => { const l = s.lv[k] || 0, r = rows[i], c = G.cost(k), lk = G.locked(k); r.b.textContent = n(l); r.t.textContent = lk ? 'Закрыто: ' + lk : t(l); const label = c === Infinity ? 'Максимум' : fmt(c); if (r.u.textContent !== label) r.u.textContent = label; r.u.setAttribute('aria-label', `${n(l)}, цена ${label}`); r.u.disabled = !!lk || !(s.coins >= c); r.d.classList.toggle('hot', !r.u.disabled); });
  }
  function drawRare() { $('rare').replaceChildren(...RARE.map(([n, t], i) => { const d = document.createElement('div'), b = document.createElement('b'), f = s.found.includes(i); b.textContent = f ? n : '?'; d.append(b, f ? t : `Лежит здесь: ${ROOMS[Math.floor(i / 2)].name}`); return d; })); }
  function openShop() { playing = false; holding = false; mv.x = mv.y = 0; document.exitPointerLock?.(); drawShop(); drawRare(); $('shop').hidden = false; }
  function closeShop() { $('shop').hidden = true; playing = true; cv.focus(); lock(); }
  $('shopb').onclick = openShop; $('shop').querySelector('.x').onclick = closeShop; $('shop').onclick = (e) => { if (e.target === $('shop')) closeShop(); }; $('menub').onclick = () => menu();
  function syncRobots() { while (bots.length < s.lv.bots) { const k = bots.length; bots.push({ g: botGroup(), p: V(-7 + k * 0.6, 0, -1.8), a: 0, way: [], n: 0, r: 0, goal: null, c: [], wait: k * 0.7 }); } } syncRobots();

  // ——— меню
  let sure = false; const sndText = () => { $('snd').textContent = sound ? 'Звук включён' : 'Звук выключен'; };
  function menu() { playing = false; holding = false; document.exitPointerLock?.(); sure = false; $('look').hidden = tour; $('new').textContent = 'Начать заново'; $('new').hidden = s.time < 5; $('go').textContent = 'Продолжить'; $('lead').textContent = `Переработано ${full(s.rec)} из миллиона. Ты здесь уже ${Math.max(1, Math.round(s.time / 60))} мин.`; $('start').hidden = false; $('hud').hidden = true; store(); }
  if (ok && s.time > 5) menu(); sndText(); let finale = false;
  $('go').onclick = () => { wake(); if (finale) return again(s.ng + 1); $('start').hidden = true; $('hud').hidden = false; playing = true; cv.focus(); lock(); };
  $('look').onclick = () => { if (!tour) setTour(true); $('go').onclick(); };
  $('tp').onclick = () => visit(curRoom - 1); $('tn').onclick = () => visit(curRoom + 1); $('tx').onclick = () => setTour(false);
  $('snd').onclick = () => { sound = !sound; wake(); if (out) out.gain.value = sound ? 0.5 : 0; sndText(); };
  const again = (ng) => { const f = JSON.stringify({ s: fresh(ng), snd: sound }); try { localStorage.setItem(KEY, f); } catch {} wiped = true; location.reload(); };
  $('new').onclick = () => { if (!sure) { sure = true; $('new').textContent = 'Точно? Всё пропадёт'; return; } again(0); };
  function ending() { setTour(false); menu(); $('look').hidden = true; finale = true; sfx.fan(); document.querySelector('#start h1').textContent = 'Ни одного носка'; $('lead').textContent = `Миллион переработан за ${Math.round(s.time / 60)} мин. Входная дверь открылась, а на коврике письмо: «Спасибо! Завтра привезём ещё миллион». В новой смене носки стоят вдвое дороже.`; $('go').textContent = 'Новая смена'; $('new').hidden = true; }

  // ——— кадр
  const size = () => { const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 84 : 70; cam.updateProjectionMatrix(); }; addEventListener('resize', size); size();
  function drawMachines(dt) {
    const w = s.wash; S.drum.rotation.z -= dt * (w.n ? 9 : 0); const inn = Math.min(10, w.n || w.in); for (let i = 0; i < inn; i++) { const a = i * 0.63 + S.drum.rotation.z, d = 0.2 + (i % 3) * 0.1; sock(ST.wash.x + Math.cos(a) * d, 0.9 + Math.sin(a) * d - (w.n ? 0 : 0.1), ST.wash.z + 0.76, 0, 0, a * 2, hue(w.n ? 'drum' : 'washIn', i), w.n ? 1 : 0, 0.5); }
    S.wash.rotation.z = w.n ? Math.sin(now * 40) * 0.006 : 0; S.knob.rotation.y += dt * (w.n ? 2 : 0);
    let k = 0; for (const b of s.dry.b) for (let i = 0; i < b.n && k < 20; i++, k++) sock(ST.dry.x - 1.2 + (k % 10) * 0.266, 2.06, ST.dry.z + (k < 10 ? 0.4 : -0.4), Math.sin(now * 2.4 + k) * 0.13, 1.1, 0, hue('line', k), 1);
    S.fan.visible = G.link(1); S.blades.rotation.z += dt * 14; S.arm.visible = G.link(2);
    ironT = Math.max(0, ironT - dt); const auto = G.link(2) && s.iron.in; S.tool.position.x = auto ? Math.sin(now * 5) * 0.55 : ironT ? Math.sin(now * 20) * 0.5 : 0.62; S.arm.children[2].position.x = S.tool.position.x; S.rod.position.x = S.tool.position.x;
    for (let i = 0; i < Math.min(5, s.iron.in); i++) sock(ST.iron.x - 0.6 + i * 0.22, 0.97 + i * 0.012, ST.iron.z, -Math.PI / 2, 0, i, hue('ironIn', i));
    for (const [k, n] of [['wash', w.out], ['dry', s.dry.out], ['iron', s.iron.out]]) for (let i = 0; i < Math.min(n, 12); i++) sock(outAt[k].x + Math.sin(i * 2.4) * 0.17, 0.12 + i * 0.045, outAt[k].z + Math.cos(i * 2.4) * 0.17, -1.4, 0.3, i * 2.1, hue({ wash: 'wet', dry: 'dry', iron: 'ironed' }[k], i));
    for (let i = 0; i < Math.min(14, s.hop); i++) sock(ST.hop.x + Math.sin(i * 2.4) * 0.3, 0.95 + i * 0.04, ST.hop.z + Math.cos(i * 2.4) * 0.3, -1.4, 0.3, i * 2, hue('hop', i), 0);
    S.segs.forEach((q, i) => { q.real.visible = !!s.seg[i]; q.gh.visible = !s.seg[i] && G.parts > 0; }); S.ghost.opacity = 0.35 + Math.sin(now * 5) * 0.15; S.btex.offset.x -= dt * 0.9;
    s.tr.forEach((q, i) => q.forEach((p, j) => { const t = p.t / BELT_T, [a, b] = LINK[i], c = Math.round((now - p.t) / 0.3); for (let k = 0; k < Math.min(3, p.n); k++) sock(a + (b - a) * t + k * 0.04, BELT_Y + 0.02 + k * 0.07, BELT_Z + (k - 1) * 0.1 * (p.n > 1), -Math.PI / 2, 0, c * 1.3 + k * 2, p.c?.[k] ?? c * 3 + k, i > 0); }));
    const run = now - (sold.at(-1)?.[0] ?? -9) < 1; if (run) { S.yarn.rotation.z += dt * 6; S.yarn.rotation.x += dt * 3; for (const g of S.gears) g.rotation.z += dt * 4 * g.userData.s; }
  }
  function drawHands(dt) {
    kick = Math.max(0, kick - dt * 5); const n = s.carry.n, l = s.lv.hands, base = cam.matrixWorld; tools[0].visible = l >= 2 && l < 5 && (l > 2 || false); tools[1].visible = l >= 5; tools[1].position.y = Math.sin(bob) * 0.012 - kick * 0.03; tools[0].position.y = tools[1].position.y - 0.13; tools[1].position.z = kick * 0.08;
    const clean = s.carry.k !== 'dirty', m = Math.min(n, l >= 5 ? 0 : l > 2 ? 14 : 8), y0 = -0.42 + Math.sin(bob) * 0.012 - kick * 0.04;
    if (l > 2) for (let i = 0; i < m; i++) sock(Math.sin(i * 2.4) * 0.15, y0 - 0.2 + i * 0.016, -0.8 + Math.cos(i * 2.4) * 0.14, -1.3, 0.2, i * 2.1, hue('hand', i), clean, 0.6, base); else for (let i = 0; i < m; i++) sock(m === 1 ? 0.26 : -0.16 + (i % 3) * 0.17, y0 + 0.05 + Math.floor(i / 3) * 0.08, -0.85 + (i % 2) * 0.05, -0.35, m === 1 ? -0.4 : 0.2, m === 1 ? 0.15 : i, hue('hand', i), clean, 0.75, base);
  }
  let last = performance.now(), hud = 0, saveT = 0, slow = 0, frames = 0;
  function frame(dt) {
    now += dt; dn = 0; for (let l = dt; l > 0; l -= 0.05) G.step(Math.min(l, 0.05));
    if (playing) {
      let x = mv.x + (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0), z = mv.y + (key.KeyS || key.ArrowDown ? 1 : 0) - (key.KeyW || key.ArrowUp ? 1 : 0); const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
      const v = 4.6 * (1 + 0.18 * s.lv.boots) * dt, dx = (x * Math.cos(yaw) + z * Math.sin(yaw)) * v, dz = (z * Math.cos(yaw) - x * Math.sin(yaw)) * v; if (can(P.x + dx, P.z)) P.x += dx; if (can(P.x, P.z + dz)) P.z += dz;
      if (l > 0.1) { const b = bob; bob += dt * 10.5; if (Math.floor(b / 6.283) !== Math.floor(bob / 6.283)) sfx.step(); } curRoom = roomAt(P.x, P.z);
      if (holding) { actT -= dt; if (actT <= 0) act(true); } music();
    }
    eye += (1.65 + piles[curRoom].height(P.x, P.z) * 0.85 - eye) * Math.min(1, dt * 9); cam.position.set(P.x, eye + Math.sin(bob) * 0.025, P.z); cam.rotation.set(pitch, yaw, 0); cam.updateMatrixWorld();
    sun.target.position.set(Math.round(P.x), 0, Math.round(P.z)); sun.position.copy(sun.target.position).add(tmp.set(6, 17, 7));
    rooms.forEach((r, i) => { if (r.door) { const t = seen(i) ? 1 : 0; r.door.open += (t - r.door.open) * Math.min(1, dt * 2.5); r.door.leaves[0].rotation.y = -r.door.open * 1.75; r.door.leaves[1].rotation.y = r.door.open * 1.75; } if (r.g.visible) piles[i].update(dt); });
    drawMachines(dt); bots.forEach((b, k) => botStep(b, dt, k)); drawHands(dt);
    for (let i = fly.length; i--;) { const f = fly[i]; f.t += dt * 3; if (f.t >= 1) { fly.splice(i, 1); continue; } if (f.t < 0) continue; const b = f.b === 'hand' ? cam.localToWorld(tmp.set(0.1, -0.45, -0.7)) : f.b, t = f.t; sock(f.a.x + (b.x - f.a.x) * t, f.a.y + (b.y - f.a.y) * t + Math.sin(t * Math.PI) * f.h, f.a.z + (b.z - f.a.z) * t, t * 5, t * 4, f.r, f.c, f.clean, 0.9 - 0.3 * t); }
    dyn.count = dn; dyn.instanceMatrix.needsUpdate = true; if (dyn.instanceColor) dyn.instanceColor.needsUpdate = true;
    ren.render(scene, cam);
    if (!$('hud').hidden) {
      aim = playing ? findAim() : aim; drawLabels(); const g = goal(), A = $('arrow'); let p = null; if (g[1] && playing) { const c = g[2] === curRoom ? V(g[1].x, (g[1].y || 0) + 1.5, g[1].z) : (() => { const d = route(curRoom, g[2])[0]; return V(d.x, 1.5, d.z); })(); if (aim?.act && g[2] === curRoom) p = null; else { const q = c.clone().applyMatrix4(cam.matrixWorldInverse), pr = project(c); if (pr) p = [pr[0], pr[1] - 46 + Math.sin(now * 6) * 6, 0]; else { const a = Math.atan2(-q.y, q.x) , side = q.x > 0 ? 1 : -1; p = [side > 0 ? innerWidth - 40 : 40, innerHeight * 0.5 + Math.sin(a) * 40, side > 0 ? -90 : 90]; } p[1] = Math.max(100, p[1]); } } A.style.display = p ? '' : 'none'; if (p) A.style.transform = `translate(${p[0]}px,${p[1]}px) rotate(${p[2]}deg)`;
      hud -= dt; if (hud <= 0) {
        hud = 0.1; const left = TOTAL - s.rec; $('n').textContent = full(left); $('nw').textContent = word(left, 'носок остался', 'носка осталось', 'носков осталось'); $('bar').firstChild.style.width = s.rec / TOTAL * 100 + '%'; $('c').textContent = fmt(s.coins); while (sold.length && now - sold[0][0] > 6) sold.shift(); const rate = sold.reduce((a, b) => a + b[1], 0) / 6; $('cs').textContent = rate > 0.5 && G.link(3) ? `монет, +${fmt(rate)} в сек` : 'монет';
        if ($('goal').textContent !== g[0]) $('goal').textContent = g[0]; $('dot').classList.toggle('on', !!aim?.act);
        const pt = $('prompt'); pt.style.opacity = aim ? 1 : 0; if (aim) { pt.classList.toggle('no', !aim.act); const h = aim.act ? '<kbd>E</kbd>' : ''; pt.innerHTML = h; pt.append(aim.t); } $('act').textContent = aim?.act ? ({ pile: 'Взять', wash: 'Стирка', dry: 'Сушка', iron: 'Утюг', rec: 'Сдать' }[aim.k] || (aim.seg !== undefined ? 'Ставь' : 'Сыпь')) : 'Взять';
        const c = s.carry; $('carry').textContent = c.n ? `В руках: ${fmt(c.n)} ${word(c.n, ...[KIND[c.k][0], KIND[c.k][1], KIND[c.k][1]])}, влезет ${fmt(G.handCap)}` : `Руки пусты, влезет ${fmt(G.handCap)}`; $('shopb').classList.toggle('can', ITEMS.some(([k]) => !G.locked(k) && G.cost(k) <= s.coins)); if (!$('shop').hidden) drawShop();
      }
    }
    if (!wiped && (saveT += dt) > 5) { saveT = 0; store(); }
  }
  let test = false; ren.setAnimationLoop(() => { const t = performance.now(), raw = (t - last) / 1000; last = t; if (test) return; if (raw < 0.5) { slow += raw; if (++frames === 90) { const f = 90 / slow; if (f < 40 && pr > 0.8) { pr = Math.max(0.75, pr * 0.8); ren.setPixelRatio(pr); size(); } frames = slow = 0; } } frame(Math.min(raw, 0.25)); });   // смена качества — до отрисовки, иначе мигнёт пустой кадр
  addEventListener('pagehide', store); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); }); hot?.snapshot?.(() => wiped ? {} : state());
  window.__socks = { G, s, P, piles, bots, act, frame, rooms, findAim, ren, cam, test: (v) => { test = v; }, look: (y, p) => { yaw = y; pitch = p; }, openShop, sum: () => G.count(bots.reduce((a, b) => a + b.n, 0)) };
}
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});

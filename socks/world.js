/* Миллион носков — особняк: комнаты, текстуры, машины, горы носков. */
import * as THREE from 'three';
import { ROOMS } from './logic.js';

export const PAL = ['#e4523b', '#f2b632', '#2f8f83', '#f7ead0', '#ee8a9b', '#3f6fb5', '#7fb069', '#f07f3c', '#8d4a5f', '#5cc0c7'];
export const mobile = matchMedia('(pointer: coarse)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ——— геометрия дома: [x0, x1, z0, z1, высота]
export const R = [
  { b: [-10, 10, -5, 6], h: 3.6, wall: '#8fc9bd', trim: '#f7ead0', pat: 'dots', floor: 'tiles', fc: ['#f7ead0', '#d9694f'] },
  { b: [-7, 7, 6, 24], h: 6.5, wall: '#c8443a', trim: '#f2c879', pat: 'damask', floor: 'checker', fc: ['#f3e6cf', '#4b3a3a'] },
  { b: [-27, -7, 6, 24], h: 4.8, wall: '#e8a93c', trim: '#7a3b2a', pat: 'stripes', floor: 'wood', fc: ['#b06a3b', '#99562d'] },
  { b: [7, 27, 6, 24], h: 7, wall: '#2f6b5e', trim: '#c98b4a', pat: 'damask', floor: 'wood', fc: ['#8a4f30', '#743f25'] },
  { b: [-17, 17, 24, 52], h: 9, wall: '#f0b8a8', trim: '#fff1d6', pat: 'stripes', floor: 'parquet', fc: ['#e0a765', '#cf9150'] },
  { b: [17, 47, 26, 50], h: 8, wall: '#79c4d4', trim: '#ffffff', pat: 'tile', floor: 'tiles', fc: ['#dff3f2', '#a9dce0'] },
];
// двери: в комнату i ведёт дверь из parent
export const DOORS = [null, { from: 0, x: 0, z: 6, ax: 'z' }, { from: 1, x: -7, z: 12, ax: 'x' }, { from: 1, x: 7, z: 12, ax: 'x' }, { from: 1, x: 0, z: 24, ax: 'z' }, { from: 4, x: 17, z: 38, ax: 'x' }];
export const CHUTES = [null, V(6.6, 1, 9), V(-26.6, 1, 15), V(26.6, 1, 15), V(-16.6, 1, 38), V(32, 1, 26.4)];
export const ST = { hop: V(-8.6, 1, -3.7), wash: V(-4.6, 1, -3.7), dry: V(0, 1.2, -3.7), iron: V(4.6, 1, -3.7), rec: V(8.6, 1.1, -3.7) };
export const LINK = [[-7.7, -5.5], [-3.7, -1.5], [1.5, 3.7], [5.5, 7.6]];
export const BELT_Y = 0.92, BELT_Z = -3.7;
export const segPos = (i) => { const [a, b] = LINK[Math.floor(i / 3)], w = (b - a) / 3; return { x: a + w * ((i % 3) + 0.5), w }; };
export const DW = 2.6, DH = 3;

// ——— текстуры
function canvas(w, h, f, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
function sockPath(g) {  // в единицах ~1×1, носок стоит, мысок вправо
  g.beginPath(); g.moveTo(-0.3, -0.5); g.lineTo(0.04, -0.5); g.lineTo(0.04, 0.02); g.quadraticCurveTo(0.08, 0.12, 0.3, 0.16); g.quadraticCurveTo(0.52, 0.22, 0.46, 0.4); g.quadraticCurveTo(0.42, 0.5, 0.24, 0.5); g.lineTo(-0.1, 0.48); g.quadraticCurveTo(-0.32, 0.44, -0.32, 0.2); g.closePath();
}
const wallTex = (r, len) => canvas(256, 512, (g, w, h) => {
  g.fillStyle = r.wall; g.fillRect(0, 0, w, h); const d = shade(r.wall, 0.84), l = shade(r.wall, 1.12);
  if (r.pat === 'stripes') { g.fillStyle = d; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 30, h); g.fillStyle = l; for (let x = 0; x < w; x += 64) g.fillRect(x + 44, 0, 4, h); }
  if (r.pat === 'dots') { g.fillStyle = l; for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 4, 0, 7); g.fill(); } }
  if (r.pat === 'damask') { g.fillStyle = d; for (let y = 0; y < 6; y++) for (let x = 0; x < 3; x++) { g.save(); g.translate(x * 85.3 + (y % 2) * 42 + 21, y * 85.3 + 42); g.scale(46, 46); sockPath(g); g.fill(); g.restore(); } }
  if (r.pat === 'tile') { g.strokeStyle = l; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.strokeRect(i * 32, -2, 32, h + 4); } for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }
  // панель, плинтус и мягкие тени сверху и снизу
  const p = h * (1 - 1.1 / r.h); g.fillStyle = shade(r.trim, 0.94); g.fillRect(0, p, w, h); g.fillStyle = r.trim; g.fillRect(0, p, w, 9); g.fillRect(0, h - 22, w, 22);
  g.strokeStyle = shade(r.trim, 0.76); g.lineWidth = 3; g.strokeRect(14, p + 24, 100, h - p - 62); g.strokeRect(142, p + 24, 100, h - p - 62);
  g.fillStyle = r.trim; g.fillRect(0, 0, w, 14);
  let a = g.createLinearGradient(0, 0, 0, h * 0.35); a.addColorStop(0, 'rgba(50,15,30,.4)'); a.addColorStop(1, 'rgba(50,15,30,0)'); g.fillStyle = a; g.fillRect(0, 0, w, h);
  a = g.createLinearGradient(0, h * 0.78, 0, h); a.addColorStop(0, 'rgba(50,15,30,0)'); a.addColorStop(1, 'rgba(50,15,30,.4)'); g.fillStyle = a; g.fillRect(0, 0, w, h);
}, Math.max(1, Math.round(len / 2.6)), 1);
const floorTex = (r, sx, sz) => canvas(256, 256, (g, w) => {
  const [a, b] = r.fc; g.fillStyle = a; g.fillRect(0, 0, w, w);
  if (r.floor === 'checker' || r.floor === 'tiles') { const n = r.floor === 'tiles' ? 4 : 2, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if ((i + j) % 2) { g.fillStyle = b; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(60,20,20,.18)'; g.lineWidth = 2; g.strokeRect(i * s, j * s, s, s); } } else {
    const par = r.floor === 'parquet';
    for (let i = 0; i < 8; i++) for (let j = 0; j < (par ? 8 : 2); j++) { g.fillStyle = [a, b, shade(a, 0.93), shade(b, 1.06)][(i * 3 + j * 5) % 4]; if (par) { if ((i + j) % 2) { g.fillRect(i * 32, j * 32, 32, 16); g.fillStyle = b; g.fillRect(i * 32, j * 32 + 16, 32, 15); } else { g.fillRect(i * 32, j * 32, 16, 32); g.fillStyle = a; g.fillRect(i * 32 + 16, j * 32, 15, 32); } } else { g.fillRect(j * 128 + (i % 2) * 64, i * 32, 126, 30); if (i % 2 && j) g.fillRect(-64, i * 32, 126, 30); } }
  }
}, sx / 2.5, sz / 2.5);

export const pileTex = canvas(1024, 1024, (g, w) => {
  g.fillStyle = '#5a2f35'; g.fillRect(0, 0, w, w);
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * w, y = rnd() * w, a = rnd() * 7, c = PAL[Math.floor(rnd() * PAL.length)], z = 92;
    for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) {
      if (x + dx < -99 || x + dx > w + 99 || y + dy < -99 || y + dy > w + 99) continue;
      g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.scale(z, z); sockPath(g); g.shadowColor = 'rgba(40,8,20,.65)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = shade(c, 0.86); g.fill(); g.shadowColor = 'transparent'; g.clip();
      g.fillStyle = 'rgba(255,248,230,.75)'; g.fillRect(-0.4, -0.5, 0.6, 0.13); if (i % 3) for (let k = 0; k < 3; k++) g.fillRect(-0.4, -0.28 + k * 0.13, 0.55, 0.045); g.restore();
    }
  }
});

// ——— носок: выдавленный контур + текстура с резинкой, пяткой и полосками, цвет задаётся экземпляром
const sockTex = canvas(256, 256, (g, w) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.scale(w, w); g.translate(0.5, 0.5);
  g.fillStyle = '#d8cfc4'; g.fillRect(-0.5, -0.5, 1, 0.16); g.fillStyle = '#a89c96'; for (let i = 0; i < 9; i++) g.fillRect(-0.34 + i * 0.045, -0.5, 0.012, 0.15);
  g.fillStyle = '#8f8080'; g.beginPath(); g.arc(-0.3, 0.42, 0.17, 0, 7); g.fill(); g.beginPath(); g.arc(0.46, 0.36, 0.17, 0, 7); g.fill();
  g.fillStyle = '#a49796'; g.fillRect(-0.5, -0.22, 1, 0.05); g.fillRect(-0.5, -0.1, 1, 0.05);
});
export const sockGeo = (() => {
  const s = new THREE.Shape(); s.moveTo(-0.3, 0.5); s.lineTo(0.04, 0.5); s.lineTo(0.04, -0.02); s.quadraticCurveTo(0.08, -0.12, 0.3, -0.16); s.quadraticCurveTo(0.52, -0.22, 0.46, -0.4); s.quadraticCurveTo(0.42, -0.5, 0.24, -0.5); s.lineTo(-0.1, -0.48); s.quadraticCurveTo(-0.32, -0.44, -0.32, -0.2);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: mobile ? 1 : 2, curveSegments: 3 });
  g.translate(0, 0, -0.035); const p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, THREE.MathUtils.clamp(p.getX(i) + 0.5, 0.01, 0.99), THREE.MathUtils.clamp(p.getY(i) + 0.5, 0.01, 0.99));
  g.scale(0.5, 0.5, 0.5); return g;
})();
export const sockMat = new THREE.MeshLambertMaterial({ map: sockTex });

const mats = {};
export const M = (c, o) => o ? new THREE.MeshLambertMaterial({ color: c, ...o }) : (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent, shadow = true) { const m = new THREE.Mesh(geo, typeof mat === 'string' ? M(mat) : mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent?.add(m); return m; }
export function rbox(w, h, d, r = 0.08) {
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
  const v = Math.min(r * 0.6, d / 4), g = new THREE.ExtrudeGeometry(s, { depth: d - v * 2, bevelEnabled: true, bevelThickness: v, bevelSize: v, bevelOffset: -v, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -d / 2 + v); return g;
}
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);

// ——— комнаты
export function buildHouse(scene) {
  const rooms = R.map((r, i) => {
    const g = new THREE.Group(); scene.add(g); const [x0, x1, z0, z1] = r.b, w = x1 - x0, d = z1 - z0, solid = [];
    const fl = mesh(new THREE.PlaneGeometry(w, d), M('#fff', { map: floorTex(r, w, d) }), (x0 + x1) / 2, 0, (z0 + z1) / 2, g, false); fl.rotation.x = -Math.PI / 2;
    const ce = mesh(new THREE.PlaneGeometry(w, d), M(shade(r.trim, 0.92), { emissive: shade(r.trim, 0.3) }), (x0 + x1) / 2, r.h, (z0 + z1) / 2, g, false); ce.rotation.x = Math.PI / 2;
    // стены с проёмами
    const holes = []; DOORS.forEach((q, k) => { if (q && (q.from === i || k === i)) holes.push(q); });
    for (const [ax, at, a0, a1, ry] of [['z', z0, x0, x1, 0], ['z', z1, x0, x1, Math.PI], ['x', x0, z0, z1, Math.PI / 2], ['x', x1, z0, z1, -Math.PI / 2]]) {
      const len = a1 - a0, s = new THREE.Shape([[-len / 2, 0], [len / 2, 0], [len / 2, r.h], [-len / 2, r.h]].map((p) => new THREE.Vector2(...p)));
      const q = holes.find((q) => q.ax === ax && Math.abs(q[ax] - at) < 0.1);
      if (q) { let c = (ax === 'z' ? q.x : q.z) - (a0 + a1) / 2; if (ry === Math.PI || ry === Math.PI / 2) c = -c; s.holes.push(new THREE.Path([[c - DW / 2, 0], [c - DW / 2, DH], [c + DW / 2, DH], [c + DW / 2, 0]].map((p) => new THREE.Vector2(...p)))); }
      const geo = new THREE.ShapeGeometry(s), u = geo.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, u.getX(k) / len + 0.5, u.getY(k) / r.h);
      const m = mesh(geo, M('#fff', { map: wallTex(r, len) }), 0, 0, 0, g, false); m.rotation.y = ry;
      if (ax === 'z') m.position.set((a0 + a1) / 2, 0, at); else m.position.set(at, 0, (a0 + a1) / 2);
    }
    return { g, r, solid, clear: [], w, d };
  });
  // двери и наличники
  DOORS.forEach((q, k) => {
    if (!q) return; const g = new THREE.Group(); g.position.set(q.x, 0, q.z); if (q.ax === 'x') g.rotation.y = Math.PI / 2; rooms[q.from].g.add(g);
    const c = '#fff1d6'; for (const s of [-1, 1]) mesh(box(0.22, DH + 0.2, 0.36), c, s * (DW / 2 + 0.08), DH / 2, 0, g); mesh(box(DW + 0.6, 0.3, 0.42), c, 0, DH + 0.12, 0, g);
    const leaves = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * DW / 2, 0, 0); g.add(p); mesh(box(DW / 2 - 0.02, DH, 0.12), '#8d4a3a', -s * DW / 4, DH / 2, 0, p); for (const y of [0.8, 2.1]) for (const z of [-0.07, 0.07]) mesh(box(DW / 2 - 0.4, 0.9, 0.04), '#a65c45', -s * DW / 4, y, z, p); for (const z of [-0.13, 0.13]) mesh(new THREE.SphereGeometry(0.07, 12, 8), '#f2b632', -s * (DW / 2 - 0.16), 1.25, z, p); return p; });
    rooms[k].door = { g, leaves, open: 0, s: q };
    for (const n of [k, q.from]) rooms[n].clear.push([q.x, q.z, 2.3]);
  });
  // бельевые шахты
  CHUTES.forEach((p, i) => {
    if (!p) return; const g = new THREE.Group(); g.position.set(p.x, 0, p.z); rooms[i].g.add(g); rooms[i].clear.push([p.x, p.z, 2.2]);
    const ry = i === 1 || i === 3 ? -Math.PI / 2 : i === 5 ? 0 : Math.PI / 2; g.rotation.y = ry;
    mesh(rbox(1.3, 1.5, 0.5, 0.14), '#e9dcc6', 0, 1, 0, g); mesh(rbox(1, 0.8, 0.1, 0.12), '#3b2530', 0, 1.15, 0.26, g); mesh(cyl(0.34, 0.34, R[i].h - 1.6), '#cfd8d6', 0, R[i].h / 2 + 0.85, 0, g); const f = mesh(rbox(1.1, 0.12, 0.5, 0.05), '#e4523b', 0, 0.68, 0.42, g); f.rotation.x = 0.35;
  });
  furnish(rooms); return rooms;
}

function furnish(rooms) {
  const put = (i, x, z, w, d) => rooms[i].solid.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
  const lamp = (g, x, y, z, s = 1, n = 6) => { mesh(cyl(0.03, 0.03, 1.2 * s), '#b98534', x, y + 0.7 * s, z, g, false); mesh(new THREE.TorusGeometry(0.7 * s, 0.05 * s, 8, 28), '#e3ab45', x, y, z, g, false).rotation.x = Math.PI / 2; for (let k = 0; k < n; k++) { const a = k / n * 6.283; mesh(new THREE.SphereGeometry(0.13 * s, 10, 8), M('#fff', { emissive: '#ffdf9a' }), x + Math.cos(a) * 0.7 * s, y + 0.16 * s, z + Math.sin(a) * 0.7 * s, g, false); } };
  const frame = (g, x, y, z, ry, w, h, c) => { const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); mesh(rbox(w, h, 0.12, 0.05), '#d99a35', 0, 0, 0, p); mesh(box(w - 0.24, h - 0.24, 0.04), shade(c, 0.45), 0, 0, 0.06, p); const s = mesh(sockGeo, M(c, { map: sockMat.map }), 0, 0, 0.12, p); s.scale.setScalar(h * 1.35); };
  const plant = (i, x, z, s = 1) => { const g = rooms[i].g; mesh(cyl(0.34 * s, 0.24 * s, 0.6 * s), '#d9694f', x, 0.3 * s, z, g); for (let k = 0; k < 9; k++) { const l = mesh(new THREE.SphereGeometry(0.5 * s, 8, 6), k % 2 ? '#4f8f4b' : '#6aa84f', x, 1.15 * s, z, g); l.scale.set(0.24, 1, 0.1); l.rotation.set(0.75 * Math.sin(k * 2.1), k * 0.7, 0.75 * Math.cos(k * 2.1)); } put(i, x, z, 0.8 * s, 0.8 * s); };
  let g = rooms[0].g;                                    // прачечная
  for (const x of [-6, 6]) { mesh(rbox(2.2, 1.3, 0.1, 0.1), '#fff6e3', x, 2.65, -4.95, g, false); mesh(rbox(1.96, 1.06, 0.1, 0.06), M('#bfe6f2', { emissive: '#8fc4d8' }), x, 2.65, -4.92, g, false); mesh(box(0.06, 1.1, 0.12), '#fff6e3', x, 2.65, -4.9, g, false); }
  mesh(box(0.5, 0.08, 3), '#b06a3b', 9.7, 1.7, 1.8, g); [['#e4523b', 0.8], ['#f2b632', 1.5], ['#2f8f83', 2.1], ['#3f6fb5', 2.7]].forEach(([c, z]) => { mesh(rbox(0.3, 0.52, 0.4, 0.04), c, 9.7, 2.02, z, g); mesh(cyl(0.1, 0.1, 0.02), '#fff6e3', 9.54, 2.05, z, g).rotation.z = Math.PI / 2; });
  frame(g, -9.9, 2.2, 1.5, Math.PI / 2, 1.1, 1.3, '#f2b632'); lamp(g, 0, 2.95, 1, 0.6, 5);
  g = rooms[1].g; lamp(g, 0, 4.7, 15, 1.6, 10);           // холл
  mesh(box(3, 0.03, 17.4), '#7d2230', 0, 0.02, 15, g, false); mesh(box(2.6, 0.035, 17.2), '#a83a3f', 0, 0.022, 15, g, false);
  for (const [z, c] of [[17, '#5cc0c7'], [21, '#f2b632']]) { frame(g, 6.9, 3.2, z, -Math.PI / 2, 1.7, 2.2, c); frame(g, -6.9, 3.2, z, Math.PI / 2, 1.7, 2.2, c === '#f2b632' ? '#ee8a9b' : '#7fb069'); }
  for (const x of [-6.2, 6.2]) for (const z of [7, 23]) plant(1, x, z, 1.2);
  g = rooms[2].g; lamp(g, -17, 3.7, 15, 1.2, 8);           // гостиная
  mesh(rbox(3.4, 2.4, 0.9, 0.08), '#f0dfc3', -17, 1.2, 23.5, g); mesh(rbox(1.8, 1.4, 0.2, 0.3), '#3b2025', -17, 0.75, 23.02, g); mesh(rbox(3.8, 0.2, 1.1, 0.06), '#7a3b2a', -17, 2.45, 23.45, g); put(2, -17, 23.5, 3.6, 1.4);
  for (const [x, s] of [[-17.3, 0.5], [-16.8, 0.7], [-16.4, 0.45]]) mesh(new THREE.ConeGeometry(0.2, s, 8), M('#ff9a2e', { emissive: '#ff6a1a' }), x, 0.3 + s / 2, 22.9, g, false);
  frame(g, -17, 3.7, 23.9, Math.PI, 2.2, 1.6, '#e4523b');
  const so = new THREE.Group(); so.position.set(-20, 0, 7.4); g.add(so); mesh(rbox(4.2, 0.6, 1.5, 0.2), '#2f8f83', 0, 0.5, 0, so); mesh(rbox(4.2, 1.2, 0.45, 0.2), '#277a70', 0, 0.95, -0.6, so); for (const s of [-1, 1]) { mesh(rbox(0.5, 1, 1.5, 0.2), '#277a70', s * 2, 0.6, 0, so); mesh(rbox(1.7, 0.26, 1.2, 0.12), '#38a396', s * 0.9, 0.9, 0.12, so); } put(2, -20, 7.4, 4.8, 1.7);
  plant(2, -26, 7, 1.3); plant(2, -26, 23, 1.3); mesh(rbox(1.6, 1.15, 0.5, 0.12), '#7a3b2a', -11, 1.3, 7, g); mesh(rbox(1.3, 0.85, 0.1, 0.12), M('#8fd0d8', { emissive: '#3d7f88' }), -11, 1.33, 7.25, g); mesh(rbox(2, 0.7, 0.8, 0.06), '#99562d', -11, 0.36, 7, g); put(2, -11, 7, 2, 1);
  g = rooms[3].g; lamp(g, 17, 5.2, 15, 1.4, 8);            // библиотека
  const books = new THREE.InstancedMesh(box(1, 1, 1), M('#fff', {}), 2600), mm = new THREE.Matrix4(); let bi = 0; books.castShadow = false; g.add(books);
  const shelf = (x, z, ry) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.rotation.y = ry; g.add(p); mesh(box(4, 4.6, 0.1), '#5a3020', 0, 2.3, -0.2, p); for (const s of [-1, 1]) mesh(box(0.12, 4.7, 0.6), '#7d4528', s * 2, 2.35, 0, p); p.updateMatrixWorld(); for (let k = 0; k < 6; k++) { mesh(box(4, 0.09, 0.56), '#7d4528', 0, 0.1 + k * 0.9, 0, p); if (k < 5) for (let q = -1.85; q < 1.8 && bi < 2600;) { const w = 0.07 + rnd() * 0.12, h = 0.45 + rnd() * 0.3; mm.compose(V(q + w / 2, 0.15 + k * 0.9 + h / 2, 0), new THREE.Quaternion(), V(w * 0.94, h, 0.4)).premultiply(p.matrixWorld); books.setMatrixAt(bi, mm); books.setColorAt(bi++, new THREE.Color(PAL[Math.floor(rnd() * PAL.length)]).multiplyScalar(0.8)); q += w + (rnd() < 0.08 ? 0.3 : 0); } } const s = Math.abs(Math.sin(ry)) > 0.5; put(3, x, z, s ? 0.9 : 4.2, s ? 4.2 : 0.9); };
  for (const x of [11, 17, 23]) { shelf(x, 6.45, 0); shelf(x, 23.55, Math.PI); } shelf(26.55, 10, -Math.PI / 2); shelf(26.55, 20, -Math.PI / 2); books.count = bi;
  mesh(cyl(0.7, 0.9, 0.25), '#7d4528', 9, 0.12, 19, g); mesh(cyl(0.06, 0.06, 1.2), '#e3ab45', 9, 0.6, 19, g); mesh(new THREE.SphereGeometry(0.65, 20, 14), '#3f8fa5', 9, 1.5, 19, g); mesh(new THREE.TorusGeometry(0.75, 0.04, 8, 30), '#e3ab45', 9, 1.5, 19, g); put(3, 9, 19, 1.6, 1.6);
  g = rooms[4].g; for (const x of [-8, 8]) for (const z of [32, 44]) lamp(g, x, 6.4, z, 2, 12);   // бальный зал
  for (const x of [-15.6, 15.6]) for (const z of [27, 33, 44, 49.5]) { mesh(cyl(0.42, 0.5, 9), '#fff1d6', x, 4.5, z, g); mesh(cyl(0.7, 0.75, 0.4), '#f2c879', x, 0.2, z, g); mesh(cyl(0.8, 0.5, 0.5), '#f2c879', x, 8.7, z, g); put(4, x, z, 1.4, 1.4); }
  for (const x of [-10, 0, 10]) { mesh(rbox(3.4, 6, 0.1, 1.5), '#fff6e3', x, 4.2, 51.93, g, false); mesh(rbox(3, 5.6, 0.1, 1.4), M('#ffd9a0', { emissive: '#d98c50' }), x, 4.2, 51.88, g, false); mesh(box(0.1, 5.6, 0.1), '#fff6e3', x, 4.2, 51.8, g, false); mesh(box(3, 0.1, 0.1), '#fff6e3', x, 4.6, 51.8, g, false); }
  const pi = new THREE.Group(); pi.position.set(12, 0, 27.5); g.add(pi); mesh(rbox(2.6, 0.5, 2, 0.2), '#3b2530', 0, 1, 0, pi); mesh(box(2.2, 0.08, 0.4), '#fff6e3', 0, 1.1, 1.1, pi); for (const [x, z] of [[-1, 0.7], [1, 0.7], [0, -0.7]]) mesh(cyl(0.09, 0.06, 0.8), '#3b2530', x, 0.4, z, pi); const lid = mesh(rbox(2.6, 0.08, 2, 0.04), '#523443', 0.1, 1.9, -0.3, pi); lid.rotation.z = 0.6; put(4, 12, 27.5, 3, 2.6);
  g = rooms[5].g;                                          // бассейн
  for (const [x, z, w, d] of [[33, 28.8, 25, 0.5], [33, 47.5, 25, 0.5], [45.3, 38.1, 0.5, 19], [20.7, 38.1, 0.5, 19]]) if (x > 21 || true) { if (x === 20.7) { mesh(rbox(w, 0.24, 7, 0.08), '#ffffff', x, 0.12, 32, g); mesh(rbox(w, 0.24, 7, 0.08), '#ffffff', x, 0.12, 44, g); } else mesh(rbox(w, 0.24, d, 0.08), '#ffffff', x, 0.12, z, g); }
  mesh(new THREE.PlaneGeometry(24.4, 18.4), '#3fa9bd', 33, 0.015, 38.1, g, false).rotation.x = -Math.PI / 2;
  mesh(cyl(0.12, 0.12, 3.4), '#e4523b', 45.8, 1.7, 37, g); mesh(cyl(0.12, 0.12, 3.4), '#e4523b', 45.8, 1.7, 39, g); mesh(rbox(5, 0.14, 1.2, 0.05), '#fff6e3', 43.6, 3.4, 38, g); put(5, 45.8, 38, 0.6, 2.4);
  for (const [x, z] of [[18.2, 27.2], [18.2, 48.8], [45.8, 27.2], [45.8, 48.8]]) plant(5, x, z, 1.7);
  for (const [x, c] of [[24, '#f2b632'], [40, '#e4523b']]) { const t = mesh(new THREE.TorusGeometry(0.55, 0.2, 10, 24), c, x, 1.7, 49.8, g); t.scale.z = 0.8; }
  for (const x of [25, 33, 41]) { mesh(rbox(4, 3, 0.1, 0.2), '#ffffff', x, 5, 49.93, g, false); mesh(rbox(3.7, 2.7, 0.1, 0.15), M('#c4eaf5', { emissive: '#7fb8cc' }), x, 5, 49.88, g, false); }
}

// ——— машины прачечной
export function buildMachines(g, solid) {
  const S = {}, at = (k) => { const p = new THREE.Group(); p.position.set(ST[k].x, 0, ST[k].z); g.add(p); return p; };
  const belly = (k, w, d = 1.5) => solid.push([ST[k].x - w / 2, ST[k].x + w / 2, ST[k].z - d / 2, ST[k].z + d / 2]);
  let p = S.hop = at('hop'); belly('hop', 1.6);             // приёмник
  const fun = mesh(cyl(0.95, 0.5, 0.8, 4), M('#f2b632', { side: 2 }), 0, 1.15, 0, p); fun.rotation.y = Math.PI / 4; fun.geometry = new THREE.CylinderGeometry(1.05, 0.65, 0.8, 4, 1, true); mesh(box(1, 0.75, 1), '#d9972a', 0, 0.38, 0, p); mesh(cyl(0.4, 0.4, 2.1), '#cfd8d6', 0, 2.85, 0, p);
  p = S.wash = at('wash'); belly('wash', 1.7);              // стиралка
  mesh(rbox(1.7, 1.9, 1.4, 0.18), '#fff6e3', 0, 0.98, 0, p); mesh(rbox(1.5, 0.28, 0.08, 0.06), '#2f8f83', 0, 1.7, 0.7, p); S.knob = mesh(cyl(0.09, 0.09, 0.08), '#e4523b', 0.5, 1.7, 0.77, p); S.knob.rotation.x = Math.PI / 2; for (const x of [-0.55, -0.35]) mesh(new THREE.SphereGeometry(0.04, 8, 6), '#f2b632', x, 1.7, 0.75, p);
  mesh(new THREE.TorusGeometry(0.52, 0.1, 12, 32), '#cfd8d6', 0, 0.9, 0.72, p); mesh(new THREE.CircleGeometry(0.5, 28), '#28404a', 0, 0.9, 0.715, p, false); S.drum = new THREE.Group(); S.drum.position.set(0, 0.9, 0.73); p.add(S.drum);
  mesh(new THREE.CircleGeometry(0.5, 28), M('#a8e2ee', { transparent: true, opacity: 0.32 }), 0, 0.9, 0.83, p, false);
  p = S.dry = at('dry'); belly('dry', 3, 1.1);              // сушка
  for (const x of [-1.4, 1.4]) { mesh(cyl(0.06, 0.08, 2.35), '#b06a3b', x, 1.17, 0, p); mesh(box(0.12, 0.1, 1.1), '#b06a3b', x, 2.3, 0, p); mesh(box(0.16, 0.1, 1.2), '#8a4f30', x, 0.05, 0, p); } for (const z of [-0.4, 0.4]) { const r = mesh(cyl(0.015, 0.015, 2.8, 6), '#fff6e3', 0, 2.32, z, p); r.rotation.z = Math.PI / 2; }
  S.fan = new THREE.Group(); S.fan.position.set(0, 1.5, -1.05); p.add(S.fan); mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 28), '#e4523b', 0, 0, 0, S.fan); S.blades = new THREE.Group(); S.fan.add(S.blades); for (let k = 0; k < 4; k++) { const b = mesh(box(0.5, 0.16, 0.03), '#f7ead0', 0, 0, 0, S.blades); b.geometry = b.geometry.clone().translate(0.25, 0, 0); b.rotation.z = k * Math.PI / 2; }
  p = S.iron = at('iron'); belly('iron', 2, 1.1);           // глажка
  mesh(rbox(1.9, 0.14, 0.8, 0.07), '#5cc0c7', 0, 0.86, 0, p); for (const s of [-1, 1]) { const l = mesh(cyl(0.04, 0.04, 1.2), '#cfd8d6', 0, 0.42, s * 0.2, p); l.rotation.z = s * 0.75; }
  S.tool = new THREE.Group(); S.tool.position.set(0.5, 0.96, 0); p.add(S.tool); const sole = mesh(new THREE.ConeGeometry(0.26, 0.62, 3), '#cfd8d6', 0, 0.04, 0, S.tool); sole.scale.z = 0.35; sole.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZYX'); sole.rotation.set(-Math.PI / 2, 0, Math.PI / 2); mesh(rbox(0.5, 0.16, 0.3, 0.06), '#e4523b', 0.06, 0.18, 0, S.tool); const h = mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 16, Math.PI), '#3b2530', 0.06, 0.25, 0, S.tool); h.scale.x = 1.2;
  S.arm = new THREE.Group(); p.add(S.arm); mesh(cyl(0.12, 0.16, 2.2), '#f2b632', 0, 1.1, -0.75, S.arm); mesh(rbox(0.24, 0.24, 1, 0.08), '#f2b632', 0, 2.2, -0.35, S.arm); S.rod = mesh(cyl(0.05, 0.05, 1), '#cfd8d6', 0, 1.7, 0, S.arm);
  p = S.rec = at('rec'); belly('rec', 1.9, 1.6);            // переработка
  mesh(rbox(1.8, 1.5, 1.4, 0.2), '#e4523b', 0, 0.78, 0, p); mesh(cyl(0.75, 0.35, 0.7, 20), '#f2b632', 0, 1.85, 0, p); mesh(rbox(1.1, 0.6, 0.06, 0.1), '#fff6e3', 0, 0.95, 0.72, p); S.yarn = new THREE.Group(); S.yarn.position.set(0, 0.97, 0.86); p.add(S.yarn); mesh(new THREE.SphereGeometry(0.22, 18, 12), '#ee8a9b', 0, 0, 0, S.yarn); for (let k = 0; k < 6; k++) { const t = mesh(new THREE.TorusGeometry(0.215, 0.018, 6, 24), '#d96a80', 0, 0, 0, S.yarn); t.rotation.set(k * 0.5, k * 0.9, 0); }
  S.gears = [[-0.62, 0.3, 1], [0.62, 0.3, -1]].map(([x, y, s]) => { const q = new THREE.Group(); q.position.set(x, y + 0.1, 0.74); q.userData.s = s; p.add(q); mesh(cyl(0.16, 0.16, 0.06), '#f2b632', 0, 0, 0, q).rotation.x = Math.PI / 2; for (let k = 0; k < 4; k++) mesh(box(0.42, 0.07, 0.05), '#f2b632', 0, 0, 0, q).rotation.z = k * Math.PI / 4; return q; });
  // секции конвейера и их «призраки»
  const btex = canvas(64, 64, (c) => { c.fillStyle = '#4a3a44'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#5d4a55'; c.fillRect(0, 0, 10, 64); c.fillRect(32, 0, 10, 64); }, 2, 1); S.btex = btex;
  const top = M('#fff', { map: btex }), ghost = new THREE.MeshBasicMaterial({ color: '#f2b632', transparent: true, opacity: 0.4, depthWrite: false }); S.ghost = ghost;
  S.segs = Array.from({ length: 12 }, (_, i) => { const { x, w } = segPos(i), q = new THREE.Group(); q.position.set(x, 0, BELT_Z); g.add(q); const real = new THREE.Group(); q.add(real); mesh(rbox(w, 0.16, 0.8, 0.05), '#2f8f83', 0, BELT_Y - 0.15, 0, real); mesh(box(w, 0.05, 0.62), top, 0, BELT_Y - 0.06, 0, real); for (const z of [-0.3, 0.3]) mesh(cyl(0.05, 0.07, BELT_Y - 0.2), '#cfd8d6', 0, (BELT_Y - 0.2) / 2, z, real); for (const z of [-0.37, 0.37]) mesh(box(w, 0.12, 0.05), '#f2b632', 0, BELT_Y - 0.03, z, real); const gh = mesh(box(w - 0.06, BELT_Y, 0.8), ghost, 0, BELT_Y / 2, 0, q, false); return { real, gh }; });
  return S;
}

// ——— гора носков: в прачечной 300 отдельных, дальше — сетка высот, по которой они лежат
const CELL = 0.75, q = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4(), pos = V(), scl = V(1, 1, 1), nq = new THREE.Quaternion(), nv = V(), UP = V(0, 1, 0);
export class Pile {
  constructor(room, i, left, saved) {
    this.i = i; this.total = ROOMS[i].socks; this.left = left; const [x0, x1, z0, z1] = room.r.b; this.b = room.r.b; this.single = i === 0;
    const N = this.single ? 300 : (mobile ? 700 : 1700) * (i === 1 ? 0.7 : 1) | 0;
    this.im = new THREE.InstancedMesh(sockGeo, sockMat, N); this.im.castShadow = this.im.receiveShadow = true; this.im.frustumCulled = false; room.g.add(this.im);
    this.s = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, rx: -Math.PI / 2 + (rnd() - 0.5) * 0.16, ry: (rnd() - 0.5) * 0.16, rz: rnd() * 7, k: 1 }));
    const col = new THREE.Color(); this.s.forEach((s, k) => { s.c = Math.floor(rnd() * PAL.length); this.im.setColorAt(k, col.set(PAL[s.c]).multiplyScalar(0.8)); });
    if (this.single) {
      const heaps = [[-6.6, 3.2, 2.3], [6.6, 3.4, 2.1], [-2.6, 4.4, 1.2], [3, 4.4, 1.2]];
      this.s.forEach((s, k) => { const h = heaps[k % 10 < 4 ? 0 : k % 10 < 7 ? 1 : k % 10 === 7 ? 2 : 3]; if (k % 10 === 9) { s.x = -8.6 + rnd() * 17; s.z = -0.6 + rnd() * 5; s.y = 0.05; return; } let far = -1; for (let t = 0; t < 4; t++) { const a = rnd() * 7, d = rnd() ** 0.65, x = h[0] + Math.cos(a) * d * h[2], z = Math.min(5.6, h[1] + Math.sin(a) * d * h[2]); let m = 9; for (let j = 0; j < k; j++) m = Math.min(m, Math.hypot(this.s[j].x - x, this.s[j].z - z)); m += (1 - d) * 0.12; if (m > far) { far = m; s.x = x; s.z = z; s.y = rnd(); } } });
      const off = N - left; if (off > 0) [...this.s].sort((a, b) => b.y - a.y).slice(0, off).forEach((s) => { s.k = 0; });
      this.settle(); this.s.forEach((s) => { s.y = s.ty; });
    } else {
      this.nx = Math.round((x1 - x0) / CELL) - 1; this.nz = Math.round((z1 - z0) / CELL) - 1; this.x0 = x0 + CELL; this.z0 = z0 + CELL; const n = this.nx * this.nz;
      this.h = new Float32Array(n); this.ok = new Uint8Array(n); const amp = [0, 0.75, 1.15, 1.7, 2.3, 2.7][i], f = i * 1.7;
      for (let j = 0; j < n; j++) {
        const x = this.x0 + (j % this.nx) * CELL, z = this.z0 + Math.floor(j / this.nx) * CELL; let k = Math.min(1, Math.min(x - x0, x1 - x, z - z0, z1 - z) / 2.2);
        if (i === 5) k = Math.min(1, Math.min(x - 21, 45 - x, z - 29, 47.2 - z) / 1.6);
        for (const c of room.clear) k = Math.min(k, (Math.hypot(x - c[0], z - c[1]) - c[2]) / 2);
        let bad = false; for (const o of room.solid) if (x > o[0] - 0.5 && x < o[1] + 0.5 && z > o[2] - 0.5 && z < o[3] + 0.5) bad = true;
        if (k <= 0 || bad) continue; this.ok[j] = 1;
        this.h[j] = amp * Math.sqrt(k) * (0.55 + 0.45 * Math.sin(x * 0.55 + f) * Math.cos(z * 0.5 - f) + 0.2 * Math.sin(x * 1.3 + z * 0.9)) + 0.12 * k;
        if (this.h[j] < 0.12) this.h[j] = 0.12 * k + 0.05;
      }
      this.vps = this.h.reduce((a, b) => a + b, 0) / this.total;
      if (saved && saved.length === n) this.h.set(saved.map((v) => v / 50)); this.fix(1);
      if (left && this.h.reduce((a, b) => a + b, 0) === 0) this.h[this.ok.indexOf(1)] = left * this.vps;
      this.fix(left * this.vps / Math.max(1e-9, this.h.reduce((a, b) => a + b, 0)));
      const g = this.geo = new THREE.BufferGeometry(), P = new Float32Array(n * 3), U = new Float32Array(n * 2), I = [];
      for (let j = 0; j < n; j++) { P[j * 3] = this.x0 + (j % this.nx) * CELL; P[j * 3 + 2] = this.z0 + Math.floor(j / this.nx) * CELL; U[j * 2] = P[j * 3] / 4.2; U[j * 2 + 1] = P[j * 3 + 2] / 4.2; }
      for (let b = 0; b < this.nz - 1; b++) for (let a = 0; a < this.nx - 1; a++) { const j = b * this.nx + a; I.push(j, j + this.nx, j + 1, j + 1, j + this.nx, j + this.nx + 1); }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I);
      this.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: pileTex })); this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; room.g.add(this.mesh);
      const good = []; this.ok.forEach((v, j) => v && good.push(j));
      this.s.forEach((s) => { const j = good[Math.floor(rnd() * good.length)]; s.x = this.x0 + (j % this.nx + rnd() - 0.5) * CELL; s.z = this.z0 + (Math.floor(j / this.nx) + rnd() - 0.5) * CELL; s.k = 0.95 + rnd() * 0.35; s.dy = 0.03 + rnd() * 0.03; });
    }
    this.dirty = true; this.t = 0; this.update(1);
  }
  /** Прачечная: каждый носок лежит на полу или на тех, что под ним. */
  settle() {
    const done = [], at = (x, z) => { let y = 0.045; for (const o of done) { const d = (o.x - x) ** 2 + (o.z - z) ** 2; if (d < 0.05) y = Math.max(y, o.ty + 0.075); } return y; };
    for (const s of this.s.filter((s) => s.k).sort((a, b) => a.y - b.y)) {   // опора под резинкой, мыском и боками → высота и наклон
      const c = Math.cos(s.rz), n = Math.sin(s.rz), a = at(s.x - n * 0.2, s.z - c * 0.2), b = at(s.x + n * 0.2, s.z + c * 0.2), l = at(s.x - c * 0.13, s.z + n * 0.13), q = at(s.x + c * 0.13, s.z - n * 0.13);
      const u = THREE.MathUtils.clamp((a - b) / 0.4, -0.6, 0.6), v = THREE.MathUtils.clamp((q - l) / 0.26, -0.4, 0.4);   // уклон вдоль и поперёк
      s.ty = (a + b) / 2; s.nx = u * n - v * c; s.nz = u * c + v * n; done.push(s);
    }
  }
  fix(k) { for (let j = 0; j < this.h.length; j++) this.h[j] *= k; }
  height(x, z) {
    if (this.single) return 0; const a = (x - this.x0) / CELL, b = (z - this.z0) / CELL, i = Math.floor(a), k = Math.floor(b); if (i < 0 || k < 0 || i >= this.nx - 1 || k >= this.nz - 1) return 0;
    const u = a - i, v = b - k, j = k * this.nx + i, h = this.h; return (h[j] * (1 - u) + h[j + 1] * u) * (1 - v) + (h[j + this.nx] * (1 - u) + h[j + this.nx + 1] * u) * v;
  }
  /** Куда смотрит луч: точка на куче или null. */
  hit(o, d, reach) {
    if (!this.left) return null;
    if (this.single) { let best = null, bt = reach; for (const s of this.s) { if (!s.k) continue; const x = s.x - o.x, y = s.y - o.y, z = s.z - o.z, t = x * d.x + y * d.y + z * d.z; if (t < 0.2 || t > bt) continue; if (Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < 0.3) { bt = t; best = s; } } return best && { x: best.x, y: best.y, z: best.z, s: best }; }
    const few = this.left < this.total * 0.02 ? 0.7 : 0; if (few) { const m = this.peak(); if (Math.hypot(m.x - o.x, m.z - o.z) < 3) return m; }
    for (let t = 0.2; t < reach + 1; t += 0.12) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, h = this.height(x, z); if (h > 0.04 && y < h + 0.12) return { x, y: h, z }; if (y < -0.3) break; } return null;
  }
  peak() { if (this.single) { const s = this.s.find((s) => s.k); return s || { x: 0, y: 0, z: 0 }; } let b = 0; for (let j = 0; j < this.h.length; j++) if (this.h[j] > this.h[b]) b = j; return { x: this.x0 + (b % this.nx) * CELL, y: this.h[b], z: this.z0 + Math.floor(b / this.nx) * CELL }; }
  spot() { if (this.single) { const l = this.s.filter((s) => s.k); return l[Math.floor(Math.random() * l.length)]; } let b = null; for (let n = 0; n < 40; n++) { const j = Math.floor(Math.random() * this.h.length); if (this.h[j] > 0.06 && (!b || this.h[j] > this.h[b])) { b = j; if (n > 4) break; } } return b === null ? this.peak() : { x: this.x0 + (b % this.nx) * CELL, y: this.h[b], z: this.z0 + Math.floor(b / this.nx) * CELL }; }
  /** Убирает n носков у точки p, возвращает цвета взятых. */
  dig(p, n) {
    const got = [];
    this.left -= n; this.dirty = true;
    if (this.single) { const l = this.s.filter((s) => s.k).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - a.y * 0.6 - Math.hypot(b.x - p.x, b.z - p.z) + b.y * 0.6); if (p.s?.k) l.unshift(p.s); let k = 0; for (const s of l) { if (k >= n) break; if (s.k) { s.k = 0; k++; got.push(s.c); } } this.settle(); return got; }
    // взяли ближайшие видимые носки; на их месте показался следующий, другого цвета
    const near = this.s.filter((s) => s.y > 0.05 && Math.hypot(s.x - p.x, s.z - p.z) < 1.3).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) - Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z)).slice(0, Math.min(n, 9));
    for (const s of near) { got.push(s.c); s.c = Math.floor(Math.random() * PAL.length); s.rz = Math.random() * 7; this.im.setColorAt(this.s.indexOf(s), new THREE.Color(PAL[s.c]).multiplyScalar(0.8)); } if (near.length) this.im.instanceColor.needsUpdate = true;
    if (this.left <= 0) { this.h.fill(0); return got; }
    let vol = n * this.vps;
    for (let r = 1.1; vol > 1e-7 && r < 90; r *= 1.35) {
      const L = []; let W = 0; const a0 = Math.max(0, Math.floor((p.x - r - this.x0) / CELL)), a1 = Math.min(this.nx - 1, Math.ceil((p.x + r - this.x0) / CELL)), b0 = Math.max(0, Math.floor((p.z - r - this.z0) / CELL)), b1 = Math.min(this.nz - 1, Math.ceil((p.z + r - this.z0) / CELL));
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const j = b * this.nx + a; if (this.h[j] <= 0) continue; const w = 1 - ((this.x0 + a * CELL - p.x) ** 2 + (this.z0 + b * CELL - p.z) ** 2) / (r * r); if (w > 0) { L.push([j, w]); W += w; } }
      const amt = vol; for (const [j, w] of L) { const t = Math.min(this.h[j], amt * w / W, 0.5 * w + 0.02); this.h[j] -= t; vol -= t; }
    }
    return got;
  }
  update(dt) {
    this.t += dt; if (!this.dirty || (!this.single && this.t < 0.09)) return; const fall = this.t * 3; this.t = 0; this.dirty = false; const h = this.h;
    if (this.single) for (const s of this.s) if (s.k && s.y !== s.ty) { s.y = s.y > s.ty ? Math.max(s.ty, s.y - Math.min(fall, 0.15)) : s.ty; this.dirty = true; }
    if (!this.single) {
      const { nx, nz, ok } = this; let moved = 0, dust = 0;
      for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) { const j = b * nx + a; if (!ok[j]) continue; if (h[j] > 0 && h[j] < 0.03) { dust += h[j]; h[j] = 0; } for (const k of [a + 1 < nx ? j + 1 : -1, b + 1 < nz ? j + nx : -1]) if (k >= 0 && ok[k]) { const d = h[j] - h[k]; if (Math.abs(d) > 0.8) { const t = (Math.abs(d) - 0.75) * 0.3 * Math.sign(d); h[j] -= t; h[k] += t; moved += Math.abs(t); } } }
      if (this.left > 0) { let b = 0; for (let j = 1; j < h.length; j++) if (h[j] > h[b]) b = j; h[b] += dust; this.fix(this.left * this.vps / h.reduce((x, y) => x + y, 0)); }
      if (moved > 0.02) this.dirty = true;
      const P = this.geo.attributes.position; let pk = this.left > 0 && this.left < this.total * 0.02 ? this.peak() : null;
      for (let j = 0; j < h.length; j++) P.setY(j, h[j] > 0.02 ? h[j] : -0.12); if (pk) { const j = Math.round((pk.z - this.z0) / CELL) * nx + Math.round((pk.x - this.x0) / CELL); P.setY(j, Math.max(h[j], 0.35)); }
      P.needsUpdate = true; this.geo.computeVertexNormals();
    }
    this.s.forEach((s, k) => { let v = s.k; if (h) { s.y = this.height(s.x, s.z); if (s.y < 0.05) v = 0; s.y += s.dy; nq.setFromUnitVectors(UP, nv.set(this.height(s.x - 0.2, s.z) - this.height(s.x + 0.2, s.z), 0.4, this.height(s.x, s.z - 0.2) - this.height(s.x, s.z + 0.2)).normalize()); } else nq.setFromUnitVectors(UP, nv.set(s.nx || 0, 1, s.nz || 0).normalize()); pos.set(s.x, s.y, s.z); this.im.setMatrixAt(k, m4.compose(pos, q.setFromEuler(e.set(s.rx, s.ry, s.rz)).premultiply(nq), scl.setScalar(v))); }); this.im.instanceMatrix.needsUpdate = true;
  }
  save() { return this.single ? null : Array.from(this.h, (v) => Math.round(v * 50)); }
}

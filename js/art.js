'use strict';
// =============================== ПРИМИТИВЫ ===============================
function circle(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function rrect(g, x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fill(); }
function line(g, x1, y1, x2, y2, c, w) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }

// =============================== ОРУЖИЕ ===============================
// Рисует оружие: рукоять в (0,0), смотрит вдоль +x
function drawWeapon(ctx, id, s = 1) {
  const w = WPN(id); ctx.save(); ctx.scale(s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const c = w.color || '#cfd8e3', dark = '#2f343e', wood = '#8b5a2b';
  switch (w.shape) {
    case 'fist': circle(ctx, 3, 0, 4.5, '#22252c'); break;
    case 'knife': rect(ctx, -6, -2, 9, 4, wood); poly(ctx, [[3, -2.5], [16, -2.5], [21, 0], [16, 2.5], [3, 2.5]], c); break;
    case 'sword': rect(ctx, -7, -2, 8, 4, wood); rect(ctx, 0, -5, 3, 10, '#c9a227'); poly(ctx, [[3, -3], [30, -3], [36, 0], [30, 3], [3, 3]], c); line(ctx, 6, 0, 29, 0, '#fff', 1); break;
    case 'katana': rect(ctx, -9, -2, 10, 4, '#5a2a3a'); rect(ctx, 0, -4.5, 2.5, 9, '#c9a227'); poly(ctx, [[3, -2.5], [36, -7.5], [40, -6], [20, -0.5], [3, 2.5]], c); break;
    case 'claymore': rect(ctx, -10, -2.5, 10, 5, wood); rect(ctx, -1, -8, 4, 16, '#c9a227'); poly(ctx, [[3, -4], [40, -4], [47, 0], [40, 4], [3, 4]], c); line(ctx, 8, 0, 38, 0, '#fff', 1.5); break;
    case 'axe': rect(ctx, -8, -2, 30, 4, wood); poly(ctx, [[18, -16], [30, -12], [32, -2], [18, -2]], c); poly(ctx, [[18, 2], [32, 2], [30, 12], [18, 16]], c); break;
    case 'hammer': rect(ctx, -8, -2.5, 30, 5, wood); rrect(ctx, 16, -12, 16, 24, 3, c); rrect(ctx, 14, -14, 4, 28, 2, '#6b7480'); break;
    case 'spear': rect(ctx, -10, -1.8, 44, 3.6, wood); poly(ctx, [[34, -5], [49, 0], [34, 5]], c); break;
    case 'scythe': rect(ctx, -12, -1.8, 46, 3.6, wood); ctx.strokeStyle = c; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(32, -1); ctx.quadraticCurveTo(42, -20, 16, -30); ctx.stroke(); break;
    case 'chainsaw': rrect(ctx, -8, -6, 20, 12, 3, c); rrect(ctx, 10, -2.5, 22, 5, 2, '#9aa3ad'); for (let i = 0; i < 5; i++) poly(ctx, [[13 + i * 4, -2.5], [15 + i * 4, -5], [17 + i * 4, -2.5]], '#dfe6ee'); circle(ctx, -2, 0, 3, dark); break;
    case 'saber': rect(ctx, -8, -2.5, 12, 5, '#444'); rect(ctx, 4, -3.5, 3, 7, '#888'); ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 14; rrect(ctx, 7, -3, 32, 6, 3, c); ctx.restore(); rect(ctx, 9, -1, 28, 2, '#fff'); break;
    case 'whip': rect(ctx, -6, -2, 10, 4, wood); ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(4, 0); ctx.quadraticCurveTo(14, -10, 24, 0); ctx.quadraticCurveTo(34, 10, 44, 0); ctx.quadraticCurveTo(55, -9, 66, 0); ctx.stroke(); break;
    case 'pistol': rrect(ctx, -2, -7, 20, 7, 2, c); rrect(ctx, 0, -1, 6, 11, 2, dark); break;
    case 'revolver': rrect(ctx, -2, -7, 22, 7, 2, c); circle(ctx, 5, -2, 4.5, '#8d97a5'); rrect(ctx, 0, -1, 6, 11, 2, dark); break;
    case 'shotgun': rrect(ctx, -10, -6, 42, 6, 2, c); rrect(ctx, -15, -7, 10, 8, 2, wood); rrect(ctx, 2, 0, 5, 9, 2, wood); break;
    case 'sawed': rrect(ctx, -8, -6, 28, 7, 2, c); rrect(ctx, -15, -7, 9, 10, 2, wood); break;
    case 'smg': rrect(ctx, -4, -7, 22, 8, 2, c); rrect(ctx, 4, 1, 5, 11, 2, dark); rrect(ctx, 0, 1, 5, 8, 2, dark); break;
    case 'rifle': rrect(ctx, -8, -6, 40, 6, 2, c); rrect(ctx, -14, -5, 8, 6, 2, wood); poly(ctx, [[8, 0], [15, 0], [18, 12], [11, 12]], dark); rrect(ctx, 22, -9, 10, 3, 1, dark); break;
    case 'minigun': rrect(ctx, -10, -7, 14, 14, 2, dark); for (const y of [-4.5, 0, 4.5]) line(ctx, 4, y, 40, y, c, 3); rrect(ctx, 36, -7, 5, 14, 2, '#6b7480'); break;
    case 'sniper': rrect(ctx, -12, -4, 52, 5, 2, c); rrect(ctx, -17, -4, 8, 8, 2, wood); rrect(ctx, 8, -9, 14, 4, 2, dark); poly(ctx, [[38, -2.5], [53, 0], [38, 2.5]], c); rrect(ctx, -6, 1, 5, 9, 2, wood); break;
    case 'bow': ctx.strokeStyle = wood; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 16, -1.3, 1.3); ctx.stroke(); line(ctx, 16 * Math.cos(-1.3), 16 * Math.sin(-1.3), 16 * Math.cos(1.3), 16 * Math.sin(1.3), '#ddd', 1); line(ctx, -8, 0, 22, 0, dark, 2); poly(ctx, [[22, -2.5], [27, 0], [22, 2.5]], c); break;
    case 'crossbow': rrect(ctx, -10, -3, 38, 6, 2, wood); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(20, 0, 14, -1.2, 1.2); ctx.stroke(); line(ctx, 20 + 14 * Math.cos(-1.2), 14 * Math.sin(-1.2), 20 + 14 * Math.cos(1.2), 14 * Math.sin(1.2), '#ddd', 1); line(ctx, 4, 0, 34, 0, c, 2); break;
    case 'flamer': rrect(ctx, -12, -9, 12, 18, 3, '#c0392b'); rrect(ctx, -4, -5, 26, 10, 2, '#7f8c8d'); rrect(ctx, 20, -6, 10, 12, 2, dark); circle(ctx, -6, -12, 4, '#ff8c2a'); break;
    case 'laser': rrect(ctx, -6, -6, 26, 12, 3, '#2c3e50'); rrect(ctx, 14, -7, 12, 14, 2, c); for (const x of [0, 5, 10]) line(ctx, x, -6, x, 6, '#1a2430', 2); circle(ctx, 28, 0, 3, '#fff'); break;
    case 'plasma': rrect(ctx, -6, -8, 30, 16, 3, '#27ae60'); circle(ctx, 8, 0, 5, '#c8ffb0'); rrect(ctx, 22, -4, 12, 8, 2, dark); rrect(ctx, 0, 8, 6, 8, 2, dark); break;
    case 'launcher': rrect(ctx, -8, -8, 44, 16, 6, '#34495e'); circle(ctx, 36, 0, 6, '#111'); rrect(ctx, 6, 8, 6, 8, 2, dark); break;
    case 'rpg': rrect(ctx, -10, -6, 46, 12, 4, c); poly(ctx, [[36, -8], [53, 0], [36, 8]], '#c0392b'); rrect(ctx, -4, 6, 6, 10, 2, wood); break;
    case 'grenade': circle(ctx, 0, 0, 8, c); rect(ctx, -3, -13, 6, 5, '#888'); rect(ctx, 3, -12, 7, 3, '#666'); break;
    case 'dynamite': rect(ctx, -9, -12, 6, 22, '#c0392b'); rect(ctx, -2, -13, 6, 24, '#e74c3c'); rect(ctx, 5, -12, 6, 22, '#c0392b'); rect(ctx, -10, -3, 22, 3, '#222'); ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1, -13); ctx.quadraticCurveTo(6, -22, 12, -18); ctx.stroke(); circle(ctx, 13, -18, 2.5, '#ffd93d'); break;
    case 'molotov': poly(ctx, [[-3, -14], [3, -14], [3, -4], [7, 0], [7, 14], [-7, 14], [-7, -4], [-3, -4]], 'rgba(180,220,255,0.55)'); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.stroke(); circle(ctx, 0, -18, 5, '#ff8c2a'); circle(ctx, 0, -20, 2.5, '#ffe066'); break;
  }
  ctx.restore();
}
function weaponIcon(id, size = 40) {
  const c = document.createElement('canvas'); c.width = c.height = size * 2; const g = c.getContext('2d');
  g.scale(2, 2); g.translate(size * 0.38, size * 0.5); drawWeapon(g, id, size / 62);
  return c;
}

// =============================== БЛОКИ ===============================
function paintTile(g, id, x, y, top) {
  const d = BLOCKS[id - 1]; g.save(); g.translate(x, y); const S = TILE;
  const base = c => { rect(g, 0, 0, S, S, c); rect(g, 0, S - 2, S, 2, 'rgba(0,0,0,0.16)'); rect(g, S - 2, 0, 2, S, 'rgba(0,0,0,0.16)'); rect(g, 0, 0, S, 2, 'rgba(255,255,255,0.10)'); };
  const speck = (c, n, seed) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = hash2(i * 7 + seed, id * 13), b = hash2(i * 11 + seed, id * 17); g.fillRect(2 + a * (S - 8), 2 + b * (S - 8), 2 + (a * 2 | 0), 2 + (b * 2 | 0)); } };
  switch (d.key) {
    case 'dirt': base('#7a5230'); speck('#66432a', 8, 1); if (top) rect(g, 0, 0, S, 3, '#8f6238'); break;
    case 'grass': base('#7a5230'); speck('#66432a', 8, 1); if (top) { rect(g, 0, 0, S, 9, '#5fb84a'); rect(g, 0, 0, S, 3, '#7fd35f'); g.fillStyle = '#4a9a3a'; for (let i = 0; i < 4; i++) g.fillRect(i * 8 + 3, 9, 2, 3); } else rect(g, 0, 0, S, 3, '#5a8a3a'); break;
    case 'stone': base('#8a8f98'); rect(g, 4, 6, 10, 6, '#767b85'); rect(g, 18, 18, 10, 5, '#767b85'); rect(g, 20, 4, 8, 4, '#9aa0aa'); rect(g, 4, 22, 8, 4, '#9aa0aa'); break;
    case 'brick': base('#b04a3e'); g.fillStyle = '#d9c7b8'; for (const yy of [0, 10, 21, 31]) g.fillRect(0, yy, S, 1.5); g.fillRect(15, 0, 1.5, 10); g.fillRect(7, 10, 1.5, 11); g.fillRect(23, 10, 1.5, 11); g.fillRect(15, 21, 1.5, 10); break;
    case 'metal': base('#98a4b2'); rect(g, 3, 3, S - 6, S - 6, '#b4bfca'); rect(g, 3, 3, S - 6, 4, '#7c8895'); g.fillStyle = '#55606e'; for (const [px, py] of [[6, 6], [26, 6], [6, 26], [26, 26]]) { g.beginPath(); g.arc(px, py, 2, 0, TAU); g.fill(); } break;
    case 'ice': rect(g, 0, 0, S, S, 'rgba(170,230,255,0.88)'); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(6, 22); g.lineTo(22, 6); g.moveTo(14, 28); g.lineTo(28, 14); g.stroke(); g.strokeStyle = 'rgba(120,200,255,0.8)'; g.strokeRect(1, 1, S - 2, S - 2); break;
    case 'sand': base('#e8d48a'); speck('#d4bd6c', 10, 3); break;
    case 'wood': base('#a9743f'); g.fillStyle = '#8a5a2e'; g.fillRect(0, 10, S, 2); g.fillRect(0, 22, S, 2); rect(g, 0, 0, S, 2, '#bd854c'); rect(g, 0, 12, S, 2, '#bd854c'); rect(g, 0, 24, S, 2, '#bd854c'); rect(g, 9, 0, 2, 10, '#8a5a2e'); rect(g, 22, 12, 2, 10, '#8a5a2e'); break;
    case 'glass': rect(g, 0, 0, S, S, 'rgba(190,235,255,0.32)'); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2; g.strokeRect(1, 1, S - 2, S - 2); g.beginPath(); g.moveTo(8, 24); g.lineTo(24, 8); g.stroke(); break;
    case 'concrete': base('#b4b4ac'); speck('#9c9c95', 12, 5); break;
    case 'platform': rect(g, 0, 0, S, 8, '#c98a4b'); rect(g, 0, 0, S, 2, '#e0a366'); rect(g, 0, 6, S, 2, '#8f5a2b'); rect(g, 4, 8, 3, 5, '#8f5a2b'); rect(g, 25, 8, 3, 5, '#8f5a2b'); break;
    case 'gold': base('#f4c542'); rect(g, 4, 4, S - 8, S - 8, '#ffe27a'); rect(g, 4, 4, S - 8, 4, '#c9961e'); rect(g, 4, S - 8, S - 8, 4, '#c9961e'); rect(g, 8, 8, 5, 5, '#fff6c0'); break;
    case 'diamond': base('#6fe3e8'); poly(g, [[16, 2], [29, 16], [16, 30], [3, 16]], '#8ff0f3'); poly(g, [[16, 2], [29, 16], [16, 16]], '#c4fbfc'); poly(g, [[16, 30], [3, 16], [16, 16]], '#4cc9cf'); break;
    case 'obsidian': base('#221a3a'); rect(g, 5, 6, 8, 3, '#3b2d66'); rect(g, 18, 20, 9, 3, '#3b2d66'); rect(g, 22, 8, 3, 3, '#6a4fc4'); break;
    case 'lab': base('#2b3a55'); rect(g, 3, 3, S - 6, S - 6, '#38496a'); rect(g, 3, 14, S - 6, 2, '#25314a'); rect(g, 3, 19, S - 6, 3, '#39e6ff'); break;
    case 'checker': rect(g, 0, 0, S, S, '#e6e6e6'); rect(g, 0, 0, 16, 16, '#3a3a44'); rect(g, 16, 16, 16, 16, '#3a3a44'); break;
    case 'hedge': rect(g, 3, 0, 5, S, '#6b4a2b'); rect(g, 14, 0, 5, S, '#6b4a2b'); rect(g, 25, 0, 5, S, '#6b4a2b'); rect(g, 0, 6, S, 4, '#8a5f36'); rect(g, 0, 22, S, 4, '#8a5f36'); break;
    case 'lantern': rect(g, 14, 12, 4, 20, '#4a4f58'); rect(g, 11, 12, 10, 3, '#2f343e'); rrect(g, 10, 0, 12, 13, 3, '#ffe08a'); rect(g, 12, 0, 8, 3, '#2f343e'); break;
    case 'bush': circle(g, 9, 25, 8, '#3f9a3a'); circle(g, 23, 26, 8, '#4caf50'); circle(g, 16, 17, 9, '#5fbf58'); circle(g, 13, 15, 3, '#7fd35f'); break;
    case 'flower': g.strokeStyle = '#3f9a3a'; g.lineWidth = 2; for (const [a, b] of [[8, 20], [20, 24], [26, 18], [14, 27]]) { g.beginPath(); g.moveTo(a, 32); g.lineTo(a, b); g.stroke(); } circle(g, 8, 19, 3.5, '#ff7ab8'); circle(g, 20, 23, 3.5, '#ffd93d'); circle(g, 26, 17, 3, '#fff'); circle(g, 14, 26, 3, '#c86bfa'); break;
    case 'torch': rect(g, 14, 14, 4, 18, '#6b4a2b'); rect(g, 12, 14, 8, 4, '#444'); break;
    case 'spikes': rect(g, 0, 26, S, 6, '#55606e'); rect(g, 0, 26, S, 2, '#7d8794'); break;
    case 'thorns': g.strokeStyle = '#4a3a22'; g.lineWidth = 3; g.beginPath(); g.moveTo(2, 30); g.lineTo(30, 4); g.moveTo(12, 20); g.lineTo(20, 26); g.moveTo(20, 12); g.lineTo(10, 10); g.stroke(); for (const [a, b] of [[8, 22], [16, 14], [24, 7], [15, 24], [12, 9]]) poly(g, [[a - 3, b + 3], [a, b - 6], [a + 3, b + 3]], '#2d5a1e'); break;
    case 'laser': rrect(g, 6, 18, 20, 14, 3, '#2c3e50'); rrect(g, 10, 14, 12, 6, 2, '#ff3355'); break;
    case 'flamer': rrect(g, 5, 20, 22, 12, 3, '#55606e'); rrect(g, 10, 14, 12, 8, 2, '#ff8c2a'); break;
    case 'tesla': rect(g, 6, 26, 20, 6, '#55606e'); rect(g, 13, 12, 6, 14, '#7d8794'); break;
    case 'turret': rect(g, 4, 24, 24, 8, '#3a414d'); break;
    case 'dart': rect(g, 0, 0, S, S, '#7a6248'); rect(g, 3, 3, S - 6, S - 6, '#5c4834'); circle(g, 16, 16, 6, '#1a1410'); break;
    case 'boulder': rect(g, 0, 0, S, S, '#2b2f38'); circle(g, 10, 26, 5, '#5a5f6a'); circle(g, 20, 28, 6, '#5a5f6a'); circle(g, 25, 24, 4, '#5a5f6a'); break;
    case 'crusher': rect(g, 0, 0, S, 14, '#7d8794'); rect(g, 3, 3, S - 6, 5, '#a4adb8'); rect(g, 0, 12, S, 2, '#55606e'); break;
    case 'finish': rect(g, 2, 0, 3, S, '#444'); break;
    case 'checkpoint': rect(g, 6, 2, 3, 30, '#8d97a5'); rect(g, 2, 29, 11, 3, '#55606e'); break;
    case 'spawn1': case 'spawn2': circle(g, 16, 16, 13, 'rgba(255,255,255,0.12)'); g.strokeStyle = d.key === 'spawn1' ? '#4da3ff' : '#ff5c5c'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 13, 0, TAU); g.stroke(); g.fillStyle = g.strokeStyle; g.font = 'bold 17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(d.key === 'spawn1' ? '1' : '2', 16, 17); break;
    case 'crate': rect(g, 2, 2, 28, 28, '#a9743f'); g.strokeStyle = '#6e4720'; g.lineWidth = 2; g.strokeRect(3, 3, 26, 26); g.beginPath(); g.moveTo(3, 3); g.lineTo(29, 29); g.moveTo(29, 3); g.lineTo(3, 29); g.stroke(); g.fillStyle = '#ffe9a8'; g.font = 'bold 17px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 16, 17); break;
    case 'medkit': rrect(g, 3, 6, 26, 22, 4, '#f4f6f8'); rect(g, 13, 10, 6, 14, '#e5533d'); rect(g, 9, 14, 14, 6, '#e5533d'); break;
    case 'trampoline': rect(g, 2, 24, 28, 8, '#8d97a5'); g.strokeStyle = '#55606e'; g.lineWidth = 2; g.beginPath(); for (const x of [7, 16, 25]) { g.moveTo(x, 18); g.lineTo(x - 2, 24); g.moveTo(x, 18); g.lineTo(x + 2, 24); } g.stroke(); break;
    case 'conveyor': rect(g, 0, 10, S, 12, '#3a414d'); break;
    case 'button': rect(g, 2, 26, 28, 6, '#3a414d'); break;
    case 'lever': rect(g, 6, 26, 20, 6, '#3a414d'); break;
  }
  g.restore();
}

const NOBASE = { saw: 1, lava: 1, acid: 1, gas: 1, mine: 1, spikeball: 1, portal: 1, key: 1, door: 1, phantom: 1 };
const TileCache = new Map();
function tileSprite(id, rot, top) {
  const key = id + '_' + (rot || 0) + '_' + (top ? 1 : 0); let c = TileCache.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = TILE * 2;
  const g = c.getContext('2d'); g.scale(2, 2);
  if (rot) { g.translate(16, 16); g.rotate(rot * Math.PI / 2); g.translate(-16, -16); }
  paintTile(g, id, 0, 0, top); TileCache.set(key, c); return c;
}

// Динамическая (анимированная) часть блока. tx,ty — клетка; s — состояние; rot — поворот
function paintDyn(ctx, d, tx, ty, p, s, t, rot, world) {
  ctx.save(); ctx.translate(tx * TILE + 16, ty * TILE + 16);
  if (rot && d.rotatable) ctx.rotate(rot * Math.PI / 2);
  const k = d.key;
  const pm = key => { if (world) return world.param(tx, ty, key); const q = d.params.find(a => a.key === key); return (p && p[key] !== undefined) ? p[key] : (q ? q.def : 0); };
  switch (k) {
    case 'spikes': { const e = s ? s.ext : 1; if (e > 0.02) { ctx.fillStyle = '#cfd6e0'; ctx.strokeStyle = '#7d8794'; ctx.lineWidth = 1; for (let i = 0; i < 3; i++) { const x = -13 + i * 11; ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x + 5.5, 10 - 24 * e); ctx.lineTo(x + 11, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); } } break; }
    case 'saw': { ctx.rotate(t * 7); ctx.fillStyle = '#cfd6e0'; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); ctx.lineTo(Math.cos(a + 0.25) * 15, Math.sin(a + 0.25) * 15); ctx.lineTo(Math.cos(a + 0.5) * 12, Math.sin(a + 0.5) * 12); ctx.fill(); } circle(ctx, 0, 0, 12, '#aab2be'); circle(ctx, 0, 0, 4, '#55606e'); break; }
    case 'lava': { const w1 = Math.sin(t * 2) * 2; ctx.shadowColor = '#ff6a1a'; ctx.shadowBlur = 10; rect(ctx, -16, -16, 32, 32, '#ff6a1a'); ctx.shadowBlur = 0; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(-16, -10 + w1); for (let x = -16; x <= 16; x += 8) ctx.quadraticCurveTo(x + 2, -14 + w1, x + 4, -10 + w1), ctx.quadraticCurveTo(x + 6, -6 + w1, x + 8, -10 + w1); ctx.lineTo(16, 16); ctx.lineTo(-16, 16); ctx.fill(); for (let i = 0; i < 3; i++) { const ph = (t * 0.7 + i * 0.37) % 1; circle(ctx, -10 + i * 10, 8 - ph * 14, 2 + Math.sin(ph * Math.PI) * 2, `rgba(255,230,120,${0.8 - ph})`); } break; }
    case 'acid': { const w1 = Math.sin(t * 1.7 + 1) * 2; rect(ctx, -16, -16, 32, 32, '#5ed321'); ctx.fillStyle = '#9dff5c'; ctx.beginPath(); ctx.moveTo(-16, -10 + w1); for (let x = -16; x <= 16; x += 8) ctx.quadraticCurveTo(x + 4, -15 + w1, x + 8, -10 + w1); ctx.lineTo(16, 16); ctx.lineTo(-16, 16); ctx.fill(); for (let i = 0; i < 3; i++) { const ph = (t * 0.5 + i * 0.41) % 1; circle(ctx, -8 + i * 9, 9 - ph * 12, 1.5 + Math.sin(ph * Math.PI) * 2, `rgba(255,255,255,${0.6 - ph * 0.6})`); } break; }
    case 'laser': { if (s && s.on) { const len = s.len || 0; ctx.shadowColor = '#ff3355'; ctx.shadowBlur = 16; rect(ctx, -6, -14 - len, 12, len + 2, 'rgba(255,51,85,0.35)'); rect(ctx, -2, -14 - len, 4, len + 2, '#ff3355'); rect(ctx, -0.8, -14 - len, 1.6, len + 2, '#fff'); ctx.shadowBlur = 0; } else { circle(ctx, 0, -3, 2, 'rgba(255,51,85,0.4)'); } break; }
    case 'flamer': { if (s && s.on) { const len = s.len || 0; for (let i = 0; i < 16; i++) { const ph = ((t * 2.2 + i / 16) % 1), y = -14 - ph * len; const r = 4 + ph * 9; const col = ph < 0.4 ? '#ffe066' : ph < 0.7 ? '#ff8c2a' : 'rgba(229,83,61,' + (1 - ph) + ')'; ctx.globalAlpha = 0.85 - ph * 0.6; circle(ctx, Math.sin(i * 3.1 + t * 9) * (2 + ph * 4), y, r, col); } ctx.globalAlpha = 1; } circle(ctx, 0, -4, 3, '#ffd27a'); break; }
    case 'tesla': { const r = pm('radius') * TILE; ctx.strokeStyle = 'rgba(106,217,255,0.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.shadowColor = '#6ad9ff'; ctx.shadowBlur = 14; circle(ctx, 0, -6, 6, '#6ad9ff'); ctx.shadowBlur = 0; ctx.strokeStyle = '#dffaff'; ctx.lineWidth = 1.5; const fr = Math.floor(t * 12); for (let j = 0; j < 3; j++) { const a = hash2(fr, j) * TAU, L = r * (0.6 + hash2(fr + 7, j) * 0.4); ctx.beginPath(); ctx.moveTo(0, -6); for (let i = 1; i <= 4; i++) ctx.lineTo(Math.cos(a) * L * i / 4 + (hash2(fr + i, j * 5) - 0.5) * 14, Math.sin(a) * L * i / 4 - 6 + (hash2(fr + i, j * 9) - 0.5) * 14); ctx.stroke(); } break; }
    case 'turret': { ctx.rotate(s ? s.aim : 0); circle(ctx, 0, -6, 7, '#55606e'); rect(ctx, 0, -9, 20, 6, '#1f242c'); circle(ctx, 0, -6, 3, '#e5533d'); break; }
    case 'dart': { if (s && s.flash > 0) { ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-4, -3); ctx.lineTo(-4, 3); ctx.fill(); } break; }
    case 'mine': { if (s && s.gone > t) break; circle(ctx, 0, 7, 10, '#2b2f38'); circle(ctx, 0, 7, 6, '#e5533d'); ctx.strokeStyle = '#55606e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(12, 2); ctx.stroke(); if (Math.sin(t * 6) > 0) { ctx.shadowColor = '#ffdd55'; ctx.shadowBlur = 8; circle(ctx, 0, 3, 2.5, '#ffdd55'); } break; }
    case 'gas': { for (let i = 0; i < 6; i++) { const a = t * 0.6 + i; circle(ctx, Math.sin(a) * 9, Math.cos(a * 1.3) * 9, 7 + Math.sin(a * 2) * 2, 'rgba(155,232,106,0.22)'); } break; }
    case 'crusher': { const e = s ? s.ext : 0; if (e > 0.01) { rect(ctx, -4, 10, 8, e * TILE, '#55606e'); const hy = 10 + e * TILE; rect(ctx, -14, hy, 28, 9, '#3a414d'); ctx.fillStyle = '#cfd6e0'; for (let i = 0; i < 4; i++) poly(ctx, [[-14 + i * 7, hy + 9], [-10.5 + i * 7, hy + 15], [-7 + i * 7, hy + 9]], '#cfd6e0'); } break; }
    case 'spikeball': { ctx.rotate(t * 1.5); ctx.fillStyle = '#cfd6e0'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a - 0.3) * 8, Math.sin(a - 0.3) * 8); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.lineTo(Math.cos(a + 0.3) * 8, Math.sin(a + 0.3) * 8); ctx.fill(); } circle(ctx, 0, 0, 9, '#aab2be'); circle(ctx, 0, 0, 3, '#55606e'); break; }
    case 'key': { if (s && s.gone > t) break; const col = KEY_COLORS[(pm('key') | 0) - 1] || KEY_COLORS[0]; ctx.translate(0, Math.sin(t * 3) * 3); ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-5, 0, 5, 0, TAU); ctx.stroke(); rect(ctx, 0, -1.5, 13, 3, col); rect(ctx, 8, 0, 2.5, 4, col); rect(ctx, 12, 0, 2.5, 5, col); break; }
    case 'door': { const open = s && s.open; const chn = pm('channel') | 0, kk = pm('key') | 0; const col = open ? '#3a414d' : (chn > 0 ? CH_COLORS[chn] : (kk > 0 ? KEY_COLORS[kk - 1] : '#8d97a5')); if (open) { rect(ctx, -16, -16, 4, 32, '#2f343e'); rect(ctx, 12, -16, 4, 32, '#2f343e'); rect(ctx, -16, -16, 32, 3, '#2f343e'); } else { rect(ctx, -14, -16, 28, 32, col); rect(ctx, -11, -13, 22, 26, shade(col, -0.3)); rect(ctx, -11, -13, 22, 3, shade(col, 0.3)); circle(ctx, 7, 0, 2.5, '#1a1a1a'); if (chn > 0) { ctx.fillStyle = '#111'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(chn, 0, 1); } if (s && s.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.8, s.flash * 6)})`; ctx.fillRect(-14, -16, 28, 32); } } break; }
    case 'phantom': { if (s && s.gone > t) break; const col = KEY_COLORS[(pm('key') | 0) - 1] || KEY_COLORS[0]; rect(ctx, -15, -15, 30, 30, rgba(col, 0.35)); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(-14, -14, 28, 28); ctx.setLineDash([]); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-3, 0, 3.5, 0, TAU); ctx.moveTo(0, 0); ctx.lineTo(8, 0); ctx.moveTo(5, 0); ctx.lineTo(5, 3); ctx.stroke(); break; }
    case 'finish': { ctx.shadowColor = '#ffd93d'; ctx.shadowBlur = 16; ctx.fillStyle = '#ffd93d'; ctx.beginPath(); ctx.moveTo(5, 2); for (let i = 0; i <= 6; i++) ctx.lineTo(5 + i * 3.5, 2 + Math.sin(t * 6 + i) * 1.5); ctx.lineTo(26, 9); for (let i = 6; i >= 0; i--) ctx.lineTo(5 + i * 3.5, 16 + Math.sin(t * 6 + i + 1) * 1.5); ctx.lineTo(5, 16); ctx.fill(); ctx.shadowBlur = 0; circle(ctx, 16, 9, 4, '#e5533d'); break; }
    case 'checkpoint': { const on = s && s.active; const col = on ? '#4cd964' : '#8d97a5'; if (on) { ctx.shadowColor = col; ctx.shadowBlur = 14; } poly(ctx, [[9, 3], [24, 8 + Math.sin(t * 5) * 1.5], [9, 13]], col); circle(ctx, 7.5, 3, 2.5, col); break; }
    case 'crate': { if (s && s.gone > t) break; ctx.translate(0, Math.sin(t * 2.5) * 1.5); ctx.shadowColor = '#ffe9a8'; ctx.shadowBlur = 10 + Math.sin(t * 4) * 5; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; ctx.strokeRect(-14, -14, 28, 28); break; }
    case 'medkit': { if (s && s.gone > t) break; ctx.translate(0, Math.sin(t * 3 + 1) * 2); rrect(ctx, 3, 6, 26, 22, 4, '#f4f6f8'); rect(ctx, 13, 10, 6, 14, '#e5533d'); rect(ctx, 9, 14, 14, 6, '#e5533d'); ctx.shadowColor = '#fff'; ctx.shadowBlur = 8; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.strokeRect(-13, -13, 26, 26); break; }
    case 'trampoline': { const sq = s && s.squash > 0 ? Math.sin(s.squash / 0.25 * Math.PI) * 6 : 0; ctx.shadowColor = '#ff5c8a'; ctx.shadowBlur = 6; rrect(ctx, 1, 14 + sq, 30, 6, 3, '#ff5c8a'); rect(ctx, 3, 15 + sq, 26, 2, '#ffa3bf'); break; }
    case 'conveyor': { const sp = pm('speed'); const dir = rot & 2 ? -1 : 1; const off = ((t * sp * dir) % 8 + 8) % 8; ctx.fillStyle = '#8d97a5'; for (let x = -16 + off; x < 16; x += 8) ctx.fillRect(x, 12, 4, 8); ctx.fillStyle = '#cfd6e0'; for (let x = -12 + off; x < 16; x += 16) { ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x + 4 * dir, 16); ctx.lineTo(x, 18); ctx.fill(); } break; }
    case 'portal': { const col = PAIR_COLORS[((pm('pair') | 0) - 1) % 4] || PAIR_COLORS[0]; ctx.shadowColor = col; ctx.shadowBlur = 16; for (let i = 0; i < 3; i++) { ctx.strokeStyle = i === 1 ? '#fff' : col; ctx.lineWidth = 3 - i * 0.6; ctx.beginPath(); ctx.ellipse(0, 2, 8 + i * 3, 14 + i * 1.5, Math.sin(t * 1.5 + i) * 0.15, t * (1 + i * 0.4), t * (1 + i * 0.4) + Math.PI * 1.4); ctx.stroke(); } ctx.shadowBlur = 0; ctx.fillStyle = rgba(col, 0.2); ctx.beginPath(); ctx.ellipse(0, 2, 12, 18, 0, 0, TAU); ctx.fill(); break; }
    case 'button': { const pr = s && s.pressed; const col = CH_COLORS[(pm('channel') | 0) % 9] || CH_COLORS[1]; rrect(ctx, -11, pr ? 22 : 18, 22, 6, 2, col); if (pr) rect(ctx, -11, 18, 22, 4, '#3a414d'); break; }
    case 'lever': { const on = s && s.on; ctx.rotate(on ? 0.7 : -0.7); rect(ctx, -2, -17, 4, 19, '#8d97a5'); circle(ctx, 0, -17, 4.5, on ? '#4cd964' : '#e5533d'); break; }
    case 'torch': { const f = Math.sin(t * 13 + tx) * 1.5; ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 14; circle(ctx, 16 - 16, 9 + f * 0.3, 5, '#ff8c2a'); circle(ctx, 16 - 16, 7 + f, 3, '#ffe066'); break; }
    case 'lantern': { ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 10 + Math.sin(t * 2 + tx) * 3; circle(ctx, 0, -10, 4, '#fff6c0'); break; }
  }
  ctx.restore();
}
// Иконка блока для палитры редактора
function blockIcon(id, size = 32) {
  const c = document.createElement('canvas'); c.width = c.height = size * 2; const g = c.getContext('2d'); g.scale(2, 2);
  const d = BLOCKS[id - 1], p = defProps(id);
  if (!NOBASE[d.key]) g.drawImage(tileSprite(id, 0, true), 0, 0, size, size);
  if (d.anim) {
    const s = { ext: 1, on: true, len: 14, gone: 0, aim: -0.6, flash: 0, open: false, active: false, pressed: false, squash: 0 };
    paintDyn(g, d, 0, 0, p, s, 0.4, 0, null);
  }
  return c;
}

// =============================== ФОН ===============================
function drawTheme(ctx, W, H, th, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (th.stars) { ctx.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const sx = ((hash2(i, 7) * 2400 - cam.x * 0.04) % W + W) % W, sy = hash2(i, 13) * H * 0.7 - cam.y * 0.02; ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t * (1 + hash2(i, 3) * 2) + i)); ctx.fillRect(sx, sy, 2, 2); } ctx.globalAlpha = 1; }
  const sx = W * 0.78 - cam.x * 0.02, sy = H * 0.2 - cam.y * 0.02;
  ctx.save(); ctx.shadowColor = th.sun; ctx.shadowBlur = 70; ctx.fillStyle = th.sun; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, TAU); ctx.fill(); ctx.restore();
  for (let l = 0; l < 2; l++) {
    const par = 0.12 + l * 0.14, base = H * (0.6 + l * 0.14) - cam.y * par * 0.3, off = cam.x * par;
    ctx.fillStyle = th.hills[l]; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 20) { const wx = x + off; ctx.lineTo(x, base - (Math.sin(wx * 0.004 + l * 2) * 60 + Math.sin(wx * 0.011 + l) * 25)); }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
}

// =============================== МИНИ-КАРТА ===============================
function mapThumb(map, maxW = 190) {
  const sc = Math.min(3, maxW / map.w), c = document.createElement('canvas');
  c.width = Math.ceil(map.w * sc * 2); c.height = Math.ceil(map.h * sc * 2);
  const g = c.getContext('2d'); g.scale(2, 2);
  const th = themeById(map.theme); const gr = g.createLinearGradient(0, 0, 0, map.h * sc); gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, map.w * sc, map.h * sc);
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { const id = map.grid[y * map.w + x]; if (!id) continue; g.fillStyle = BLOCKS[id - 1].color; g.fillRect(x * sc, y * sc, Math.ceil(sc), Math.ceil(sc)); }
  return c;
}

// Отрисовка видимого участка клеток
function renderTiles(ctx, world, x0, y0, x1, y1, t) {
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const id = world.grid[ty * world.w + tx]; if (!id) continue;
    const d = BLOCKS[id - 1], p = world.props[tx + ',' + ty], rot = (p && p.rot) || 0, s = world.st[tx + ',' + ty];
    if (s && s.gone > t) continue;
    const px = tx * TILE, py = ty * TILE;
    if (d.anim) {
      if (!NOBASE[d.key]) ctx.drawImage(tileSprite(id, rot, true), px, py, TILE, TILE);
      paintDyn(ctx, d, tx, ty, p, s, t, rot, world);
    } else {
      const above = ty > 0 && world.grid[(ty - 1) * world.w + tx] && BLOCKS[world.grid[(ty - 1) * world.w + tx] - 1].solid;
      ctx.drawImage(tileSprite(id, rot, !above), px, py, TILE, TILE);
    }
    if (s && s.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, s.flash * 5)})`; ctx.fillRect(px, py, TILE, TILE); }
  }
}

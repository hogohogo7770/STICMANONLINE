'use strict';
// =============================== СКИНЫ ===============================
const EYES = [{ v: 'dots', n: 'Точки' }, { v: 'angry', n: 'Злые' }, { v: 'happy', n: 'Весёлые' }, { v: 'visor', n: 'Визор' }, { v: 'glow', n: 'Свечение' }, { v: 'sleepy', n: 'Сонные' }];
const HEADS = [{ v: 'round', n: 'Круг' }, { v: 'square', n: 'Квадрат' }, { v: 'hex', n: 'Шестиугольник' }];
const HATS = [{ v: 'none', n: 'Без шляпы' }, { v: 'cap', n: 'Кепка' }, { v: 'tophat', n: 'Цилиндр' }, { v: 'crown', n: 'Корона' }, { v: 'horns', n: 'Рога' }, { v: 'headphones', n: 'Наушники' }, { v: 'halo', n: 'Нимб' }, { v: 'ninja', n: 'Банда ниндзя' }, { v: 'helmet', n: 'Шлем' }, { v: 'mohawk', n: 'Ирокез' }, { v: 'antenna', n: 'Антенна' }, { v: 'cowboy', n: 'Ковбойка' }];
const ACCS = [{ v: 'none', n: 'Без аксессуара' }, { v: 'cape', n: 'Плащ' }, { v: 'scarf', n: 'Шарф' }, { v: 'wings', n: 'Крылья' }, { v: 'tail', n: 'Хвост' }, { v: 'jetpack', n: 'Реактивный ранец' }];
const TRAILS = [{ v: 'none', n: 'Нет' }, { v: 'spark', n: 'Искры' }, { v: 'rainbow', n: 'Радуга' }, { v: 'smoke', n: 'Дым' }];
const PRESET_SKINS = [
  { id: 'p1', preset: true, name: 'Классик', body: '#1b1b1f', head: '#1b1b1f', headShape: 'round', thickness: 3.5, headSize: 1, eyes: 'dots', eyeColor: '#ffffff', hat: 'none', hatColor: '#e5533d', acc: 'none', accColor: '#e5533d', glow: '#4da3ff', glowI: 0.5, trail: 'none' },
  { id: 'p2', preset: true, name: 'Неон', body: '#19e3ff', head: '#19e3ff', headShape: 'round', thickness: 3.5, headSize: 1, eyes: 'visor', eyeColor: '#ffffff', hat: 'none', hatColor: '#e5533d', acc: 'scarf', accColor: '#ff3d6e', glow: '#19e3ff', glowI: 0.7, trail: 'spark' },
  { id: 'p3', preset: true, name: 'Рыцарь', body: '#8d97a5', head: '#2a2f3a', headShape: 'round', thickness: 4.5, headSize: 1, eyes: 'angry', eyeColor: '#ffe066', hat: 'helmet', hatColor: '#b9c2cc', acc: 'cape', accColor: '#c0392b', glow: '#b9c2cc', glowI: 0.3, trail: 'none' },
  { id: 'p4', preset: true, name: 'Ниндзя', body: '#22222c', head: '#22222c', headShape: 'round', thickness: 3.5, headSize: 1, eyes: 'glow', eyeColor: '#ffe066', hat: 'ninja', hatColor: '#e5533d', acc: 'scarf', accColor: '#e5533d', glow: '#e5533d', glowI: 0.4, trail: 'smoke' },
  { id: 'p5', preset: true, name: 'Королева', body: '#f5f5fa', head: '#f5f5fa', headShape: 'hex', thickness: 3.2, headSize: 1, eyes: 'happy', eyeColor: '#222', hat: 'crown', hatColor: '#f4c542', acc: 'cape', accColor: '#c86bfa', glow: '#c86bfa', glowI: 0.4, trail: 'none' },
  { id: 'p6', preset: true, name: 'Демон', body: '#8b1a1a', head: '#8b1a1a', headShape: 'square', thickness: 4.2, headSize: 1.1, eyes: 'glow', eyeColor: '#ff3d3d', hat: 'horns', hatColor: '#ffdd55', acc: 'wings', accColor: '#2a0a0a', glow: '#ff3d3d', glowI: 0.5, trail: 'rainbow' },
  { id: 'p7', preset: true, name: 'Робот', body: '#4df3ff', head: '#4df3ff', headShape: 'square', thickness: 4, headSize: 1, eyes: 'visor', eyeColor: '#111', hat: 'antenna', hatColor: '#ff5c8a', acc: 'jetpack', accColor: '#9aa5b1', glow: '#4df3ff', glowI: 0.5, trail: 'smoke' },
];
const SkinStore = {
  list() { return PRESET_SKINS.concat(Store.get('skins', [])); },
  get(id) { return this.list().find(s => s.id === id) || PRESET_SKINS[0]; },
  save(skin) {
    const user = Store.get('skins', []); const i = user.findIndex(s => s.id === skin.id);
    if (i >= 0) user[i] = skin; else user.push(skin); Store.set('skins', user);
  },
  remove(id) { Store.set('skins', Store.get('skins', []).filter(s => s.id !== id)); },
};

// Двухкостная инверсная кинематика: возвращает сустав и (возможно, подтянутый) конец
function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy); const m = l1 + l2 - 0.01;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; bx = ax + dx; by = ay + dy; }
  if (d < 0.001) d = 0.001;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d, uy = dy / d;
  return { x: ax + ux * a - uy * h * bend, y: ay + uy * a + ux * h * bend, ex: bx, ey: by };
}
function normSkin(s) {
  return Object.assign({ name: 'Стикмен', body: '#1b1b1f', head: '', headShape: 'round', thickness: 3.5, headSize: 1, eyes: 'dots', eyeColor: '#ffffff', hat: 'none', hatColor: '#e5533d', acc: 'none', accColor: '#e5533d', glow: '#4da3ff', glowI: 0, trail: 'none' }, s);
}
function hslHex(h, s, l) { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); }
function randomSkin() {
  const hue = () => hslHex(randi(0, 360), randi(60, 100), randi(45, 65));
  return normSkin({ name: 'Стикмен ' + randi(10, 99), body: hue(), head: Math.random() < 0.5 ? hue() : '', headShape: pick(HEADS).v, thickness: rand(2.5, 6), headSize: rand(0.8, 1.35), eyes: pick(EYES).v, eyeColor: pick(['#ffffff', '#ffe066', '#ff3d3d', '#111111', '#4df3ff']), hat: pick(HATS).v, hatColor: hue(), acc: pick(ACCS).v, accColor: hue(), glow: hue(), glowI: Math.random() < 0.6 ? rand(0.3, 0.9) : 0, trail: Math.random() < 0.5 ? pick(TRAILS).v : 'none' });
}

// s: { t, state, runPh, speed, atk (0..1 | -1), weapon, facing, hurt, dead, scale, air }
function drawStick(ctx, skinIn, x, y, s) {
  const skin = skinIn, sc = skin.headSize || 1, th = skin.thickness || 3.5, t = s.t || 0, f = s.facing || 1;
  ctx.save(); ctx.translate(x, y); if (s.scale && s.scale !== 1) ctx.scale(s.scale, s.scale);
  if (s.dead != null && s.dead >= 0) { const p = Math.min(1, s.dead / 0.5); ctx.globalAlpha = clamp(1 - (s.dead - 1.2) / 0.6, 0, 1); ctx.rotate(-f * p * 1.5); }
  ctx.scale(f, 1); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const col = s.hurt > 0 ? '#ffffff' : skin.body;
  const r = 7 * sc, H = 44, headY = -H + r, neckY = headY + r + 3, hipY = -H * 0.46;
  let lF = { x: -4, y: 0 }, rF = { x: 4, y: 0 }, lH = { x: -3, y: neckY + 15 }, rH = { x: 4, y: neckY + 15 }, lean = 0, bob = Math.sin(t * 3) * 0.6;
  const st = s.state || 'idle';
  if (st === 'run') {
    const ph = s.runPh || 0;
    lF = { x: Math.sin(ph) * 9, y: -Math.max(0, -Math.cos(ph)) * 7 }; rF = { x: -Math.sin(ph) * 9, y: -Math.max(0, Math.cos(ph)) * 7 };
    lH = { x: -Math.sin(ph) * 5 - 1, y: neckY + 14 }; rH = { x: 9, y: neckY + 10 };
    lean = 0.1 + (s.speed || 0) * 0.08; bob = Math.abs(Math.sin(ph)) * 0.8;
  } else if (st === 'jump') { lF = { x: -5, y: -8 }; rF = { x: 5, y: -10 }; lH = { x: -7, y: neckY + 2 }; rH = { x: 8, y: neckY }; lean = 0.08; bob = 0; }
  else if (st === 'fall') { lF = { x: -4, y: -3 }; rF = { x: 6, y: -6 }; lH = { x: -8, y: neckY - 1 }; rH = { x: 8, y: neckY - 2 }; lean = -0.05; bob = 0; }
  const w = s.weapon, attacking = s.atk != null && s.atk >= 0;
  if (attacking && w) {
    const p = clamp(s.atk, 0, 1);
    if (w.cat !== 'melee' && !w.thrown) { const rec = Math.sin(p * Math.PI) * (w.kick ? Math.min(10, w.kick / 30) : 3); rH = { x: 10 - rec, y: neckY + 9 }; lH = { x: 6 - rec, y: neckY + 11 }; lean = -0.05 * p; }
    else { const a = lerp(-2.3, 0.9, easeOut(p)), L = 9 + 3 * Math.sin(p * Math.PI); rH = { x: Math.cos(a) * L + 1, y: neckY + 2 + Math.sin(a) * L }; lH = { x: 2, y: neckY + 12 }; lean = -0.2 + p * 0.35; }
  }
  if (s.hurt > 0) lean -= 0.35;
  const hip = { x: bob * 0.3, y: hipY - bob }, neck = { x: hip.x + lean * 16, y: neckY - bob }, head = { x: neck.x + lean * 7, y: headY - bob };
  const kL = ik(hip.x, hip.y, lF.x, lF.y, 11, 11, -1), kR = ik(hip.x, hip.y, rF.x, rF.y, 11, 11, -1);
  const eL = ik(neck.x, neck.y, lH.x, lH.y, 9, 9, 1), eR = ik(neck.x, neck.y, rH.x, rH.y, 9, 9, 1);
  const wAng = attacking && w && (w.cat === 'melee' || w.thrown) ? Math.atan2(eR.ey - neck.y, eR.ex - neck.x) : (st === 'run' ? 0.3 : 0.55);
  const gi = skin.glowI || 0;
  if (gi > 0) { ctx.shadowColor = skin.glow; ctx.shadowBlur = 4 + gi * 16; }
  const air = st === 'jump' || st === 'fall';
  drawAcc(ctx, skin, neck, hip, t, air, s);
  // Контур, чтобы тёмный скин был виден на тёмном фоне
  const rim = gi > 0.3 ? null : 'rgba(255,255,255,0.28)';
  const seg = (pts, c, wdt) => { ctx.strokeStyle = c; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke(); };
  const back = [[hip, kL, { x: kL.ex, y: kL.ey }], [neck, eL, { x: eL.ex, y: eL.ey }]];
  const front = [[hip, kR, { x: kR.ex, y: kR.ey }], [hip, neck], [neck, eR, { x: eR.ex, y: eR.ey }]];
  if (rim) for (const p of back.concat(front)) seg(p, rim, th + 2.5);
  for (const p of back) seg(p, shade(col, -0.4), th);
  for (const p of front) seg(p, col, th);
  // Голова
  const hc = skin.head || skin.body, hx = head.x, hy = head.y;
  if (rim) { ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(hx, hy, r + 1.6, 0, TAU); ctx.fill(); }
  ctx.fillStyle = s.hurt > 0 ? '#fff' : hc;
  if (skin.headShape === 'square') rrect(ctx, hx - r, hy - r, r * 2, r * 2, 3, ctx.fillStyle);
  else if (skin.headShape === 'hex') poly(ctx, [[-1, 0], [-0.5, -0.87], [0.5, -0.87], [1, 0], [0.5, 0.87], [-0.5, 0.87]].map(([a, b]) => [hx + a * r, hy + b * r]), ctx.fillStyle);
  else circle(ctx, hx, hy, r, ctx.fillStyle);
  // Глаза
  const ec = s.hurt > 0 ? '#e5533d' : skin.eyeColor, ex1 = hx + r * 0.28, ex2 = hx + r * 0.7, ey = hy - r * 0.1;
  ctx.strokeStyle = ec; ctx.fillStyle = ec; ctx.lineWidth = 1.6;
  switch (skin.eyes) {
    case 'angry': circle(ctx, ex1, ey, 1.7, ec); circle(ctx, ex2, ey, 1.7, ec); ctx.beginPath(); ctx.moveTo(ex1 - 2.5, ey - 4); ctx.lineTo(ex1 + 2.5, ey - 2.5); ctx.moveTo(ex2 - 2.5, ey - 2.5); ctx.lineTo(ex2 + 2.5, ey - 4); ctx.stroke(); break;
    case 'happy': ctx.beginPath(); ctx.arc(ex1, ey + 1, 2.2, Math.PI * 1.15, Math.PI * 1.85); ctx.moveTo(ex2 + 2.2 * Math.cos(Math.PI * 1.85), ey + 1 + 2.2 * Math.sin(Math.PI * 1.85)); ctx.arc(ex2, ey + 1, 2.2, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); break;
    case 'visor': ctx.save(); ctx.shadowColor = ec; ctx.shadowBlur = 8; rrect(ctx, hx + r * 0.05, ey - 2.5, r * 0.95, 5, 2.5, ec); ctx.restore(); break;
    case 'glow': ctx.save(); ctx.shadowColor = ec; ctx.shadowBlur = 10; circle(ctx, ex1, ey, 2.2, ec); circle(ctx, ex2, ey, 2.2, ec); ctx.restore(); break;
    case 'sleepy': ctx.beginPath(); ctx.moveTo(ex1 - 2, ey); ctx.lineTo(ex1 + 2, ey); ctx.moveTo(ex2 - 2, ey); ctx.lineTo(ex2 + 2, ey); ctx.stroke(); break;
    default: circle(ctx, ex1, ey, 1.6, ec); circle(ctx, ex2, ey, 1.6, ec);
  }
  drawHat(ctx, skin, hx, hy, r, t);
  // Оружие в передней руке
  if (w) { ctx.save(); ctx.translate(eR.ex, eR.ey); ctx.rotate(wAng); drawWeapon(ctx, w.id, 0.85); ctx.restore(); }
  ctx.restore();
}
function drawHat(ctx, skin, hx, hy, r, t) {
  const c = skin.hatColor; ctx.fillStyle = c; ctx.strokeStyle = c;
  switch (skin.hat) {
    case 'cap': ctx.beginPath(); ctx.arc(hx, hy - r * 0.2, r * 1.02, Math.PI, 0); ctx.fill(); rrect(ctx, hx - 1, hy - r * 0.35, r * 1.75, 2.8, 1.5, shade(c, -0.3)); break;
    case 'tophat': rrect(ctx, hx - r * 1.25, hy - r * 0.95, r * 2.5, 3, 1, c); rrect(ctx, hx - r * 0.78, hy - r * 2.2, r * 1.56, r * 1.3, 1, c); rect(ctx, hx - r * 0.78, hy - r * 1.2, r * 1.56, 2.2, shade(c, -0.4)); break;
    case 'crown': ctx.beginPath(); ctx.moveTo(hx - r * 0.9, hy - r * 0.75); ctx.lineTo(hx - r * 0.9, hy - r * 1.6); ctx.lineTo(hx - r * 0.45, hy - r * 1.1); ctx.lineTo(hx, hy - r * 1.75); ctx.lineTo(hx + r * 0.45, hy - r * 1.1); ctx.lineTo(hx + r * 0.9, hy - r * 1.6); ctx.lineTo(hx + r * 0.9, hy - r * 0.75); ctx.fill(); circle(ctx, hx, hy - r * 0.95, 1.4, '#e5533d'); break;
    case 'horns': for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + d * r * 0.5, hy - r * 0.8); ctx.quadraticCurveTo(hx + d * r * 1.2, hy - r * 1.3, hx + d * r * 1.0, hy - r * 2.0); ctx.quadraticCurveTo(hx + d * r * 0.95, hy - r * 1.3, hx + d * r * 0.9, hy - r * 0.45); ctx.fill(); } break;
    case 'headphones': ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(hx, hy, r * 1.05, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); circle(ctx, hx - r * 0.95, hy, 3, c); circle(ctx, hx + r * 0.95, hy, 3, c); break;
    case 'halo': ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(hx, hy - r * 1.9 + Math.sin(t * 3) * 0.7, r * 0.75, 2.4, 0, 0, TAU); ctx.stroke(); ctx.restore(); break;
    case 'ninja': rrect(ctx, hx - r, hy - r * 0.5, r * 2, 3.5, 1, c); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(hx - r * 0.9, hy - r * 0.3); ctx.quadraticCurveTo(hx - r * 1.7, hy - r * 0.1 + Math.sin(t * 6) * 2, hx - r * 2.3, hy + r * 0.5 + Math.sin(t * 5) * 3); ctx.moveTo(hx - r * 0.9, hy - r * 0.3); ctx.quadraticCurveTo(hx - r * 1.6, hy + r * 0.4, hx - r * 2.1, hy + r * 1.1); ctx.stroke(); break;
    case 'helmet': ctx.beginPath(); ctx.arc(hx, hy - r * 0.1, r * 1.08, Math.PI * 0.95, Math.PI * 2.05); ctx.fill(); rect(ctx, hx + r * 0.2, hy - r * 0.2, r * 0.95, 2.2, '#111'); rect(ctx, hx - 1.2, hy - r * 1.25, 2.4, r * 1.2, shade(c, 0.3)); break;
    case 'mohawk': ctx.beginPath(); ctx.moveTo(hx - r * 0.7, hy - r * 0.6); for (let i = 0; i <= 5; i++) ctx.lineTo(hx - r * 0.7 + i * r * 0.35, hy - r * (i % 2 ? 0.95 : 2.0)); ctx.lineTo(hx + r * 1.05, hy - r * 0.6); ctx.fill(); break;
    case 'antenna': ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(hx, hy - r); ctx.lineTo(hx + 1, hy - r * 1.8); ctx.stroke(); ctx.save(); ctx.shadowColor = c; ctx.shadowBlur = 8; circle(ctx, hx + 1, hy - r * 1.9, 2.4, c); ctx.restore(); break;
    case 'cowboy': ctx.beginPath(); ctx.ellipse(hx, hy - r * 0.6, r * 1.5, 2.8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx, hy - r * 0.7, r * 0.85, r * 0.9, 0, Math.PI, 0); ctx.fill(); rect(ctx, hx - r * 0.85, hy - r * 0.95, r * 1.7, 2, shade(c, -0.4)); break;
  }
}
function drawAcc(ctx, skin, neck, hip, t, air, s) {
  const c = skin.accColor, wv = Math.sin(t * 6) * 2 + (s.speed || 0) * 4 + (air ? 5 : 0);
  ctx.fillStyle = c; ctx.strokeStyle = c;
  switch (skin.acc) {
    case 'cape': ctx.beginPath(); ctx.moveTo(neck.x - 1, neck.y); ctx.quadraticCurveTo(-12 - wv, (neck.y + hip.y) / 2, -14 - wv * 1.4, hip.y + 14); ctx.lineTo(-2, hip.y + 6); ctx.lineTo(hip.x - 1, hip.y - 4); ctx.fill(); ctx.globalAlpha *= 0.9; break;
    case 'scarf': rrect(ctx, neck.x - 6, neck.y - 2, 11, 5, 2, c); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(neck.x - 5, neck.y); ctx.quadraticCurveTo(-10 - wv, neck.y + 8, -15 - wv * 1.5, neck.y + 16 + Math.sin(t * 7) * 2); ctx.moveTo(neck.x - 5, neck.y + 1); ctx.quadraticCurveTo(-9 - wv * 0.7, neck.y + 12, -12 - wv, neck.y + 24); ctx.stroke(); break;
    case 'wings': { const fl = air ? Math.sin(t * 18) * 6 : 0; for (const d of [0, 1]) { ctx.beginPath(); ctx.moveTo(neck.x - 3, neck.y + 1 + d * 4); ctx.quadraticCurveTo(-16, neck.y - 12 + d * 8 - fl, -24, neck.y - 4 + d * 10 - fl); ctx.quadraticCurveTo(-15, neck.y + 2 + d * 6, neck.x - 4, neck.y + 6 + d * 4); ctx.fill(); } break; }
    case 'tail': ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hip.x - 2, hip.y); ctx.quadraticCurveTo(-12, hip.y + 2 + Math.sin(t * 5) * 3, -16, hip.y - 10 + Math.sin(t * 5 + 1) * 4); ctx.stroke(); circle(ctx, -16, hip.y - 10 + Math.sin(t * 5 + 1) * 4, 3, c); break;
    case 'jetpack': rrect(ctx, neck.x - 10, neck.y + 2, 6, 16, 2, c); circle(ctx, neck.x - 7, neck.y + 2, 2.5, shade(c, 0.4)); if (air) { ctx.save(); ctx.shadowColor = '#ff8c2a'; ctx.shadowBlur = 10; circle(ctx, neck.x - 7, neck.y + 22 + Math.random() * 4, 3.5 + Math.random() * 2, '#ff8c2a'); circle(ctx, neck.x - 7, neck.y + 20, 2, '#ffe066'); ctx.restore(); } break;
  }
  ctx.globalAlpha = 1;
}
function skinIcon(skin, w, h, opts = {}) {
  const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const g = c.getContext('2d'); g.scale(2, 2);
  drawStick(g, normSkin(skin), w / 2, h - 6, { t: opts.t || 0, state: 'idle', facing: 1, weapon: WPN(opts.weapon || 3), atk: -1, scale: opts.scale || 1.7 });
  return c;
}

// =============================== РЕДАКТОР СКИНОВ ===============================
const SkinsUI = {
  cur: null, built: false, onBack: null, t: 0, prevW: 3, animT: 0,
  open(onBack) {
    this.onBack = onBack; this.cur = normSkin(clone(SkinStore.list()[0]));
    UI.show('skins'); if (!this.built) this.build(); this.refresh();
  },
  build() {
    this.built = true; const root = $('#scr-skins');
    root.appendChild(el(`<div class="topbar"><button class="btn" id="sk-back">← Назад</button><h2>Скины</h2><div class="spacer"></div></div>
      <div class="skins-body">
        <div class="panel col"><h3>Мои скины</h3><div class="skinlist scroll" id="sk-list"></div>
          <div class="row" style="margin-top:10px"><button class="btn small" id="sk-new">Новый</button><button class="btn small" id="sk-dup">Копировать</button><button class="btn small danger" id="sk-del">Удалить</button></div></div>
        <div class="panel"><h3>Предпросмотр</h3><canvas id="skin-prev" width="600" height="660"></canvas>
          <div class="row" style="margin-top:8px;justify-content:center"><button class="btn small" id="sk-wpn">Оружие</button><button class="btn small" id="sk-anim">Анимация</button></div></div>
        <div class="panel props" id="sk-props"></div>
      </div>`));
    $('#sk-back').onclick = () => this.onBack && this.onBack();
    $('#sk-new').onclick = () => { this.cur = randomSkin(); this.cur.id = uid(); this.cur.name = 'Новый скин'; this.save(); this.refresh(); };
    $('#sk-dup').onclick = () => { this.cur = clone(this.cur); this.cur.id = uid(); this.cur.preset = false; this.cur.name += ' (копия)'; this.save(); this.refresh(); toast('Копия сохранена'); };
    $('#sk-del').onclick = () => { if (this.cur.preset) return toast('Пресет нельзя удалить'); confirmBox('Удалить скин «' + this.cur.name + '»?', () => { SkinStore.remove(this.cur.id); this.cur = normSkin(clone(SkinStore.list()[0])); this.refresh(); }); };
    $('#sk-wpn').onclick = () => { this.prevW = this.prevW % WEAPONS.length + 1; };
    $('#sk-anim').onclick = () => { this.animT = 3; };
  },
  save() { if (!this.cur.preset) SkinStore.save(this.cur); },
  refresh() {
    const list = $('#sk-list'); list.innerHTML = '';
    for (const s of SkinStore.list()) {
      const it = el(`<div class="skinitem ${s.id === this.cur.id ? 'active' : ''}"><div class="nm">${esc(s.name)}</div></div>`);
      it.insertBefore(skinIcon(s, 56, 72), it.firstChild); it.onclick = () => { this.cur = normSkin(clone(s)); this.refresh(); }; list.appendChild(it);
    }
    const p = $('#sk-props'); p.innerHTML = ''; const s = this.cur;
    const add = (html) => p.appendChild(el(html));
    add(`<div class="prop"><span>Имя</span><input type="text" id="sp-name" maxlength="20" value="${esc(s.name)}"></div>`);
    const selRow = (id, label, opts, val) => add(`<div class="prop"><span>${label}</span><select id="${id}">${opts.map(o => `<option value="${o.v}" ${o.v === val ? 'selected' : ''}>${o.n}</option>`).join('')}</select></div>`);
    selRow('sp-head', 'Форма головы', HEADS, s.headShape);
    add(`<div class="prop"><span>Цвет тела</span><input type="color" id="sp-body" value="${s.body.length === 7 ? s.body : '#1b1b1f'}"></div>`);
    add(`<div class="prop"><span>Цвет головы</span><input type="color" id="sp-headc" value="${s.head.length === 7 ? s.head : (s.body.length === 7 ? s.body : '#1b1b1f')}"></div>`);
    add(`<div class="prop"><span>Толщина линий</span><input type="range" id="sp-th" min="2" max="7" step="0.1" value="${s.thickness}"></div>`);
    add(`<div class="prop"><span>Размер головы</span><input type="range" id="sp-hs" min="0.7" max="1.5" step="0.05" value="${s.headSize}"></div>`);
    selRow('sp-eyes', 'Глаза', EYES, s.eyes);
    add(`<div class="prop"><span>Цвет глаз</span><input type="color" id="sp-eyec" value="${s.eyeColor.length === 7 ? s.eyeColor : '#ffffff'}"></div>`);
    selRow('sp-hat', 'Головной убор', HATS, s.hat);
    add(`<div class="prop"><span>Цвет убора</span><input type="color" id="sp-hatc" value="${s.hatColor.length === 7 ? s.hatColor : '#e5533d'}"></div>`);
    selRow('sp-acc', 'Аксессуар', ACCS, s.acc);
    add(`<div class="prop"><span>Цвет аксессуара</span><input type="color" id="sp-accc" value="${s.accColor.length === 7 ? s.accColor : '#e5533d'}"></div>`);
    add(`<div class="prop"><span>Цвет свечения</span><input type="color" id="sp-glow" value="${s.glow.length === 7 ? s.glow : '#4da3ff'}"></div>`);
    add(`<div class="prop"><span>Свечение</span><input type="range" id="sp-glowi" min="0" max="1" step="0.05" value="${s.glowI}"></div>`);
    selRow('sp-trail', 'След', TRAILS, s.trail);
    const bar = add(`<div class="row" style="margin-top:6px"><button class="btn primary small" id="sp-save">Сохранить</button><button class="btn small" id="sp-rand">Случайный</button><span class="muted" id="sp-hint"></span></div>`);
    $('#sp-hint').textContent = s.preset ? 'Это пресет: изменения сохранятся как новый скин' : '';
    $('#sp-save').onclick = () => { if (s.preset) { s.id = uid(); s.preset = false; } SkinStore.save(s); toast('Скин сохранён'); this.refresh(); };
    $('#sp-rand').onclick = () => { const r = randomSkin(); r.id = s.id; r.preset = s.preset; r.name = s.name; this.cur = r; if (!r.preset) SkinStore.save(r); this.refresh(); };
    const upd = () => { if (!s.preset) SkinStore.save(s); };
    $('#sp-name').oninput = e => { s.name = e.target.value || 'Стикмен'; upd(); this.refreshListNames(); };
    $('#sp-head').onchange = e => { s.headShape = e.target.value; upd(); };
    $('#sp-body').oninput = e => { s.body = e.target.value; upd(); };
    $('#sp-headc').oninput = e => { s.head = e.target.value; upd(); };
    $('#sp-th').oninput = e => { s.thickness = +e.target.value; upd(); };
    $('#sp-hs').oninput = e => { s.headSize = +e.target.value; upd(); };
    $('#sp-eyes').onchange = e => { s.eyes = e.target.value; upd(); };
    $('#sp-eyec').oninput = e => { s.eyeColor = e.target.value; upd(); };
    $('#sp-hat').onchange = e => { s.hat = e.target.value; upd(); };
    $('#sp-hatc').oninput = e => { s.hatColor = e.target.value; upd(); };
    $('#sp-acc').onchange = e => { s.acc = e.target.value; upd(); };
    $('#sp-accc').oninput = e => { s.accColor = e.target.value; upd(); };
    $('#sp-glow').oninput = e => { s.glow = e.target.value; upd(); };
    $('#sp-glowi').oninput = e => { s.glowI = +e.target.value; upd(); };
    $('#sp-trail').onchange = e => { s.trail = e.target.value; upd(); };
    void bar;
  },
  refreshListNames() { const items = $$('#sk-list .skinitem'); const l = SkinStore.list(); items.forEach((it, i) => { if (l[i]) it.querySelector('.nm').textContent = l[i].name; }); },
  frame(dt) {
    if (UI.current !== 'skins') return;
    this.t += dt; if (this.animT > 0) this.animT -= dt;
    const c = $('#skin-prev'); if (!c) return; const g = c.getContext('2d'), W = c.width / 2, H = c.height / 2;
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, H - 26, W, 26);
    const t = this.t, anim = this.animT > 0, ph = t % 2.4;
    const state = anim ? (ph < 1.2 ? 'run' : 'idle') : 'idle';
    const atk = anim && ph >= 1.2 && ph < 1.5 ? (ph - 1.2) / 0.3 : (!anim && (t % 1.8) < 0.35 ? (t % 1.8) / 0.35 : -1);
    drawStick(g, this.cur, W / 2, H - 26, { t, state, runPh: t * 14, speed: anim ? 1 : 0, atk, weapon: WPN(this.prevW), facing: 1, scale: 4 });
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '14px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(this.cur.name + '  ·  ' + WPN(this.prevW).name, W / 2, 22);
  },
};

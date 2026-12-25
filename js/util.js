'use strict';
// ---------- математика ----------
const TAU = Math.PI * 2, TILE = 32;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[(Math.random() * arr.length) | 0];
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const shrink = (r, m) => ({ x: r.x + m, y: r.y + m, w: r.w - m * 2, h: r.h - m * 2 });
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };
const easeOut = p => 1 - (1 - p) * (1 - p);
const DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
const rotPt = (x, y, rot) => { switch (rot & 3) { case 0: return { x, y }; case 1: return { x: -y, y: x }; case 2: return { x: -x, y: -y }; default: return { x: y, y: -x }; } };
// Прямоугольник внутри клетки (в px от левого верхнего угла), повёрнутый на rot*90° вокруг центра клетки
function rotRect(tx, ty, rx, ry, rw, rh, rot) {
  const odd = rot & 1, w = odd ? rh : rw, h = odd ? rw : rh;
  const c = rotPt(rx + rw / 2 - 16, ry + rh / 2 - 16, rot);
  return { x: tx * TILE + 16 + c.x - w / 2, y: ty * TILE + 16 + c.y - h / 2, w, h };
}
function hexRgb(h) { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }
function shade(h, f) { const [r, g, b] = hexRgb(h); const m = v => clamp(Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f), 0, 255); return `rgb(${m(r)},${m(g)},${m(b)})`; }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- DOM ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function button(label, cls, fn, title) { const b = el(`<button class="btn ${cls || ''}">${label}</button>`); if (fn) b.onclick = fn; if (title) b.title = title; return b; }
function toast(msg, ms = 2200) {
  const t = el(`<div class="toast">${esc(msg)}</div>`); $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}
function modal(html, dismiss = true) {
  const root = el(`<div class="modal"><div class="panel modal-box">${html}</div></div>`);
  $('#ui').appendChild(root);
  if (dismiss) root.addEventListener('mousedown', e => { if (e.target === root) root.remove(); });
  return { root, box: root.firstElementChild, close: () => root.remove() };
}
function confirmBox(text, onYes, yesLabel = 'Да') {
  const m = modal(`<h2>${esc(text)}</h2><div class="modal-actions"></div>`);
  const a = m.box.querySelector('.modal-actions');
  a.appendChild(button(yesLabel, 'danger', () => { m.close(); onYes(); }));
  a.appendChild(button('Отмена', '', () => m.close()));
}

// ---------- хранилище ----------
const Store = {
  get(k, d) { try { const v = localStorage.getItem('ssa_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ssa_' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('ssa_' + k); } catch (e) { /* ignore */ } },
};
const Settings = Object.assign({ sfx: true, name1: 'Игрок 1', name2: 'Игрок 2' }, Store.get('settings', {}));
const saveSettings = () => Store.set('settings', Settings);

// ---------- кодирование карт ----------
function packGrid(grid) { let s = ''; for (let i = 0; i < grid.length; i++) s += String.fromCharCode(35 + (grid[i] || 0)); return s; }
function unpackGrid(str, n) { const g = new Array(n).fill(0); for (let i = 0; i < n; i++) { const c = str.charCodeAt(i) - 35; g[i] = c >= 1 && c <= 50 ? c : 0; } return g; }
function encCode(obj) { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))).replace(/=+$/, ''); }
function decCode(str) { str = String(str).trim().replace(/\s+/g, ''); return JSON.parse(decodeURIComponent(escape(atob(str)))); }
function encodeMap(map) { const m = { v: 1, name: map.name, w: map.w, h: map.h, theme: map.theme, mode: map.mode, grid: packGrid(map.grid), props: map.props || {} }; return encCode(m); }
function decodeMap(code) {
  const m = decCode(code);
  if (!m || !m.w || !m.h || !m.grid) throw new Error('bad');
  return { name: String(m.name || 'Карта').slice(0, 40), w: clamp(m.w | 0, 10, 400), h: clamp(m.h | 0, 8, 200), theme: m.theme || 'day', mode: m.mode === 'race' ? 'race' : 'duel', grid: unpackGrid(m.grid, m.w * m.h), props: m.props || {} };
}

// ---------- ввод ----------
const BINDS = [
  { up: 'KeyW', left: 'KeyA', right: 'KeyD', down: 'KeyS', atk: ['KeyF'], prev: 'KeyQ', next: 'KeyE' },
  { up: 'ArrowUp', left: 'ArrowLeft', right: 'ArrowRight', down: 'ArrowDown', atk: ['KeyK', 'Slash'], prev: 'Comma', next: 'Period' },
];
const Input = {
  keys: {}, pressed: {}, onKey: null,
  prevent: new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Slash', 'Comma', 'Period']),
  init() {
    addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (this.prevent.has(e.code) || (e.code === 'Space' && !e.ctrlKey)) e.preventDefault();
      if (!e.repeat) this.pressed[e.code] = true;
      this.keys[e.code] = true;
      if (this.onKey) this.onKey(e);
    });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => { this.keys = {}; });
  },
  down(c) { return !!this.keys[c]; },
  hit(c) { return !!this.pressed[c]; },
  end() { this.pressed = {}; },
};
class KeyCtrl {
  constructor(idx) { this.b = BINDS[idx]; }
  get() {
    const b = this.b;
    return {
      left: Input.down(b.left), right: Input.down(b.right), up: Input.down(b.up), down: Input.down(b.down),
      atk: b.atk.some(Input.down.bind(Input)), upHit: Input.hit(b.up), atkHit: b.atk.some(Input.hit.bind(Input)),
      downHit: Input.hit(b.down), prevHit: Input.hit(b.prev), nextHit: Input.hit(b.next),
    };
  }
  end() { /* нажатия очищаются в Input.end() */ }
}

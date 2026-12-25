'use strict';
// =============================== КОНСТРУКТОР КАРТ ===============================
class LB {
  constructor(name, w, h, theme, mode) { this.map = { name, w, h, theme, mode, grid: new Array(w * h).fill(0), props: {} }; }
  set(x, y, key, props) {
    const id = typeof key === 'string' ? B[key] : key; if (!id || x < 0 || y < 0 || x >= this.map.w || y >= this.map.h) return this;
    this.map.grid[y * this.map.w + x] = id;
    if (props) this.map.props[x + ',' + y] = Object.assign(defProps(id), props); else delete this.map.props[x + ',' + y];
    return this;
  }
  rect(x, y, w, h, key, props) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, key, props); return this; }
  ground(x1, x2, top) { for (let x = x1; x <= x2; x++) { this.set(x, top, 'grass'); for (let y = top + 1; y < this.map.h; y++) this.set(x, y, 'dirt'); } return this; }
  column(x, y1, y2, key, props) { for (let y = y1; y <= y2; y++) this.set(x, y, key, props); return this; }
}
function defaultMap() {
  const L = new LB('Новая карта', 80, 30, 'day', 'duel');
  L.ground(0, 79, 26).set(4, 25, 'spawn1').set(75, 25, 'spawn2');
  return L.map;
}

const BUILTIN = [];
function level(key, name, w, h, theme, mode, fn) { const L = new LB(name, w, h, theme, mode); fn(L); BUILTIN.push({ key, name, map: L.map }); }

// ---------- ДУЭЛИ ----------
level('arena', 'Арена', 80, 30, 'day', 'duel', L => {
  L.ground(0, 79, 26).rect(0, 16, 2, 10, 'stone').rect(78, 16, 2, 10, 'stone');
  L.rect(14, 20, 11, 1, 'wood').rect(55, 20, 11, 1, 'wood').rect(30, 15, 20, 1, 'wood').rect(36, 10, 8, 1, 'platform');
  L.set(3, 25, 'spawn1').set(76, 25, 'spawn2').set(39, 25, 'crate').set(40, 25, 'crate').set(39, 9, 'crate');
  L.set(2, 25, 'medkit').set(77, 25, 'medkit');
  L.set(8, 25, 'flower').set(20, 25, 'bush').set(62, 25, 'flower').set(70, 25, 'bush').set(33, 14, 'lantern').set(46, 14, 'lantern');
  L.set(25, 25, 'spikes', { speed: 0.25 }).set(54, 25, 'spikes', { speed: 0.25, phase: 0.5 });
});
level('sky', 'Небесные острова', 90, 30, 'sunset', 'duel', L => {
  L.rect(2, 22, 14, 4, 'grass').rect(74, 22, 14, 4, 'grass').rect(24, 18, 10, 3, 'grass').rect(40, 24, 10, 3, 'dirt').rect(58, 16, 10, 3, 'grass');
  L.rect(14, 19, 8, 1, 'platform').rect(35, 21, 4, 1, 'platform').rect(52, 18, 5, 1, 'platform').rect(69, 19, 4, 1, 'platform');
  L.rect(16, 29, 58, 1, 'lava');
  L.set(5, 21, 'spawn1').set(85, 21, 'spawn2').set(46, 23, 'trampoline');
  L.set(62, 15, 'crate').set(54, 17, 'crate').set(28, 17, 'crate').set(4, 21, 'medkit').set(87, 21, 'medkit');
  L.set(9, 21, 'flower').set(80, 21, 'bush').set(30, 17, 'flower').set(43, 23, 'bush');
});
level('cave', 'Лавовая пещера', 80, 30, 'lava', 'duel', L => {
  L.rect(0, 0, 80, 2, 'stone').rect(0, 0, 2, 30, 'stone').rect(78, 0, 2, 30, 'stone');
  L.rect(2, 26, 76, 4, 'stone').rect(35, 26, 10, 4, 'lava').rect(37, 23, 6, 1, 'platform');
  L.rect(6, 23, 5, 1, 'wood').rect(12, 20, 6, 1, 'wood').rect(20, 17, 6, 1, 'stone').rect(28, 14, 6, 1, 'stone');
  L.rect(66, 23, 5, 1, 'wood').rect(58, 20, 6, 1, 'wood').rect(50, 17, 6, 1, 'stone').rect(42, 14, 6, 1, 'stone').rect(35, 11, 10, 1, 'stone');
  L.set(5, 25, 'spawn1').set(74, 25, 'spawn2').set(39, 10, 'crate').set(14, 19, 'crate').set(63, 19, 'crate').set(3, 25, 'medkit').set(76, 25, 'medkit');
  L.set(24, 25, 'spikes', { speed: 0.3 }).set(55, 25, 'spikes', { speed: 0.3 });
  L.set(10, 19, 'torch').set(68, 19, 'torch').set(22, 16, 'torch').set(56, 16, 'torch');
});

// ---------- ГОНКИ ----------
level('train', 'Тренировочный полигон', 100, 30, 'day', 'race', L => {
  L.rect(0, 0, 1, 30, 'stone').rect(99, 0, 1, 30, 'stone');
  L.ground(1, 25, 24).set(3, 23, 'spawn1').set(6, 23, 'spawn2').set(10, 23, 'flower').set(16, 23, 'bush');
  L.ground(29, 45, 24).set(36, 23, 'spikes', { speed: 0.4 }).set(42, 22, 'key', { key: 1 });
  L.column(46, 10, 20, 'stone').column(46, 21, 23, 'door', { key: 1 });
  L.ground(47, 70, 24).set(54, 23, 'trampoline').rect(58, 18, 7, 1, 'platform').set(60, 17, 'crate').set(50, 23, 'flower').set(48, 23, 'medkit');
  L.set(66, 23, 'lever', { channel: 1 }).column(70, 10, 20, 'stone').column(70, 21, 23, 'door', { channel: 1 });
  L.ground(71, 98, 24).set(73, 23, 'checkpoint').set(77, 23, 'portal', { pair: 1 });
  L.rect(86, 17, 13, 13, 'dirt').rect(86, 16, 13, 1, 'grass').set(90, 15, 'portal', { pair: 1 }).set(95, 15, 'finish').set(93, 15, 'torch');
});
level('castle', 'Замок с ключами', 150, 40, 'night', 'race', L => {
  L.rect(0, 0, 1, 40, 'stone').rect(149, 0, 1, 40, 'stone');
  L.ground(1, 20, 30).set(3, 29, 'spawn1').set(6, 29, 'spawn2').set(10, 29, 'torch').set(14, 28, 'key', { key: 2 });
  L.column(20, 8, 26, 'stone').column(20, 27, 29, 'door', { key: 2 });
  L.ground(21, 45, 30).set(30, 29, 'saw').set(38, 29, 'saw').set(24, 29, 'flower').set(44, 29, 'bush');
  L.rect(46, 37, 3, 3, 'lava');
  L.ground(49, 119, 30).set(52, 29, 'checkpoint').rect(58, 23, 5, 1, 'stone').set(60, 22, 'turret', { range: 10 }).set(66, 28, 'key', { key: 3 });
  L.column(72, 12, 26, 'stone').column(72, 27, 29, 'door', { key: 3 });
  L.set(80, 29, 'thorns').set(86, 29, 'spikes', { speed: 0.5 }).set(87, 29, 'spikes', { speed: 0.5 }).set(88, 29, 'spikes', { speed: 0.5 });
  L.set(95, 29, 'lever', { channel: 1 }).set(98, 29, 'medkit');
  L.column(100, 8, 26, 'stone').column(100, 27, 29, 'door', { channel: 1 });
  L.set(106, 29, 'trampoline').rect(110, 23, 9, 1, 'platform').set(124, 16, 'key', { key: 4 }).set(117, 29, 'portal', { pair: 1 });
  L.rect(120, 18, 29, 22, 'stone').set(122, 17, 'portal', { pair: 1 });
  L.column(126, 6, 14, 'stone').column(126, 15, 17, 'door', { key: 4 }).set(129, 17, 'checkpoint').set(133, 17, 'torch').set(136, 17, 'finish');
});
level('factory', 'Фабрика смерти', 170, 40, 'neon', 'race', L => {
  L.rect(0, 0, 1, 40, 'stone').rect(169, 0, 1, 40, 'stone');
  L.rect(1, 32, 60, 8, 'lab').set(3, 31, 'spawn1').set(6, 31, 'spawn2').set(10, 31, 'lantern');
  L.rect(14, 20, 20, 1, 'metal').set(22, 21, 'laser', { rot: 2, on: 1.4, off: 1.6 }).set(29, 21, 'laser', { rot: 2, on: 1.2, off: 1.8 });
  L.rect(36, 30, 2, 2, 'metal').set(36, 29, 'turret', { range: 9 });
  L.set(44, 31, 'metal').set(44, 30, 'dart', { rot: 3, interval: 1.8 });
  L.rect(61, 37, 9, 3, 'acid').rect(62, 30, 4, 1, 'platform').rect(67, 30, 3, 1, 'platform');
  L.rect(70, 32, 31, 8, 'lab');
  for (let x = 75; x <= 80; x++) L.set(x, 32, 'conveyor', { speed: -200 });
  L.set(84, 31, 'spikes', { speed: 0.6 }).set(85, 31, 'spikes', { speed: 0.6 }).set(86, 31, 'spikes', { speed: 0.6 });
  L.rect(90, 22, 12, 1, 'metal').set(92, 23, 'crusher').set(96, 23, 'crusher').set(100, 23, 'crusher', { depth: 8 });
  L.set(104, 31, 'checkpoint').set(106, 31, 'crate');
  L.rect(101, 32, 30, 8, 'lab').rect(110, 20, 8, 1, 'metal').set(111, 21, 'boulder', { rot: 1, interval: 3.5 });
  L.set(118, 30, 'key', { key: 5 }).set(121, 31, 'crate');
  L.column(124, 20, 28, 'metal').column(124, 29, 31, 'door', { key: 5 });
  L.rect(131, 32, 38, 8, 'lab').set(134, 31, 'medkit').column(140, 26, 29, 'metal').set(140, 30, 'flamer', { rot: 3, on: 1.2, off: 2, len: 6 });
  L.set(145, 31, 'lantern').set(150, 31, 'mine').set(157, 31, 'mine').set(162, 31, 'spikes', { speed: 0.4 }).set(165, 31, 'finish');
});

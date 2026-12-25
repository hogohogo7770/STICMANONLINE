'use strict';
// =============================== ТЕМЫ ФОНА ===============================
const THEMES = [
  { id: 'day', name: 'День', sky: ['#6ec6ff', '#cfefff'], hills: ['#8fd3a0', '#5fb585'], sun: '#fff3a0', stars: 0 },
  { id: 'sunset', name: 'Закат', sky: ['#ff8a5c', '#ffd9a0'], hills: ['#c0607a', '#7a3b6b'], sun: '#fff0c0', stars: 0 },
  { id: 'night', name: 'Ночь', sky: ['#0b1030', '#263a6e'], hills: ['#1c2a55', '#111a3a'], sun: '#e8ecff', stars: 1 },
  { id: 'cave', name: 'Пещера', sky: ['#14161c', '#2a2f3a'], hills: ['#1d2029', '#262a36'], sun: '#9fb4d8', stars: 0 },
  { id: 'lava', name: 'Вулкан', sky: ['#2a0a0a', '#6e1b0e'], hills: ['#3a1210', '#240a08'], sun: '#ff7a3a', stars: 0 },
  { id: 'neon', name: 'Неон', sky: ['#0a0a1f', '#1a1045'], hills: ['#2a1a6a', '#180f3f'], sun: '#ff4fd8', stars: 1 },
];
const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

const KEY_COLORS = ['#f6d43c', '#e5533d', '#3da5f6', '#4cd964', '#c86bfa'];
const KEY_NAMES = ['Жёлтый', 'Красный', 'Синий', 'Зелёный', 'Фиолетовый'];
const CH_COLORS = ['#9aa5b1', '#e5533d', '#3da5f6', '#4cd964', '#f6d43c', '#c86bfa', '#ff8c2a', '#39e6ff', '#ff5c8a'];
const PAIR_COLORS = ['#ff5c8a', '#4df3ff', '#ffd93d', '#4cd964'];

// =============================== ОРУЖИЕ (30) ===============================
// cat: melee | ranged | heavy.  proj: параметры снаряда.  ammo: 0 = бесконечно
const WEAPONS = [
  { id: 1, name: 'Кулаки', cat: 'melee', dmg: 8, cd: 0.25, range: 26, swing: 0.2, knock: 120, shape: 'fist', info: 'Всегда с собой' },
  { id: 2, name: 'Нож', cat: 'melee', dmg: 14, cd: 0.28, range: 34, swing: 0.18, knock: 80, shape: 'knife', color: '#dfe6ee', info: 'Быстрый и острый' },
  { id: 3, name: 'Меч', cat: 'melee', dmg: 25, cd: 0.45, range: 52, swing: 0.28, knock: 180, shape: 'sword', color: '#dfe6ee', info: 'Классика' },
  { id: 4, name: 'Катана', cat: 'melee', dmg: 22, cd: 0.36, range: 60, swing: 0.25, knock: 150, shape: 'katana', color: '#eef3f8', lunge: 240, info: 'Рывок вперёд при ударе' },
  { id: 5, name: 'Клеймор', cat: 'melee', dmg: 42, cd: 0.85, range: 66, swing: 0.42, knock: 380, shape: 'claymore', color: '#d5dde6', info: 'Медленно, но очень больно' },
  { id: 6, name: 'Топор', cat: 'melee', dmg: 32, cd: 0.6, range: 50, swing: 0.32, knock: 260, shape: 'axe', color: '#c9d2dc', info: ' Рубит и стены' },
  { id: 7, name: 'Кувалда', cat: 'melee', dmg: 58, cd: 1.1, range: 54, swing: 0.5, knock: 620, shape: 'hammer', color: '#8d97a5', shake: 8, info: 'Отправляет в полёт' },
  { id: 8, name: 'Копьё', cat: 'melee', dmg: 20, cd: 0.4, range: 84, swing: 0.24, knock: 160, shape: 'spear', color: '#dfe6ee', thin: true, info: 'Длинный тычок' },
  { id: 9, name: 'Коса', cat: 'melee', dmg: 36, cd: 0.75, range: 72, swing: 0.4, knock: 300, shape: 'scythe', color: '#e6ecf2', wide: true, info: 'Широкий замах' },
  { id: 10, name: 'Бензопила', cat: 'melee', dmg: 6, cd: 0.07, range: 40, swing: 0.1, knock: 30, shape: 'chainsaw', color: '#f39c12', sfx: 'saw', info: 'Держи кнопку атаки' },
  { id: 11, name: 'Световой меч', cat: 'melee', dmg: 30, cd: 0.35, range: 62, swing: 0.26, knock: 220, shape: 'saber', color: '#4df3ff', deflect: true, info: 'Отражает снаряды' },
  { id: 12, name: 'Кнут', cat: 'melee', dmg: 18, cd: 0.5, range: 112, swing: 0.3, knock: 200, shape: 'whip', color: '#8b5a2b', thin: true, info: 'Очень далеко' },
  { id: 13, name: 'Пистолет', cat: 'ranged', dmg: 12, cd: 0.28, swing: 0.15, shape: 'pistol', color: '#cfd8e3', kick: 30, sfx: 'shoot', proj: { type: 'bullet', speed: 900, r: 3, life: 0.8, count: 1, spread: 0.02 } },
  { id: 14, name: 'Револьвер', cat: 'ranged', dmg: 30, cd: 0.7, swing: 0.2, shape: 'revolver', color: '#cfd8e3', kick: 120, sfx: 'sniper', pierce: 1, proj: { type: 'bullet', speed: 1000, r: 3.5, life: 1, count: 1, spread: 0.01 } },
  { id: 15, name: 'Дробовик', cat: 'ranged', dmg: 9, cd: 0.9, swing: 0.3, shape: 'shotgun', color: '#cfd8e3', kick: 260, sfx: 'shotgun', proj: { type: 'bullet', speed: 800, r: 3, life: 0.32, count: 6, spread: 0.22 } },
  { id: 16, name: 'Обрез', cat: 'ranged', dmg: 10, cd: 0.45, swing: 0.22, shape: 'sawed', color: '#cfd8e3', kick: 320, sfx: 'shotgun', proj: { type: 'bullet', speed: 760, r: 3, life: 0.26, count: 8, spread: 0.3 } },
  { id: 17, name: 'УЗИ', cat: 'ranged', dmg: 7, cd: 0.085, swing: 0.14, shape: 'smg', color: '#cfd8e3', kick: 15, sfx: 'shoot', proj: { type: 'bullet', speed: 850, r: 2.5, life: 0.7, count: 1, spread: 0.09 } },
  { id: 18, name: 'Автомат', cat: 'ranged', dmg: 14, cd: 0.13, swing: 0.15, shape: 'rifle', color: '#cfd8e3', kick: 30, sfx: 'shoot', proj: { type: 'bullet', speed: 950, r: 3, life: 0.9, count: 1, spread: 0.04 } },
  { id: 19, name: 'Миниган', cat: 'ranged', dmg: 9, cd: 0.055, swing: 0.15, shape: 'minigun', color: '#cfd8e3', kick: 25, slow: 0.6, sfx: 'shoot', proj: { type: 'bullet', speed: 900, r: 3, life: 0.9, count: 1, spread: 0.13 } },
  { id: 20, name: 'Снайперка', cat: 'ranged', dmg: 80, cd: 1.5, swing: 0.35, shape: 'sniper', color: '#cfd8e3', kick: 300, shake: 5, sfx: 'sniper', pierce: 3, proj: { type: 'bullet', speed: 2400, r: 3.5, life: 1.2, count: 1, spread: 0 } },
  { id: 21, name: 'Лук', cat: 'ranged', dmg: 28, cd: 0.55, swing: 0.25, shape: 'bow', color: '#8b5a2b', sfx: 'bow', proj: { type: 'arrow', speed: 820, grav: 650, r: 3, life: 3, count: 1, spread: 0.02 } },
  { id: 22, name: 'Арбалет', cat: 'ranged', dmg: 45, cd: 0.95, swing: 0.3, shape: 'crossbow', color: '#8b5a2b', kick: 90, sfx: 'bow', knock: 420, proj: { type: 'arrow', speed: 1150, grav: 250, r: 3.5, life: 3, count: 1, spread: 0 } },
  { id: 23, name: 'Огнемёт', cat: 'ranged', dmg: 5, cd: 0.045, swing: 0.15, shape: 'flamer', color: '#ff8c2a', sfx: 'flame', proj: { type: 'flame', speed: 430, life: 0.42, r: 7, count: 1, spread: 0.12 } },
  { id: 24, name: 'Лазер', cat: 'ranged', dmg: 4, cd: 0.05, swing: 0.15, shape: 'laser', color: '#ff3d6e', sfx: 'laser', proj: { type: 'laser', len: 520, count: 1 } },
  { id: 25, name: 'Плазмаган', cat: 'ranged', dmg: 26, cd: 0.38, swing: 0.2, shape: 'plasma', color: '#7dff5c', kick: 60, sfx: 'plasma', proj: { type: 'plasma', speed: 540, r: 6, life: 1.6, explode: 46, count: 1, spread: 0.03 } },
  { id: 26, name: 'Гранатомёт', cat: 'heavy', dmg: 45, cd: 1.1, swing: 0.3, ammo: 8, shape: 'launcher', color: '#34495e', kick: 160, shake: 4, sfx: 'thump', proj: { type: 'grenade', speed: 640, grav: 900, r: 5, life: 3, explode: 95, count: 1, spread: 0 } },
  { id: 27, name: 'РПГ', cat: 'heavy', dmg: 85, cd: 1.7, swing: 0.35, ammo: 5, shape: 'rpg', color: '#4b5a3a', kick: 220, shake: 6, sfx: 'rocket', proj: { type: 'rocket', speed: 800, r: 6, life: 2.5, explode: 140, count: 1, spread: 0 } },
  { id: 28, name: 'Граната', cat: 'heavy', dmg: 70, cd: 0.9, swing: 0.3, ammo: 5, thrown: true, shape: 'grenade', color: '#2e7d32', sfx: 'throw', proj: { type: 'grenade', speed: 480, grav: 1300, r: 5, life: 1.6, explode: 110, bounce: true, fuse: true, count: 1, spread: 0 } },
  { id: 29, name: 'Динамит', cat: 'heavy', dmg: 120, cd: 1.5, swing: 0.35, ammo: 3, thrown: true, shape: 'dynamite', color: '#c0392b', sfx: 'throw', proj: { type: 'dynamite', speed: 400, grav: 1300, r: 6, life: 2.2, explode: 170, bounce: true, fuse: true, count: 1, spread: 0 } },
  { id: 30, name: 'Коктейль Молотова', cat: 'heavy', dmg: 8, cd: 1.2, swing: 0.3, ammo: 4, thrown: true, shape: 'molotov', color: '#ff8c2a', sfx: 'throw', proj: { type: 'molotov', speed: 520, grav: 1200, r: 5, life: 3, fire: true, count: 1, spread: 0 } },
];
const WPN = id => WEAPONS[(id || 1) - 1] || WEAPONS[0];

// =============================== БЛОКИ (50) ===============================
const P = (key, label, def, min = 0, max = 100, step = 1) => ({ key, label, def, min, max, step, type: 'num' });
const SEL = (key, label, def, options) => ({ key, label, def, options, type: 'sel' });
const numOpts = (a, b, zeroLabel) => { const o = []; if (zeroLabel) o.push({ v: 0, label: zeroLabel }); for (let i = a; i <= b; i++) o.push({ v: i, label: String(i) }); return o; };
const keyOpts = zeroLabel => { const o = []; if (zeroLabel) o.push({ v: 0, label: zeroLabel }); KEY_NAMES.forEach((n, i) => o.push({ v: i + 1, label: n })); return o; };
const chOpts = zeroLabel => { const o = []; if (zeroLabel) o.push({ v: 0, label: zeroLabel }); for (let i = 1; i <= 9; i++) o.push({ v: i, label: 'Канал ' + i }); return o; };
const weaponOpts = () => [{ v: 0, label: 'Случайное' }].concat(WEAPONS.map(w => ({ v: w.id, label: w.name })));
function blk(key, name, cat, o) { return Object.assign({ key, name, cat, solid: false, rotatable: false, anim: false, hp: 0, params: [], info: '', color: '#888' }, o); }

const BLOCKS = [
  // ---------- СТРОЙКА (17) ----------
  blk('dirt', 'Земля', 'build', { solid: true, hp: 60, color: '#7a5230', info: 'Разрушается взрывами' }),
  blk('grass', 'Трава', 'build', { solid: true, hp: 60, color: '#5fb84a', info: 'Разрушается взрывами' }),
  blk('stone', 'Камень', 'build', { solid: true, hp: 150, color: '#8a8f98', info: 'Прочный, но разрушаемый' }),
  blk('brick', 'Кирпич', 'build', { solid: true, hp: 100, color: '#b04a3e' }),
  blk('metal', 'Металл', 'build', { solid: true, color: '#98a4b2', info: 'Неразрушимый' }),
  blk('ice', 'Лёд', 'build', { solid: true, hp: 40, color: '#a8e4ff', ice: true, info: 'Скользкий' }),
  blk('sand', 'Песок', 'build', { solid: true, hp: 40, color: '#e8d48a' }),
  blk('wood', 'Доски', 'build', { solid: true, hp: 80, color: '#a9743f' }),
  blk('glass', 'Стекло', 'build', { solid: true, hp: 15, color: 'rgba(190,235,255,0.5)', info: 'Легко разбить' }),
  blk('concrete', 'Бетон', 'build', { solid: true, hp: 200, color: '#b4b4ac' }),
  blk('platform', 'Платформа', 'build', { solid: 'oneway', color: '#c98a4b', info: 'Сквозь неё можно запрыгнуть снизу. S / ↓ — спрыгнуть' }),
  blk('gold', 'Золото', 'build', { solid: true, color: '#f4c542' }),
  blk('diamond', 'Алмаз', 'build', { solid: true, color: '#6fe3e8' }),
  blk('obsidian', 'Обсидиан', 'build', { solid: true, color: '#2a2244' }),
  blk('lab', 'Лаборатория', 'build', { solid: true, color: '#3b4d70' }),
  blk('checker', 'Шахматка', 'build', { solid: true, color: '#8e8e94' }),
  blk('hedge', 'Забор', 'build', { solid: true, hp: 40, color: '#6b4a2b' }),
  // ---------- ДЕКОР (4) ----------
  blk('lantern', 'Фонарь', 'deco', { anim: true, color: '#ffe08a', info: 'Не твёрдый, только украшение' }),
  blk('bush', 'Куст', 'deco', { color: '#4caf50' }),
  blk('flower', 'Цветы', 'deco', { color: '#ff7ab8' }),
  blk('torch', 'Факел', 'deco', { anim: true, color: '#ff9a3c' }),
  // ---------- ОПАСНОСТЬ (15) ----------
  blk('spikes', 'Шипы', 'hazard', { rotatable: true, anim: true, color: '#cfd6e0', info: 'Выдвигаются и прячутся. Скорость 0 — всегда выдвинуты', params: [P('speed', 'Скорость (движ/сек)', 0.2, 0, 5, 0.05), P('dmg', 'Урон', 20, 0, 500), P('phase', 'Сдвиг фазы', 0, 0, 1, 0.05)] }),
  blk('saw', 'Пила', 'hazard', { anim: true, color: '#aab2be', params: [P('dmg', 'Урон', 25, 0, 500)] }),
  blk('lava', 'Лава', 'hazard', { anim: true, color: '#ff6a1a', params: [P('dmg', 'Урон в секунду', 60, 0, 500)] }),
  blk('acid', 'Кислота', 'hazard', { anim: true, color: '#7dff3c', info: 'Замедляет', params: [P('dmg', 'Урон в секунду', 40, 0, 500)] }),
  blk('thorns', 'Колючки', 'hazard', { rotatable: true, color: '#4f7a2a', params: [P('dmg', 'Урон', 10, 0, 500)] }),
  blk('laser', 'Лазер', 'hazard', { rotatable: true, anim: true, color: '#ff3355', info: 'Луч до первой стены. Период 0 — всегда включён', params: [P('on', 'Включён (сек)', 1.5, 0, 30, 0.1), P('off', 'Выключен (сек)', 1.5, 0, 30, 0.1), P('dmg', 'Урон в секунду', 70, 0, 500)] }),
  blk('flamer', 'Огнемёт-ловушка', 'hazard', { rotatable: true, anim: true, color: '#ff8c2a', params: [P('on', 'Включён (сек)', 2, 0, 30, 0.1), P('off', 'Выключен (сек)', 1.5, 0, 30, 0.1), P('len', 'Длина (клетки)', 5, 1, 15), P('dmg', 'Урон в секунду', 50, 0, 500)] }),
  blk('tesla', 'Тесла-поле', 'hazard', { anim: true, color: '#6ad9ff', info: 'Бьёт током всех вокруг', params: [P('radius', 'Радиус (клетки)', 3, 1, 8, 0.5), P('dmg', 'Урон в секунду', 35, 0, 500)] }),
  blk('turret', 'Турель', 'hazard', { anim: true, color: '#55606e', info: 'Стреляет в ближайшего игрока', params: [P('rate', 'Выстрелов в секунду', 2, 0.2, 10, 0.1), P('dmg', 'Урон', 10, 0, 500), P('range', 'Дальность (клетки)', 12, 2, 30)] }),
  blk('dart', 'Стреломёт', 'hazard', { rotatable: true, anim: true, color: '#7a6248', params: [P('interval', 'Интервал (сек)', 2, 0.2, 20, 0.1), P('dmg', 'Урон', 18, 0, 500), P('speed', 'Скорость', 500, 100, 2000, 10)] }),
  blk('mine', 'Мина', 'hazard', { anim: true, color: '#e5533d', params: [P('radius', 'Радиус взрыва', 80, 20, 240, 5), P('dmg', 'Урон', 60, 0, 500), P('respawn', 'Перезарядка (сек)', 4, 0, 60)] }),
  blk('gas', 'Ядовитый газ', 'hazard', { anim: true, color: '#9be86a', params: [P('dmg', 'Урон в секунду', 20, 0, 500)] }),
  blk('boulder', 'Каток валунов', 'hazard', { rotatable: true, anim: true, color: '#5a5f6a', info: 'Пускает валуны в сторону стрелки', params: [P('interval', 'Интервал (сек)', 3, 0.5, 30, 0.1), P('dmg', 'Урон', 30, 0, 500)] }),
  blk('crusher', 'Пресс', 'hazard', { anim: true, color: '#7d8794', info: 'Бьёт вниз, когда кто-то под ним', params: [P('depth', 'Глубина (клетки)', 6, 1, 12), P('dmg', 'Урон', 45, 0, 500), P('speed', 'Скорость', 10, 2, 30)] }),
  blk('spikeball', 'Шар с шипами', 'hazard', { anim: true, color: '#aab2be', params: [P('dmg', 'Урон', 35, 0, 500)] }),
  // ---------- МЕХАНИЗМЫ (14) ----------
  blk('key', 'Ключ', 'item', { anim: true, color: '#f6d43c', params: [SEL('key', 'Цвет', 1, keyOpts()), P('respawn', 'Перезарядка (сек), 0 — один раз', 6, 0, 120)] }),
  blk('door', 'Дверь', 'item', { solid: true, anim: true, color: '#8d97a5', info: 'Открывается ключом, каналом или разрушается', params: [SEL('key', 'Нужен ключ', 0, keyOpts('Без ключа')), P('channel', 'Канал (0 — нет)', 0, 0, 9), P('hp', 'Прочность (0 — неразрушимая)', 120, 0, 2000, 10), SEL('stay', 'После ключа', 1, [{ v: 1, label: 'Осталась открытой' }, { v: 0, label: 'Закрылась через время' }]), P('openTime', 'Открыта (сек)', 3, 0.5, 30, 0.5)] }),
  blk('phantom', 'Фантом-блок', 'item', { solid: true, anim: true, color: 'rgba(200,150,250,0.5)', info: 'Исчезает навсегда, когда найден ключ этого цвета', params: [SEL('key', 'Исчезает при ключе', 1, keyOpts())] }),
  blk('finish', 'Финиш', 'item', { anim: true, color: '#ffd93d', info: 'Кто первый коснулся — победил (режим «Гонка»)' }),
  blk('checkpoint', 'Чекпоинт', 'item', { anim: true, color: '#4cd964', info: 'Точка возрождения после смерти' }),
  blk('spawn1', 'Спавн игрока 1', 'item', { color: '#4da3ff' }),
  blk('spawn2', 'Спавн игрока 2', 'item', { color: '#ff5c5c' }),
  blk('crate', 'Ящик с оружием', 'item', { anim: true, color: '#a9743f', params: [SEL('weapon', 'Оружие', 0, weaponOpts()), P('respawn', 'Перезарядка (сек)', 6, 0, 120)] }),
  blk('medkit', 'Аптечка', 'item', { anim: true, color: '#f4f6f8', params: [P('heal', 'Лечение', 40, 5, 200, 5), P('respawn', 'Перезарядка (сек)', 8, 0, 120)] }),
  blk('trampoline', 'Батут', 'item', { solid: true, anim: true, color: '#ff5c8a', params: [P('power', 'Сила прыжка', 1000, 400, 1800, 20)] }),
  blk('conveyor', 'Конвейер', 'item', { solid: true, rotatable: true, anim: true, color: '#55606e', info: 'Толкаает в сторону полосок', params: [P('speed', 'Скорость', 180, 0, 400, 10)] }),
  blk('portal', 'Портал', 'item', { anim: true, color: '#ff5c8a', info: 'Телепорт к следующему порталу той же пары', params: [SEL('pair', 'Пара', 1, numOpts(1, 4))] }),
  blk('button', 'Кнопка', 'item', { anim: true, color: '#e5533d', info: 'Канал активен, пока на ней кто-то стоит', params: [P('channel', 'Канал', 1, 1, 9)] }),
  blk('lever', 'Рычаг', 'item', { anim: true, color: '#39e6ff', info: 'Включает канал. Нажми S / ↓ рядом', params: [P('channel', 'Канал', 1, 1, 9)] }),
];
const B = {}; BLOCKS.forEach((b, i) => B[b.key] = i + 1);
const CATS = [['all', 'Все'], ['build', 'Стройка'], ['deco', 'Декор'], ['hazard', 'Опасность'], ['item', 'Механизмы']];
function defProps(id) {
  const d = BLOCKS[id - 1], p = {};
  if (d.rotatable) p.rot = 0;
  d.params.forEach(q => p[q.key] = q.def);
  return p;
}

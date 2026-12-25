'use strict';
const UI = {
  current: null, screens: {},
  init() { for (const k of ['menu', 'lobby', 'skins', 'editor']) { const d = el(`<div class="screen hidden" id="scr-${k}"></div>`); $('#ui').appendChild(d); this.screens[k] = d; } },
  show(name) { this.current = name; for (const k in this.screens) this.screens[k].classList.toggle('hidden', k !== name); },
};
const NULLC = Object.freeze({ left: false, right: false, up: false, down: false, atk: false, upHit: false, atkHit: false, downHit: false, prevHit: false, nextHit: false });
const CAUSES = { melee: 'ближний бой', proj: 'выстрел', explode: 'взрыв', spike: 'шипы', saw: 'пила', crush: 'пресс', hazard: 'ловушка', fire: 'огонь' };
const MODE_NAMES = { duel: 'Дуэль', race: 'Гонка' };
function allMaps() {
  return BUILTIN.map(b => ({ id: 'b_' + b.key, name: b.name, map: b.map, builtin: true }))
    .concat(Object.entries(UserLevels.all()).map(([id, m]) => ({ id, name: m.name, map: m, builtin: false })));
}
const Lobby = { mode: 'duel', mapId: 'b_arena', p2bot: false, botLevel: 1, target: 5, skins: [PRESET_SKINS[0].id, PRESET_SKINS[1].id], loadouts: [[3, 13], [4, 15]] };

const Game = {
  canvas: null, ctx: null, W: 0, H: 0, dpr: 1, screen: 'menu',
  world: null, players: [], bots: [], projs: [], fires: [], beams: [], explosions: [], particles: new Particles(),
  cam: { x: 0, y: 0, z: 1 }, shake: 0, state: 'play', count: 0, lastCount: 4, score: [0, 0], target: 5, msgs: [], time: 0, mode: 'duel',
  demo: false, test: false, winner: null, overT: 0, resultShown: false, hintT: 0, hitMark: 0, opts: null, pauseM: null,

  init() {
    this.canvas = $('#game'); this.ctx = this.canvas.getContext('2d'); this.resize(); addEventListener('resize', () => this.resize());
  },
  resize() { this.dpr = Math.min(2, window.devicePixelRatio || 1); this.W = innerWidth; this.H = innerHeight; this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr); },
  randomLoadout() { const n = randi(2, 3), ids = new Set(); while (ids.size < n) ids.add(randi(2, WEAPONS.length)); return [...ids]; },

  // ---------- запуск ----------
  freeSpot(pos) {
    const w = this.world, fake = { dropping: 0, h: 44, py: -1e9 }; let n = 0;
    while (n++ < 40) { let hit = false; for (let ty = Math.floor(pos.y / TILE); ty <= Math.floor((pos.y + 43) / TILE); ty++) for (let tx = Math.floor(pos.x / TILE); tx <= Math.floor((pos.x + 17) / TILE); tx++) if (w.solid(tx, ty, fake, 'side')) hit = true; if (!hit) break; pos.y -= TILE; }
    return pos;
  },
  pickSpawn(idx) {
    const w = this.world; let c; const list = w.spawnPts[idx];
    if (list.length) c = pick(list);
    else if (w.spawnPts[0].length) { const a = pick(w.spawnPts[0]); c = idx === 0 ? a : { x: w.w - 2 - a.x, y: a.y }; }
    else c = { x: idx === 0 ? 2 : w.w - 3, y: 0 };
    return this.freeSpot({ x: c.x * TILE + 7, y: c.y * TILE + TILE - 44 });
  },
  startMatch(map, opts = {}) {
    const m = clone(map), world = new World(m);
    this.map = m; this.world = world; this.mode = (m.mode === 'race' && world.hasFinish && !opts.demo) ? 'race' : 'duel';
    this.demo = !!opts.demo; this.test = !!opts.test; this.opts = Object.assign({}, opts, { map: m });
    this.projs = []; this.fires = []; this.beams = []; this.explosions = []; this.msgs = []; this.particles.clear();
    this.state = 'count'; this.count = this.demo ? 0.01 : 3.2; this.lastCount = 4; this.score = [0, 0]; this.time = 0; this.target = opts.target || 5;
    this.winner = null; this.overT = 0; this.resultShown = false; this.hintT = 14; this.shake = 0; this.hitMark = 0;
    this.players = []; this.bots = [];
    const sp = [this.pickSpawn(0), this.pickSpawn(1)];
    for (let i = 0; i < 2; i++) {
      const bot = !!opts.bot[i]; const ctrl = bot ? new Bot(i, opts.botLevel || 1) : new KeyCtrl(i);
      const skin = normSkin((opts.skins && opts.skins[i]) || PRESET_SKINS[i]);
      const p = new Player(i, sp[i].x, sp[i].y, skin, (opts.loadouts && opts.loadouts[i]) || [], ctrl, i === 0 ? 'Игрок 1' : (bot ? 'Бот' : 'Игрок 2'));
      if (bot) this.bots.push(ctrl); this.players.push(p);
    }
    this.cam.x = (sp[0].x + sp[1].x) / 2 + 9; this.cam.y = sp[0].y; this.cam.z = 1; this.updateCam(1);
    UI.show(null); this.screen = 'game';
  },
  startDemo() { this.startMatch(BUILTIN[0].map, { demo: true, bot: [true, true], botLevel: 2, skins: [pick(PRESET_SKINS), pick(PRESET_SKINS)], loadouts: [this.randomLoadout(), this.randomLoadout()] }); },
  startTest(map) { this.startMatch(map, { test: true, bot: [false, false], skins: [PRESET_SKINS[0], PRESET_SKINS[1]], loadouts: [this.randomLoadout(), this.randomLoadout()], target: 3 }); },
  stop() { if (this.pauseM) { this.pauseM.close(); this.pauseM = null; } this.world = null; this.players = []; this.bots = []; },
  showMenu() {
    UI.show('menu'); this.screen = 'menu'; const r = UI.screens.menu; r.innerHTML = ''; r.className = 'screen menu';
    if (this.world && !this.demo) this.stop();
    r.appendChild(el(`<div class="title">STICK ARENA</div><div class="subtitle">Битвы стикменов: 30 видов оружия · 50 блоков · свой редактор карт и скинов</div>`));
    const mk = (label, cls, fn) => r.appendChild(button(label, cls, () => { Sfx.ready(); Sfx.play('click'); fn(); }));
    mk('⚔  Играть', 'primary', () => this.showLobby());
    mk('🛠  Редактор карт', '', () => Editor.open());
    mk('🎨  Скины', '', () => SkinsUI.open(() => this.showMenu()));
    mk('❓  Как играть', '', () => this.showHelp());
    r.appendChild(el(`<div class="foot">2 игрока на одной клавиатуре · Esc — пауза · M — звук</div>`));
    if (!this.demo) this.startDemo();
  },
  showHelp() {
    const m = modal(`<h2>Управление</h2><div class="controls-table">
      <div class="p1"><b>Игрок 1</b><br>Движение: <span class="kbd">A</span><span class="kbd">D</span> · Прыжок: <span class="kbd">W</span> · Вниз: <span class="kbd">S</span><br>Атака: <span class="kbd">F</span> · Смена оружия: <span class="kbd">Q</span><span class="kbd">E</span></div>
      <div class="p2"><b>Игрок 2</b><br>Движение: <span class="kbd">←</span><span class="kbd">→</span> · Прыжок: <span class="kbd">↑</span> · Вниз: <span class="kbd">↓</span><br>Атака: <span class="kbd">K</span> или <span class="kbd">/</span> · Оружие: <span class="kbd">,</span><span class="kbd">.</span></div></div>
      <h3 style="margin-top:14px">Советы</h3><div class="muted" style="line-height:1.6">• В «Дуэли» побеждает тот, кто первым наберёт нужное число побед.<br>• В «Гонке» собирай ключи, открывай двери и беги к финишу — можно мешать сопернику.<br>• Рычаги включаются кнопкой «вниз», через платформы можно спрыгнуть тоже кнопкой «вниз».<br>• Световой меч отражает пули, кувалда отбрасывает далеко, взрывы ломают стены.<br>• <span class="kbd">Esc</span> — пауза, <span class="kbd">M</span> — вкл/выкл звук.</div><div class="modal-actions"></div>`);
    m.box.querySelector('.modal-actions').appendChild(button('Понятно', 'primary', m.close));
  },

  // ---------- лобби ----------
  showLobby() {
    UI.show('lobby'); this.screen = 'lobby'; const r = UI.screens.lobby; r.innerHTML = ''; r.className = 'screen';
    const maps = allMaps(); if (!maps.find(m => m.id === Lobby.mapId)) Lobby.mapId = maps[0].id;
    r.appendChild(el(`<div class="topbar"><button class="btn" id="lb-back">← Назад</button><h2>Настройка матча</h2><div class="spacer"></div></div>`));
    const body = el(`<div class="lobby"><div class="panel col"><h3>Режим</h3><div class="row" id="lb-modes"></div><h3 style="margin-top:12px">Карта</h3><div class="maplist scroll" id="lb-maps"></div><div class="muted" id="lb-note" style="margin-top:6px"></div></div>
      <div class="col"><div class="panel"><h3>Игроки</h3><div class="players" id="lb-players"></div><div class="row" id="lb-target" style="margin-top:12px"></div></div>
      <div class="panel col" style="flex:1;min-height:0"><h3>Оружие — выбери до 3 у каждого</h3><div class="players scroll"><div id="lb-w0"></div><div id="lb-w1"></div></div></div></div></div>`);
    r.appendChild(body);
    const foot = el(`<div class="lobbyfoot"></div>`); foot.appendChild(button('▶  НАЧАТЬ ИГРУ', 'primary', () => { Sfx.ready(); Sfx.play('go'); this.startFromLobby(); }));
    foot.appendChild(button('🛠 Создать свою карту', '', () => Editor.open())); r.appendChild(foot);
    $('#lb-back').onclick = () => this.showMenu();
    // режим
    const modes = $('#lb-modes'); ['duel', 'race'].forEach(md => modes.appendChild(button(MODE_NAMES[md], Lobby.mode === md ? 'active' : '', () => {
      Lobby.mode = md; if (md === 'race') { const cur = maps.find(m => m.id === Lobby.mapId); if (cur.map.mode !== 'race') { const f = maps.find(m => m.map.mode === 'race'); if (f) Lobby.mapId = f.id; } } this.showLobby();
    })));
    // карты
    const ml = $('#lb-maps');
    maps.filter(m => Lobby.mode === 'all' || true).sort((a, b) => (b.map.mode === Lobby.mode) - (a.map.mode === Lobby.mode) || a.name.localeCompare(b.name)).forEach(m => {
      const card = el(`<div class="mapcard ${m.id === Lobby.mapId ? 'active' : ''}"></div>`);
      card.appendChild(mapThumb(m.map, 170));
      card.appendChild(el(`<div class="nm">${esc(m.name)}</div><div class="tag">${MODE_NAMES[m.map.mode]} · ${m.builtin ? 'встроенная' : 'твоя'} · ${m.map.w}×${m.map.h}</div>`));
      card.onclick = () => { Lobby.mapId = m.id; this.showLobby(); };
      if (!m.builtin) card.appendChild(button('✎ изменить', 'small', e => { e.stopPropagation(); Editor.open(m.map, m.id); }));
      ml.appendChild(card);
    });
    const cur = maps.find(m => m.id === Lobby.mapId);
    $('#lb-note').textContent = cur.map.mode !== Lobby.mode ? `Эта карта сделана для режима «${MODE_NAMES[cur.map.mode]}», но играть можно в любом режиме.` : '';
    // игроки
    const pl = $('#lb-players');
    for (let i = 0; i < 2; i++) {
      const skins = SkinStore.list(); let si = Math.max(0, skins.findIndex(s => s.id === Lobby.skins[i]));
      const card = el(`<div class="pcard p${i + 1}"><h4 style="color:${i === 0 ? 'var(--p1)' : 'var(--p2)'}">Игрок ${i + 1}</h4><div class="skinpick"></div><div class="row"></div></div>`);
      const sp = card.querySelector('.skinpick'), thumb = el('<canvas></canvas>');
      const draw = () => { const old = sp.querySelector('canvas'); const ic = skinIcon(skins[si], 64, 84, { weapon: Lobby.loadouts[i][0] || 3 }); if (old) old.replaceWith(ic); else sp.appendChild(ic); };
      sp.appendChild(button('◀', 'icon', () => { si = (si - 1 + skins.length) % skins.length; Lobby.skins[i] = skins[si].id; draw(); }));
      sp.appendChild(thumb); draw();
      sp.appendChild(button('▶', 'icon', () => { si = (si + 1) % skins.length; Lobby.skins[i] = skins[si].id; draw(); }));
      const rw = card.querySelector('.row');
      if (i === 1) {
        rw.appendChild(button(Lobby.p2bot ? 'Человек' : 'Бот вместо игрока 2', 'small', () => { Lobby.p2bot = !Lobby.p2bot; this.showLobby(); }));
        if (Lobby.p2bot) { const sel = el(`<select><option value="1">Бот: лёгкий</option><option value="2">Бот: средний</option><option value="3">Бот: сложный</option></select>`); sel.value = Lobby.botLevel; sel.onchange = () => Lobby.botLevel = +sel.value; rw.appendChild(sel); }
      } else rw.appendChild(el('<span class="muted">WASD + F, Q, E</span>'));
      if (i === 1 && !Lobby.p2bot) rw.appendChild(el('<span class="muted">Стрелки + K, , .</span>'));
      const link = button('🎨 Создать скин', 'small', () => SkinsUI.open(() => this.showLobby())); rw.appendChild(link);
      pl.appendChild(card);
    }
    // счёт
    const tg = $('#lb-target'); tg.innerHTML = '';
    if (Lobby.mode === 'duel') { tg.appendChild(el('<span class="muted">Побед до:</span>')); [3, 5, 10].forEach(n => tg.appendChild(button(n, 'small' + (Lobby.target === n ? 'active' : ''), () => { Lobby.target = n; this.showLobby(); }))); }
    else tg.appendChild(el('<span class="muted">Побеждает тот, кто первым коснётся финиша. Смерть = возврат на чекпоинт.</span>'));
    // оружие
    for (let i = 0; i < 2; i++) {
      const box = $('#lb-w' + i); const lo = Lobby.loadouts[i];
      box.appendChild(el(`<div class="row" style="justify-content:space-between"><b style="color:${i === 0 ? 'var(--p1)' : 'var(--p2)'}">Игрок ${i + 1}${i === 1 && Lobby.p2bot ? ' (бот)' : ''}</b><span class="row"><button class="btn small" data-a="rand">🎲 Случайно</button><button class="btn small" data-a="clear">Очистить</button></span></div>`));
      box.querySelector('[data-a=rand]').onclick = () => { Lobby.loadouts[i] = this.randomLoadout(); this.showLobby(); };
      box.querySelector('[data-a=clear]').onclick = () => { Lobby.loadouts[i] = []; this.showLobby(); };
      [['melee', 'Ближний бой'], ['ranged', 'Стрельба'], ['heavy', 'Тяжёлое']].forEach(([cat, label]) => {
        box.appendChild(el(`<div class="wcat">${label}</div>`)); const grid = el('<div class="wgrid"></div>');
        WEAPONS.filter(w => w.cat === cat).forEach(w => {
          const sel = lo.includes(w.id), it = el(`<div class="wslot ${sel ? 'sel p' + (i + 1) : ''}" title="${esc(w.name)} — урон ${w.dmg}${w.ammo ? ', зарядов ' + w.ammo : ''}${w.info ? '. ' + esc(w.info) : ''}"></div>`);
          it.appendChild(weaponIcon(w.id)); if (sel) it.appendChild(el(`<span class="n">${lo.indexOf(w.id) + 1}</span>`));
          it.onclick = () => { const k = lo.indexOf(w.id); if (k >= 0) lo.splice(k, 1); else if (lo.length < 3) lo.push(w.id); else { lo.shift(); lo.push(w.id); } this.showLobby(); };
          grid.appendChild(it);
        });
        box.appendChild(grid);
      });
    }
  },
  startFromLobby() {
    const m = allMaps().find(x => x.id === Lobby.mapId) || allMaps()[0];
    this.startMatch(m.map, { skins: [SkinStore.get(Lobby.skins[0]), SkinStore.get(Lobby.skins[1])], loadouts: [Lobby.loadouts[0], Lobby.loadouts[1]], bot: [false, Lobby.p2bot], botLevel: Lobby.botLevel, target: Lobby.target });
    if (m.map.mode !== this.mode) toast(this.mode === 'duel' ? 'На карте нет финиша — играем в Дуэль' : '');
  },

  // ---------- события матча ----------
  respawn(p) {
    const pos = (this.mode === 'race' && p.cpPos) ? p.cpPos : this.pickSpawn(p.idx);
    p.x = pos.x; p.y = pos.y; p.vx = 0; p.vy = 0; p.alive = true; p.hp = p.maxHp; p.inv = 2; p.slot = 0; p.deadT = 0; p.slots.forEach(id => p.refill(id)); p.burn = 0;
    this.particles.burst(p.x + 9, p.y + 22, 16, p.skin.glow || '#fff', 160, 0.5, 2);
  },
  onDeath(p, cause) {
    if (this.mode === 'duel') {
      const o = this.players[1 - p.idx]; if (o) { o.stats.kills++; this.score[o.idx]++; }
      this.msg(`${o ? o.name : 'Мир'} выбил ${p.name} (${CAUSES[cause] || 'ловушка'})`, o ? o.idx : -1);
      if (o && this.score[o.idx] >= this.target) this.endMatch(o);
    } else this.msg(`${p.name} погиб — возврат на чекпоинт`, p.idx);
  },
  onFinish(p) { if (this.mode !== 'race' || this.state !== 'play') return; this.msg(`${p.name} добрался до финиша!`, p.idx); this.endMatch(p); },
  endMatch(w) { this.state = 'over'; this.overT = 0; this.winner = w; this.resultShown = false; if (!this.demo) Sfx.play('win'); },
  pause() { if (this.state !== 'play' && this.state !== 'count') return; this.prevState = this.state; this.state = 'pause'; const m = modal(`<h2>Пауза</h2><div class="modal-actions"></div>`, false); this.pauseM = m; const a = m.box.querySelector('.modal-actions');
    a.appendChild(button('Продолжить', 'primary', () => this.resume())); a.appendChild(button('Рестарт', '', () => { m.close(); this.pauseM = null; this.startMatch(this.opts.map, this.opts); }));
    a.appendChild(button(this.test ? 'В редактор' : 'В меню', 'danger', () => { m.close(); this.pauseM = null; this.test ? this.backToEditor() : this.showMenu(); })); },
  resume() { if (this.pauseM) { this.pauseM.close(); this.pauseM = null; } this.state = this.prevState || 'play'; Input.pressed = {}; },
  backToEditor() { this.stop(); Editor.open(); },
  onEsc() {
    if (this.screen === 'lobby') return this.showMenu();
    if (this.screen === 'skins') return SkinsUI.onBack && SkinsUI.onBack();
    if (this.screen !== 'game') return;
    if (this.state === 'play' || this.state === 'count') this.pause(); else if (this.state === 'pause') this.resume();
  },
  showResult() {
    const w = this.winner, a = this.players[0], b = this.players[1];
    const m = modal(`<h2 style="color:${w.idx === 0 ? '#4da3ff' : '#ff5c5c'}">${esc(w.name)} победил!</h2>
      <div class="stats"><div class="l" style="color:#4da3ff">${esc(a.name)}</div><div class="v">счёт</div><div class="r" style="color:#ff5c5c">${esc(b.name)}</div>
      <div class="l">${this.score[0]}</div><div class="v">победы</div><div class="r">${this.score[1]}</div>
      <div class="l">${a.stats.dmg | 0}</div><div class="v">урон</div><div class="r">${b.stats.dmg | 0}</div>
      <div class="l">${a.stats.deaths}</div><div class="v">смерти</div><div class="r">${b.stats.deaths}</div></div><div class="modal-actions"></div>`);
    const act = m.box.querySelector('.modal-actions');
    act.appendChild(button('Реванш', 'primary', () => { m.close(); this.startMatch(this.opts.map, this.opts); }));
    act.appendChild(button(this.test ? 'В редактор' : 'В меню', '', () => { m.close(); this.test ? this.backToEditor() : this.showMenu(); }));
  },
  msg(text, idx) { this.msgs.unshift({ text, t: 4, color: idx === 0 ? '#9dcbff' : idx === 1 ? '#ffb3b3' : '#fff' }); if (this.msgs.length > 4) this.msgs.length = 4; },
  sfxAt(name) { if (this.screen === 'game' && !this.demo) Sfx.play(name); },
  shakeAt(n) { this.shake = Math.min(14, this.shake + n); },
  markHit() { this.hitMark = 0.25; },
  spawnProj(p) { this.projs.push(p); },
  countProj(type, src) { return this.projs.filter(p => p.type === type && p.src === src && !p.dead).length; },
  explode(x, y, r, dmg, owner) {
    this.explosions.push(new Explosion(x, y, r)); this.shakeAt(r / 10); this.sfxAt('explode');
    for (const p of this.players) {
      if (!p.alive) continue; const d = Math.hypot(p.x + p.w / 2 - x, p.y + p.h / 2 - y); if (d > r + 14) continue;
      const f = 1 - clamp(d / (r + 14), 0, 1) * 0.6, a = Math.atan2(p.y + p.h / 2 - y, p.x + p.w / 2 - x), self = p.idx === owner;
      if (p.hurt(dmg * f * (self ? 0.45 : 1), Math.cos(a) * 520 * f, Math.sin(a) * 520 * f - 220 * f, 'explode', 0.4, this) && !self && owner >= 0) this.players[owner].stats.dmg += dmg * f;
    }
    const w = this.world;
    for (let ty = Math.max(0, Math.floor((y - r) / TILE)); ty <= Math.min(w.h - 1, Math.floor((y + r) / TILE)); ty++) for (let tx = Math.max(0, Math.floor((x - r) / TILE)); tx <= Math.min(w.w - 1, Math.floor((x + r) / TILE)); tx++) {
      const id = w.grid[ty * w.w + tx]; if (!id) continue; const d = BLOCKS[id - 1]; if (!(d.hp || d.key === 'door')) continue;
      if (Math.hypot(tx * TILE + 16 - x, ty * TILE + 16 - y) < r * 0.85) w.hitTile(tx, ty, dmg * 0.9, this);
    }
    this.particles.burst(x, y, 26, '#ff8c2a', r * 3, 0.6, 4); this.particles.burst(x, y, 14, '#555', r * 2, 0.9, 5);
  },
  fire(x, y) {
    const w = this.world;
    for (let i = 0; i < 6; i++) {
      let fx = x + rand(-36, 36), fy = y; for (let k = 0; k < 20; k++) { if (w.solid(Math.floor(fx / TILE), Math.floor((fy + 8) / TILE), null, 'side')) break; fy += 8; }
      this.fires.push(new FirePatch(fx - 15, fy - 14, rand(3, 4.5)));
    }
  },

  // ---------- игровой цикл ----------
  frame(dt) {
    this.time += dt;
    if (this.screen === 'editor' && Editor.active) { Editor.update(dt); Editor.render(); return; }
    if (this.screen === 'skins') SkinsUI.frame(dt);
    if (!this.world) { this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); drawTheme(this.ctx, this.W, this.H, THEMES[0], this.cam, this.time); return; }
    if (this.state !== 'pause') this.update(dt);
    this.render();
  },
  update(dt) {
    if (this.state === 'count') { this.count -= dt; if (this.count <= 0) { this.state = 'play'; if (!this.demo) Sfx.play('go'); } else { const c = Math.ceil(this.count); if (c !== this.lastCount) { this.lastCount = c; if (!this.demo) Sfx.play('count'); } } }
    if (this.state === 'over') { this.overT += dt; if (this.demo && this.overT > 2.5) return this.startDemo(); if (!this.demo && this.overT > 1.4 && !this.resultShown) { this.resultShown = true; this.showResult(); } }
    const live = this.state === 'play' || this.state === 'over';
    if (!this.idleGame) this.idleGame = Object.assign({}, EDIT_DUMMY, { particles: this.particles });
    this.idleGame.players = this.players;
    this.world.update(dt, live ? this : this.idleGame);
    for (const p of this.players) { const c = this.state === 'play' ? p.ctrl.get() : NULLC; p.update(dt, this, c); if (p.ctrl.end) p.ctrl.end(); }
    if (this.state === 'play') for (const b of this.bots) b.update(dt, this, this.players[b.idx]);
    for (const p of this.projs) if (!p.dead) p.update(dt, this); this.projs = this.projs.filter(p => !p.dead);
    for (const f of this.fires) f.update(dt, this); this.fires = this.fires.filter(f => f.life > 0);
    for (const e of this.explosions) e.update(dt); this.explosions = this.explosions.filter(e => !e.dead);
    for (const b of this.beams) b.life -= dt; this.beams = this.beams.filter(b => b.life > 0);
    this.particles.update(dt);
    for (const m of this.msgs) m.t -= dt; this.msgs = this.msgs.filter(m => m.t > 0);
    this.shake = Math.max(0, this.shake - dt * 30); this.hitMark = Math.max(0, this.hitMark - dt); if (this.hintT > 0) this.hintT -= dt;
    this.updateCam(dt);
  },
  updateCam(dt) {
    const ps = this.players.filter(p => p.alive || p.deadT < 4); if (!ps.length) return;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of ps) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x + p.w); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y + p.h); }
    const k = Math.min(1, dt * 4), z = clamp(Math.min(this.W / (x1 - x0 + 520), this.H / (y1 - y0 + 360)), 0.5, this.demo ? 0.9 : 1.25);
    this.cam.z += (z - this.cam.z) * k;
    let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - 40; const vw = this.W / this.cam.z, vh = this.H / this.cam.z, mw = this.world.w * TILE, mh = this.world.h * TILE;
    cx = mw > vw ? clamp(cx, vw / 2, mw - vw / 2) : mw / 2; cy = mh > vh ? clamp(cy, vh / 2, mh - vh / 2) : mh / 2;
    this.cam.x += (cx - this.cam.x) * Math.min(1, dt * 7); this.cam.y += (cy - this.cam.y) * Math.min(1, dt * 7);
  },
  fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${s < 10 ? '0' : ''}${s}`; },
  render() {
    const g = this.ctx, W = this.W, H = this.H, cam = this.cam, z = cam.z, w = this.world;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); drawTheme(g, W, H, themeById(this.map.theme), cam, this.time);
    const shx = this.shake > 0 ? rand(-this.shake, this.shake) : 0, shy = this.shake > 0 ? rand(-this.shake, this.shake) : 0;
    g.setTransform(z * this.dpr, 0, 0, z * this.dpr, (W / 2 - cam.x * z + shx) * this.dpr, (H / 2 - cam.y * z + shy) * this.dpr);
    const x0 = Math.max(0, Math.floor((cam.x - W / 2 / z) / TILE) - 1), x1 = Math.min(w.w - 1, Math.floor((cam.x + W / 2 / z) / TILE) + 1);
    const y0 = Math.max(0, Math.floor((cam.y - H / 2 / z) / TILE) - 1), y1 = Math.min(w.h - 1, Math.floor((cam.y + H / 2 / z) / TILE) + 1);
    renderTiles(g, w, x0, y0, x1, y1, w.t);
    // подсказка над рычагами
    g.font = 'bold 11px system-ui,sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,0.5)';
    for (const a of w.actives) if (BLOCKS[a.id - 1].key === 'lever') { const lx = a.x * TILE + 16, ly = a.y * TILE - 10 + Math.sin(this.time * 3) * 2; rrect(g, lx - 18, ly - 10, 36, 15, 5, 'rgba(0,0,0,0.55)'); g.fillStyle = '#fff'; g.fillText('S / ↓', lx, ly + 1); g.fillStyle = 'rgba(0,0,0,0.5)'; }
    for (const f of this.fires) f.draw(g, this.time);
    for (const p of this.players) p.draw(g, this);
    for (const p of this.projs) p.draw(g, this.time);
    for (const b of this.beams) { const a = b.life / b.max; g.save(); g.globalAlpha = a; g.shadowColor = b.color; g.shadowBlur = 16; line(g, b.x1, b.y1, b.x2, b.y2, b.color, 7); line(g, b.x1, b.y1, b.x2, b.y2, '#fff', 3); g.restore(); }
    for (const e of this.explosions) e.draw(g);
    this.particles.draw(g);
    // таблички с именами
    g.font = 'bold 11px system-ui,sans-serif'; g.textAlign = 'center';
    for (const p of this.players) if (p.alive) { g.fillStyle = p.idx === 0 ? '#4da3ff' : '#ff5c5c'; g.fillText(p.name, p.x + 9, p.y - 6); }
    if (!this.demo) this.hud();
  },
  hud() {
    const g = this.ctx, W = this.W, H = this.H; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.textBaseline = 'alphabetic';
    if (this.hitMark > 0) { g.fillStyle = `rgba(229,83,61,${this.hitMark * 0.25})`; g.fillRect(0, 0, W, H); }
    this.players.forEach(p => {
      const right = p.idx === 1, col = p.idx === 0 ? '#4da3ff' : '#ff5c5c', x0 = right ? W - 24 : 24, al = right ? 'right' : 'left';
      g.textAlign = al; g.font = 'bold 15px system-ui,sans-serif'; g.fillStyle = col; g.fillText(p.name.toUpperCase() + (p.ctrl.bot ? ' · ' + ['лёгкий', 'средний', 'сложный'][p.ctrl.level - 1] : ''), x0, 24);
      const bw = 230, bh = 14, bx = right ? W - 24 - bw : 24, by = 30, hp = clamp(p.hp / p.maxHp, 0, 1);
      rrect(g, bx - 2, by - 2, bw + 4, bh + 4, 6, 'rgba(0,0,0,0.45)');
      if (hp > 0) rrect(g, bx, by, bw * hp, bh, 5, hp > 0.5 ? '#4cd964' : hp > 0.25 ? '#ffd93d' : '#e5533d');
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 12px system-ui,sans-serif'; g.fillText(String(Math.max(0, Math.ceil(p.hp))), bx + bw / 2, by + 11);
      const size = 40, gap = 6, n = Math.max(p.slots.length, 1);
      for (let i = 0; i < n; i++) {
        const wx = right ? W - 24 - size - i * (size + gap) : 24 + i * (size + gap), wy = 54, cur = i === p.slot, wid = p.slots[i] || 1;
        rrect(g, wx, wy, size, size, 8, cur ? 'rgba(57,230,255,0.25)' : 'rgba(0,0,0,0.4)'); g.strokeStyle = cur ? '#39e6ff' : 'rgba(255,255,255,0.2)'; g.lineWidth = cur ? 2 : 1; g.strokeRect(wx + 0.5, wy + 0.5, size - 1, size - 1);
        g.save(); g.translate(wx + 15, wy + 20); drawWeapon(g, wid, 0.55); g.restore();
        const w = WPN(wid);
        if (w.ammo) { g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = 'bold 11px system-ui,sans-serif'; g.fillText(String(p.ammo[wid] || 0), wx + size - 3, wy + size - 3); }
        if (n > 1) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.textAlign = 'left'; g.font = '10px system-ui,sans-serif'; g.fillText(String(i + 1), wx + 3, wy + 11); }
      }
      if (this.mode === 'race') { let kx = right ? W - 24 - 7 : 24 + n * (size + gap) + 7; KEY_COLORS.forEach((c, i) => { if ((p.keys[i + 1] || 0) > 0) { circle(g, kx, 74, 7, c); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = 'bold 10px system-ui,sans-serif'; g.fillText(String(p.keys[i + 1]), kx, 77); kx += right ? -20 : 20; } }); }
      if (!p.alive) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.textAlign = al; g.font = 'bold 14px system-ui,sans-serif'; g.fillText(this.mode === 'duel' ? `Возрождение через ${Math.max(1, Math.ceil(p.respawnT))}…` : 'Возврат на чекпоинт…', x0, 112); }
    });
    g.textAlign = 'center';
    if (this.mode === 'duel') { g.font = '900 34px system-ui,sans-serif'; g.fillStyle = '#4da3ff'; g.fillText(String(this.score[0]), W / 2 - 44, 46); g.fillStyle = '#fff'; g.fillText(':', W / 2, 46); g.fillStyle = '#ff5c5c'; g.fillText(String(this.score[1]), W / 2 + 44, 46); g.font = '13px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(`до ${this.target} побед`, W / 2, 66); }
    else { g.font = 'bold 20px system-ui,sans-serif'; g.fillStyle = '#fff'; g.fillText(this.fmtTime(this.time), W / 2, 40); g.font = '13px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillText('Собери ключи, открой двери и доберись до финиша первым!', W / 2, 60); }
    this.msgs.forEach((m, i) => { g.globalAlpha = clamp(m.t / 0.5, 0, 1); g.font = '600 15px system-ui,sans-serif'; g.fillStyle = m.color; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 6; g.fillText(m.text, W / 2, 92 + i * 22); g.shadowBlur = 0; }); g.globalAlpha = 1;
    if (this.state === 'count') { const c = Math.ceil(this.count), f = this.count - Math.floor(this.count); g.font = '900 90px system-ui,sans-serif'; g.fillStyle = `rgba(255,255,255,${clamp(f + 0.2, 0, 1)})`; g.fillText(c > 0 ? String(c) : '', W / 2, H / 2); }
    if (this.hintT > 0 && this.state === 'play') { g.globalAlpha = clamp(this.hintT, 0, 1); g.font = '13px system-ui,sans-serif'; g.fillStyle = 'rgba(255,255,255,0.85)'; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 4; g.fillText('Игрок 1: WASD + F, оружие Q/E  ·  Игрок 2: стрелки + K, оружие , .  ·  S / ↓ — рычаги, спрыгнуть  ·  Esc — пауза', W / 2, H - 16); g.shadowBlur = 0; g.globalAlpha = 1; }
    if (this.state === 'over' && this.winner) { g.font = '900 54px system-ui,sans-serif'; g.fillStyle = this.winner.idx === 0 ? '#4da3ff' : '#ff5c5c'; g.shadowColor = 'rgba(0,0,0,0.8)'; g.shadowBlur = 12; g.fillText(`ПОБЕДА: ${this.winner.name.toUpperCase()}`, W / 2, H / 2 - 60); g.shadowBlur = 0; }
    // стрелка к сопернику за экраном
    const o = this.players[1]; for (const p of this.players) { const q = p === this.players[0] ? o : this.players[0]; if (!q || !q.alive) continue; const sx = (q.x + 9 - this.cam.x) * this.cam.z + W / 2, sy = (q.y + 22 - this.cam.y) * this.cam.z + H / 2; if (sx > 0 && sx < W && sy > 0 && sy < H) continue; const a = Math.atan2(sy - H / 2, sx - W / 2), ex = clamp(W / 2 + Math.cos(a) * W, 30, W - 30), ey = clamp(H / 2 + Math.sin(a) * H, 30, H - 30); g.save(); g.translate(ex, ey); g.rotate(a); g.fillStyle = q.idx === 0 ? '#4da3ff' : '#ff5c5c'; g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -9); g.lineTo(-4, 0); g.lineTo(-8, 9); g.fill(); g.restore(); }
  },
};

'use strict';
// =============================== РЕДАКТОР КАРТ ===============================
const EDIT_DUMMY = { players: [], state: 'edit', particles: new Particles(), spawnProj() {}, explode() {}, shakeAt() {}, msg() {}, sfxAt() {}, countProj() { return 0; }, fire() {} };
const TOOLS = [['brush', 'Кисть'], ['eraser', 'Ластик'], ['fill', 'Заливка'], ['rect', 'Прямоугольник'], ['picker', 'Пипетка']];
const UserLevels = {
  all() { return Store.get('levels', {}); },
  get(id) { return this.all()[id]; },
  save(id, map) { const all = this.all(); all[id] = map; Store.set('levels', all); },
  remove(id) { const all = this.all(); delete all[id]; Store.set('levels', all); },
};

const Editor = {
  active: false, built: false, map: null, id: null, tool: 'brush', block: 1, brush: null, cat: 'all', search: '',
  cam: { x: 0, y: 0, z: 1 }, undo: [], redo: [], world: null, dirty: false, unsaved: false,
  mouse: { down: false, btn: 0, inside: false }, drag: null, pan: null, hover: null, last: null, t: 0, space: false, dirtyUI: false,
  getMap() { return clone(this.map); },
  open(mapData, id) {
    if (mapData) this.load(mapData, id || null); else if (!this.map) this.load(defaultMap(), null);
    this.active = true; if (!this.brush) this.brush = defProps(this.block); UI.show('editor'); if (!this.built) this.build();
    this.center(); this.refreshAll();
  },
  load(map, id) {
    this.map = clone(map); this.map.props = this.map.props || {}; this.id = id; this.undo = []; this.redo = []; this.unsaved = false;
    this.world = new World(this.map); this.cam.z = 1;
  },
  center() { this.cam.x = this.map.w * TILE / 2; this.cam.y = Math.min(this.map.h * TILE / 2, Game.H / 2 + 60); },
  snapshot() { this.undo.push({ grid: this.map.grid.slice(), props: JSON.stringify(this.map.props), name: this.map.name, w: this.map.w, h: this.map.h }); if (this.undo.length > 80) this.undo.shift(); this.redo = []; this.refreshTop(); },
  apply(s) { this.map.grid = s.grid.slice(); this.map.props = JSON.parse(s.props); this.map.name = s.name; this.map.w = s.w; this.map.h = s.h; this.rebuild(); this.unsaved = true; this.refreshAll(); },
  doUndo() { if (!this.undo.length) return toast('Нечего отменять'); this.redo.push({ grid: this.map.grid.slice(), props: JSON.stringify(this.map.props), name: this.map.name, w: this.map.w, h: this.map.h }); this.apply(this.undo.pop()); },
  doRedo() { if (!this.redo.length) return; this.undo.push({ grid: this.map.grid.slice(), props: JSON.stringify(this.map.props), name: this.map.name, w: this.map.w, h: this.map.h }); this.apply(this.redo.pop()); },
  rebuild() { this.world = new World(this.map); },
  // ---------- инструменты ----------
  setCell(x, y, id) {
    if (x < 0 || y < 0 || x >= this.map.w || y >= this.map.h) return;
    const i = y * this.map.w + x; if (this.map.grid[i] === id && (!id || !this.map.props[x + ',' + y])) return;
    this.map.grid[i] = id;
    if (id) { const d = BLOCKS[id - 1]; if (d.params.length || d.rotatable) this.map.props[x + ',' + y] = clone(this.brush); else delete this.map.props[x + ',' + y]; } else delete this.map.props[x + ',' + y];
    this.dirty = true; this.unsaved = true;
  },
  sameCell(x, y) { return x >= 0 && y >= 0 && x < this.map.w && y < this.map.h && this.map.grid[y * this.map.w + x] === this.block; },
  lineTo(x, y) { const [lx, ly] = this.last; const n = Math.max(Math.abs(x - lx), Math.abs(y - ly)); for (let i = 1; i <= n; i++) { const t = n ? i / n : 1; this.setCell(Math.round(lerp(lx, x, t)), Math.round(lerp(ly, y, t)), this.tool === 'eraser' ? 0 : this.block); } this.last = [x, y]; },
  fill(x, y) {
    const from = this.map.grid[y * this.map.w + x], to = this.tool === 'eraser' ? 0 : this.block; if (from === to) return;
    const stack = [[x, y]], seen = new Set();
    while (stack.length) { const [cx, cy] = stack.pop(), k = cx + ',' + cy; if (seen.has(k) || cx < 0 || cy < 0 || cx >= this.map.w || cy >= this.map.h) continue; if (this.map.grid[cy * this.map.w + cx] !== from) continue; seen.add(k); this.setCell(cx, cy, to); stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); }
  },
  rect(x0, y0, x1, y1, preview) {
    const to = this.tool === 'eraser' ? 0 : this.block; const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
    if (preview) return { x: ax * TILE, y: ay * TILE, w: (bx - ax + 1) * TILE, h: (by - ay + 1) * TILE };
    for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) this.setCell(x, y, to);
  },
  pick(x, y) {
    if (x < 0 || y < 0 || x >= this.map.w || y >= this.map.h) return; const id = this.map.grid[y * this.map.w + x]; if (!id) return;
    this.block = id; this.brush = Object.assign(defProps(id), this.map.props[x + ',' + y] || {}); this.tool = 'brush'; this.refreshAll();
  },
  clearMap() { confirmBox('Очистить всю карту?', () => { this.snapshot(); this.map.grid.fill(0); this.map.props = {}; this.rebuild(); this.unsaved = true; }); },
  resize(nw, nh) {
    nw = clamp(nw | 0, 10, 400); nh = clamp(nh | 0, 8, 200); if (nw === this.map.w && nh === this.map.h) return;
    this.snapshot(); const g = new Array(nw * nh).fill(0), p = {};
    for (let y = 0; y < Math.min(nh, this.map.h); y++) for (let x = 0; x < Math.min(nw, this.map.w); x++) { g[y * nw + x] = this.map.grid[y * this.map.w + x]; const pr = this.map.props[x + ',' + y]; if (pr) p[x + ',' + y] = pr; }
    this.map.grid = g; this.map.props = p; this.map.w = nw; this.map.h = nh; this.rebuild(); this.unsaved = true; this.refreshAll(); this.center();
  },
  rotate() { if (!BLOCKS[this.block - 1].rotatable) return toast('Этот блок нельзя поворачивать'); this.brush.rot = ((this.brush.rot || 0) + 1) % 4; this.refreshProps(); },
  applyAll() {
    this.snapshot(); const id = this.block; let n = 0;
    for (let y = 0; y < this.map.h; y++) for (let x = 0; x < this.map.w; x++) if (this.map.grid[y * this.map.w + x] === id) { const cur = this.map.props[x + ',' + y]; if (cur && cur.rot !== undefined) { this.map.props[x + ',' + y] = Object.assign({}, this.brush, { rot: cur.rot }); } else this.map.props[x + ',' + y] = clone(this.brush); n++; }
    this.rebuild(); this.unsaved = true; toast(`Параметры применены к ${n} блокам`);
  },
  // ---------- сохранение ----------
  save() {
    if (!this.id) this.id = uid();
    UserLevels.save(this.id, this.getMap()); this.unsaved = false; this.refreshTop(); toast('Карта сохранена: «' + this.map.name + '»');
  },
  exportCode() {
    const code = encodeMap(this.getMap());
    const m = modal(`<h2>Экспорт карты</h2><p class="muted">Отправь этот код другу — он вставит его через «Импорт».</p><textarea style="width:100%;height:120px">${esc(code)}</textarea><div class="modal-actions"></div>`);
    const a = m.box.querySelector('.modal-actions');
    a.appendChild(button('Скопировать', 'primary', () => { const ta = m.box.querySelector('textarea'); ta.select(); try { navigator.clipboard.writeText(code); } catch (e) { document.execCommand && document.execCommand('copy'); } toast('Скопировано'); }));
    a.appendChild(button('Скачать файл', '', () => { const blob = new Blob([JSON.stringify({ v: 1, name: this.map.name, code })], { type: 'application/json' }), a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob); a2.download = this.map.name.replace(/[^\wа-яё\- ]/gi, '') + '.stickmap.json'; a2.click(); }));
    a.appendChild(button('Закрыть', '', m.close));
  },
  importCode() {
    const m = modal(`<h2>Импорт карты</h2><p class="muted">Вставь код карты или выбери файл.</p><textarea style="width:100%;height:100px" placeholder="Код карты…"></textarea><div class="modal-actions"></div>`);
    const a = m.box.querySelector('.modal-actions');
    a.appendChild(button('Выбрать файл', '', () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,.txt'; inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const j = JSON.parse(r.result); m.box.querySelector('textarea').value = j.code || r.result; } catch (e) { toast('Не удалось прочитать файл'); } }; r.readAsText(f); }; inp.click(); }));
    a.appendChild(button('Импортировать', 'primary', () => {
      try { const map = decodeMap(m.box.querySelector('textarea').value); m.close(); this.load(map, null); this.unsaved = true; this.center(); this.refreshAll(); toast('Карта импортирована'); }
      catch (e) { toast('Неверный код карты'); }
    }));
    a.appendChild(button('Отмена', '', m.close));
  },
  openLevels() {
    const m = modal(`<h2>Открыть карту</h2><div class="levellist" style="max-height:60vh;overflow:auto"></div><div class="modal-actions"></div>`);
    const list = m.box.querySelector('.levellist');
    BUILTIN.forEach(b => list.appendChild(el(`<div class="item"><div class="nm">${esc(b.name)} <span class="muted">· встроенная</span></div></div>`)).appendChild(button('Открыть', 'small primary', () => { m.close(); this.load(b.map, null); this.unsaved = false; this.center(); this.refreshAll(); })).parentNode);
    Object.entries(UserLevels.all()).forEach(([id, map]) => {
      const row = el(`<div class="item"><div class="nm">${esc(map.name)} <span class="muted">· ${map.w}×${map.h}</span></div></div>`);
      row.appendChild(button('Открыть', 'small primary', () => { m.close(); this.load(map, id); this.unsaved = false; this.center(); this.refreshAll(); }));
      row.appendChild(button('Код', 'small', () => { const c = modal(`<h2>${esc(map.name)}</h2><textarea style="width:420px;height:120px">${esc(encodeMap(map))}</textarea><div class="modal-actions"></div>`); c.box.querySelector('.modal-actions').appendChild(button('Закрыть', '', c.close)); }));
      row.appendChild(button('✕', 'small danger', () => confirmBox('Удалить карту «' + map.name + '»?', () => { UserLevels.remove(id); row.remove(); })));
      list.appendChild(row);
    });
    const a = m.box.querySelector('.modal-actions'); a.appendChild(button('Новая карта', '', () => { m.close(); this.load(defaultMap(), null); this.unsaved = false; this.center(); this.refreshAll(); })); a.appendChild(button('Закрыть', '', m.close));
  },
  exit() {
    const go = () => { this.active = false; Game.showMenu(); };
    if (this.unsaved) confirmBox('Выйти без сохранения? Изменения потеряются.', go, 'Выйти'); else go();
  },
  test() { Game.startTest(this.getMap()); this.active = false; },
  // ---------- UI ----------
  build() {
    this.built = true; const root = $('#scr-editor');
    root.innerHTML = `<div class="panel ed-top" id="ed-top"></div>
      <div class="ed-body">
        <div class="panel ed-left"><h3>Блоки</h3><input type="text" id="ed-search" placeholder="Поиск блока…" style="margin-bottom:6px"><div class="tabs" id="ed-tabs"></div><div class="palette scroll" id="ed-pal"></div></div>
        <div class="ed-center"><div class="ed-status" id="ed-status"></div></div>
        <div class="panel ed-right"><div class="curblock" id="ed-cur"></div><div class="tabs" id="ed-tools"></div><div class="props" id="ed-props"></div><div class="help" id="ed-help">
          <b>B</b> кисть · <b>E</b> ластик · <b>G</b> заливка · <b>R</b> прямоугольник · <b>I</b> пипетка · <b>T</b> поворот · <b>Alt+клик</b> пипетка · <b>Ctrl+Z / Y</b> отмена · <b>СКМ/ПКМ/Пробел</b> двигать · <b>Колесо</b> зум · <b>P</b> тест</div></div>
      </div>`;
    const cv = Game.canvas;
    cv.addEventListener('mousedown', e => this.onDown(e)); addEventListener('mousemove', e => this.onMove(e)); addEventListener('mouseup', e => this.onUp(e));
    cv.addEventListener('wheel', e => this.onWheel(e), { passive: false }); cv.addEventListener('contextmenu', e => { if (this.active) e.preventDefault(); });
    cv.addEventListener('mouseenter', () => this.mouse.inside = true); cv.addEventListener('mouseleave', () => this.mouse.inside = false);
    $('#ed-search').oninput = e => { this.search = e.target.value.trim().toLowerCase(); this.refreshPalette(); };
  },
  refreshAll() { this.refreshTop(); this.refreshPalette(); this.refreshProps(); },
  refreshTop() {
    const t = $('#ed-top'); if (!t) return; const m = this.map;
    t.innerHTML = `<button class="btn small" id="et-menu">← Меню</button><span class="sep"></span>
      <input type="text" id="et-name" maxlength="30" value="${esc(m.name)}" title="Название карты">
      <label class="muted">Размер</label><input type="number" id="et-w" min="10" max="400" value="${m.w}">×<input type="number" id="et-h" min="8" max="200" value="${m.h}">
      <select id="et-theme">${THEMES.map(th => `<option value="${th.id}" ${th.id === m.theme ? 'selected' : ''}>${th.name}</option>`).join('')}</select>
      <select id="et-mode"><option value="duel" ${m.mode === 'duel' ? 'selected' : ''}>Режим: Дуэль</option><option value="race" ${m.mode === 'race' ? 'selected' : ''}>Режим: Гонка</option></select><span class="sep"></span>
      <button class="btn small" id="et-undo" title="Отменить (Ctrl+Z)">↶ Отменить</button><button class="btn small" id="et-redo" title="Повторить (Ctrl+Y)">↷ Повторить</button><span class="sep"></span>
      <button class="btn small" id="et-save" title="Сохранить в браузере">💾 Сохранить</button><button class="btn small" id="et-open">📂 Открыть</button>
      <button class="btn small" id="et-export">Экспорт</button><button class="btn small" id="et-import">Импорт</button><button class="btn small danger" id="et-clear">Очистить</button><span class="sep"></span>
      <button class="btn primary" id="et-test">▶ Тест (P)</button>`;
    $('#et-menu').onclick = () => this.exit(); $('#et-name').oninput = e => { m.name = e.target.value || 'Без названия'; this.unsaved = true; };
    $('#et-w').onchange = e => this.resize(+e.target.value, m.h); $('#et-h').onchange = e => this.resize(m.w, +e.target.value);
    $('#et-theme').onchange = e => { m.theme = e.target.value; }; $('#et-mode').onchange = e => { m.mode = e.target.value; };
    $('#et-undo').onclick = () => this.doUndo(); $('#et-redo').onclick = () => this.doRedo(); $('#et-save').onclick = () => this.save(); $('#et-open').onclick = () => this.openLevels();
    $('#et-export').onclick = () => this.exportCode(); $('#et-import').onclick = () => this.importCode(); $('#et-clear').onclick = () => this.clearMap(); $('#et-test').onclick = () => this.test();
    this.refreshSpawns();
  },
  refreshSpawns() {
    const s1 = this.map.grid.includes(B.spawn1), s2 = this.map.grid.includes(B.spawn2);
    const btn = $('#et-test'); if (btn) btn.title = (!s1 ? 'Нет спавна игрока 1 — он появится слева. ' : '') + (!s2 ? 'Нет спавна игрока 2 — он появится зеркально. ' : '') + 'Запустить тест (P)';
  },
  refreshPalette() {
    const tabs = $('#ed-tabs'); tabs.innerHTML = '';
    for (const [id, name] of CATS) tabs.appendChild(button(name, 'small' + (this.cat === id ? ' active' : ''), () => { this.cat = id; this.refreshPalette(); }));
    const pal = $('#ed-pal'); pal.innerHTML = '';
    BLOCKS.forEach((b, i) => {
      if (this.cat !== 'all' && b.cat !== this.cat) return; if (this.search && !b.name.toLowerCase().includes(this.search)) return;
      const it = el(`<div class="pal ${this.block === i + 1 ? 'active' : ''}" title="${esc(b.name)}${b.info ? ' — ' + esc(b.info) : ''}"></div>`);
      it.appendChild(blockIcon(i + 1)); it.onclick = () => { this.block = i + 1; this.brush = defProps(i + 1); if (this.tool === 'eraser') this.tool = 'brush'; this.refreshPalette(); this.refreshProps(); };
      pal.appendChild(it);
    });
    this.refreshCur();
  },
  refreshCur() {
    const c = $('#ed-cur'); if (!c) return; const b = BLOCKS[this.block - 1];
    c.innerHTML = ''; c.appendChild(blockIcon(this.block, 48)); c.appendChild(el(`<div><div class="nm">${esc(b.name)}</div><div class="info">${esc(b.info || ({ build: 'Строительный блок', deco: 'Декорация', hazard: 'Опасная ловушка', item: 'Механизм' }[b.cat]))}</div></div>`));
  },
  refreshProps() {
    const b = BLOCKS[this.block - 1], box = $('#ed-props'); if (!box) return;
    const tools = $('#ed-tools'); tools.innerHTML = '';
    for (const [id, name] of TOOLS) tools.appendChild(button(name, 'small' + (this.tool === id ? ' active' : ''), () => { this.tool = id; this.refreshProps(); }));
    if (b.rotatable) tools.appendChild(button('↻ Поворот: ' + this.brush.rot * 90 + '°', 'small', () => this.rotate()));
    box.innerHTML = '';
    if (!b.params.length && !b.rotatable) { box.appendChild(el(`<div class="muted">У этого блока нет параметров.</div>`)); return; }
    box.appendChild(el(`<div class="muted">Параметры кисти — применяются к новым блокам:</div>`));
    for (const p of b.params) {
      const row = el(`<div class="prop"><span>${esc(p.label)}</span></div>`);
      let inp;
      if (p.type === 'sel') { inp = el(`<select>${p.options.map(o => `<option value="${o.v}" ${o.v === this.brush[p.key] ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`); inp.onchange = () => { this.brush[p.key] = isNaN(+inp.value) ? inp.value : +inp.value; }; }
      else { inp = el(`<input type="number" min="${p.min}" max="${p.max}" step="${p.step}" value="${this.brush[p.key]}">`); inp.onchange = () => { const v = clamp(+inp.value || 0, p.min, p.max); inp.value = v; this.brush[p.key] = v; }; }
      row.appendChild(inp); box.appendChild(row);
    }
    box.appendChild(button('Применить ко всем «' + esc(b.name) + '» на карте', 'small', () => this.applyAll()));
    if (this.tool === 'eraser') box.appendChild(el(`<div class="muted">Выбран ластик — параметры не используются.</div>`));
  },
  status() {
    const h = this.hover; const names = Object.fromEntries(TOOLS);
    $('#ed-status').textContent = `${h ? `Клетка ${h[0]}, ${h[1]}` : '—'} · Зум ${Math.round(this.cam.z * 100)}% · ${names[this.tool]}${this.tool !== 'eraser' && this.tool !== 'picker' ? ': ' + BLOCKS[this.block - 1].name : ''}${this.unsaved ? ' · не сохранено' : ''}`;
  },
  // ---------- мышь и клавиши ----------
  cellAt(e) { const z = this.cam.z; const wx = (e.clientX - Game.W / 2) / z + this.cam.x, wy = (e.clientY - Game.H / 2) / z + this.cam.y; return [Math.floor(wx / TILE), Math.floor(wy / TILE)]; },
  onDown(e) {
    if (!this.active) return; Sfx.ready(); const [x, y] = this.cellAt(e);
    if (e.button === 1 || e.button === 2 || this.space) { this.pan = { sx: e.clientX, sy: e.clientY, cx: this.cam.x, cy: this.cam.y }; return; }
    if (e.button !== 0) return;
    if (e.altKey || this.tool === 'picker') { this.pick(x, y); return; }
    this.snapshot();
    if (this.tool === 'brush' || this.tool === 'eraser') { this.mouse.down = true; this.last = [x, y]; this.setCell(x, y, this.tool === 'eraser' ? 0 : this.block); this.dirty = true; }
    else if (this.tool === 'fill') { this.fill(x, y); this.dirty = true; }
    else if (this.tool === 'rect') { this.drag = [x, y, x, y]; }
  },
  onMove(e) {
    if (!this.active) return; const [x, y] = this.cellAt(e); this.hover = [x, y];
    if (this.pan) { this.cam.x = this.pan.cx - (e.clientX - this.pan.sx) / this.cam.z; this.cam.y = this.pan.cy - (e.clientY - this.pan.sy) / this.cam.z; }
    else if (this.drag) { this.drag[2] = x; this.drag[3] = y; }
    else if (this.mouse.down) { this.lineTo(x, y); }
  },
  onUp(e) {
    if (!this.active) return;
    if (this.drag) { this.rect(this.drag[0], this.drag[1], this.drag[2], this.drag[3], false); this.drag = null; this.dirty = true; this.refreshSpawns(); }
    this.pan = null; this.mouse.down = false;
  },
  onWheel(e) {
    if (!this.active) return; e.preventDefault();
    const z0 = this.cam.z, z1 = clamp(z0 * (e.deltaY < 0 ? 1.15 : 1 / 1.15), 0.2, 4);
    const wx = (e.clientX - Game.W / 2) / z0 + this.cam.x, wy = (e.clientY - Game.H / 2) / z0 + this.cam.y;
    this.cam.z = z1; this.cam.x = wx - (e.clientX - Game.W / 2) / z1; this.cam.y = wy - (e.clientY - Game.H / 2) / z1;
  },
  onKey(e) {
    const c = e.code; if (e.ctrlKey || e.metaKey) { if (c === 'KeyZ') { e.preventDefault(); this.doUndo(); } else if (c === 'KeyY') { e.preventDefault(); this.doRedo(); } return; }
    if (c === 'Space') this.space = true;
    else if (c === 'KeyB') { this.tool = 'brush'; this.refreshProps(); } else if (c === 'KeyE') { this.tool = 'eraser'; this.refreshProps(); }
    else if (c === 'KeyG') { this.tool = 'fill'; this.refreshProps(); } else if (c === 'KeyR') { this.tool = 'rect'; this.refreshProps(); } else if (c === 'KeyI') { this.tool = 'picker'; this.refreshProps(); }
    else if (c === 'KeyT') this.rotate(); else if (c === 'KeyP') this.test(); else if (c === 'Escape') this.exit();
  },
  // ---------- кадр ----------
  update(dt) {
    this.t += dt;
    if (this.dirty) { this.dirty = false; this.rebuild(); this.refreshSpawns(); }
    this.world.update(dt, EDIT_DUMMY); EDIT_DUMMY.particles.update(dt);
    if (!Input.down('Space')) this.space = false;
  },
  render() {
    const g = Game.ctx, W = Game.W, H = Game.H, cam = this.cam, z = cam.z, m = this.map;
    g.setTransform(Game.dpr, 0, 0, Game.dpr, 0, 0); drawTheme(g, W, H, themeById(m.theme), cam, this.t);
    g.setTransform(z * Game.dpr, 0, 0, z * Game.dpr, (W / 2 - cam.x * z) * Game.dpr, (H / 2 - cam.y * z) * Game.dpr);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 0, m.w * TILE, m.h * TILE);
    const x0 = Math.max(0, Math.floor((cam.x - W / 2 / z) / TILE) - 1), x1 = Math.min(m.w - 1, Math.floor((cam.x + W / 2 / z) / TILE) + 1);
    const y0 = Math.max(0, Math.floor((cam.y - H / 2 / z) / TILE) - 1), y1 = Math.min(m.h - 1, Math.floor((cam.y + H / 2 / z) / TILE) + 1);
    renderTiles(g, this.world, x0, y0, x1, y1, this.world.t);
    if (z >= 0.5) { g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1 / z; g.beginPath(); for (let x = x0; x <= x1 + 1; x++) { g.moveTo(x * TILE, y0 * TILE); g.lineTo(x * TILE, (y1 + 1) * TILE); } for (let y = y0; y <= y1 + 1; y++) { g.moveTo(x0 * TILE, y * TILE); g.lineTo((x1 + 1) * TILE, y * TILE); } g.stroke(); }
    g.strokeStyle = '#39e6ff'; g.lineWidth = 2 / z; g.strokeRect(0, 0, m.w * TILE, m.h * TILE);
    if (this.drag) { const r = this.rect(this.drag[0], this.drag[1], this.drag[2], this.drag[3], true); g.fillStyle = 'rgba(57,230,255,0.25)'; g.fillRect(r.x, r.y, r.w, r.h); g.strokeStyle = '#39e6ff'; g.strokeRect(r.x, r.y, r.w, r.h); }
    else if (this.hover && this.mouse.inside) { const [hx, hy] = this.hover; if (this.tool !== 'eraser' && this.tool !== 'picker' && this.tool !== 'fill') g.globalAlpha = 0.5, g.drawImage(tileSprite(this.block, this.brush.rot || 0, true), hx * TILE, hy * TILE, TILE, TILE), g.globalAlpha = 1; g.strokeStyle = this.tool === 'eraser' ? '#ff5c5c' : '#fff'; g.lineWidth = 2 / z; g.strokeRect(hx * TILE, hy * TILE, TILE, TILE); }
    EDIT_DUMMY.particles.draw(g);
    this.status();
  },
};

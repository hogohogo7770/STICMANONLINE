'use strict';
// Простой бот: идёт к цели, прыгает через препятствия и ямы, стреляет когда враг на линии
class Bot {
  constructor(idx, level = 1) { this.idx = idx; this.bot = true; this.level = clamp(level | 0, 1, 3); this.s = {}; this.hits = {}; this.force = null; this.forceT = 0; this.think = 0; this.lastX = 0; this.stuck = 0; this.fixT = 0; this.dirFix = 1; this.fake = { dropping: 0, h: 44, w: 18, py: -1e9 }; }
  get() { const s = this.s; return { left: !!s.left, right: !!s.right, up: !!s.up, down: !!s.down, atk: !!s.atk, upHit: !!this.hits.up, atkHit: !!this.hits.atk, downHit: !!this.hits.down, prevHit: !!this.hits.next, nextHit: !!this.hits.next, bot: true }; }
  end() { this.hits = {}; }
  set(k, v) { if (v && !this.s[k]) this.hits[k] = true; this.s[k] = v; }
  solidAt(game, px, py, dir) { return game.world.solid(Math.floor(px / TILE), Math.floor(py / TILE), this.fake, dir || 'down'); }
  groundBelow(game, px, py, depth) { for (let i = 1; i <= depth; i++) if (this.solidAt(game, px, py + i * TILE)) return true; return false; }
  clearLine(game, a, b) { const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 16); for (let i = 1; i < n; i++) { const t = i / n; if (this.solidAt(game, lerp(a.x, b.x, t), lerp(a.y, b.y, t), 'side')) return false; } return true; }
  // Цель бота в «Гонке»: сначала нужные ключи, потом рычаги, потом финиш
  goal(me, game) {
    const w = game.world, need = {}, levers = [], doors = [], T = TILE;
    for (const a of w.actives) { const d = BLOCKS[a.id - 1]; if (d.key === 'door' && !w.state(a.x, a.y).open && (w.param(a.x, a.y, 'key') | 0) > 0) need[w.param(a.x, a.y, 'key') | 0] = true; if (d.key === 'phantom' && !w.state(a.x, a.y).open) need[w.param(a.x, a.y, 'key') | 0] = true; }
    for (const a of w.actives) {
      const d = BLOCKS[a.id - 1], s = w.state(a.x, a.y); if (s.gone > w.t && !isFinite(s.gone)) continue;
      const pt = { x: a.x * T + 16, y: a.y * T + 16 };
      if (d.key === 'door' && !s.open && (w.param(a.x, a.y, 'channel') | 0) > 0) doors.push(Object.assign(pt, { type: 'leverdoor' }));
      if (d.key === 'lever' && !s.on) levers.push(Object.assign(pt, { type: 'lever' }));
    }
    let cands = [];
    for (const a of w.actives) { const d = BLOCKS[a.id - 1]; if (d.key === 'door' && !w.state(a.x, a.y).open) { const k = w.param(a.x, a.y, 'key') | 0; if (k > 0 && (me.keys[k] || 0) > 0) return { x: a.x * T + 16, y: a.y * T + 16, type: 'door' }; } }
    if (me.hp < 45) { for (const a of w.actives) if (BLOCKS[a.id - 1].key === 'medkit' && w.state(a.x, a.y).gone <= w.t) cands.push({ x: a.x * T + 16, y: a.y * T + 16, type: 'medkit' }); }
    if (!cands.length) for (const a of w.actives) { const d = BLOCKS[a.id - 1], s = w.state(a.x, a.y); if (d.key === 'key' && need[w.param(a.x, a.y, 'key') | 0] && (s.gone <= w.t || isFinite(s.gone))) cands.push({ x: a.x * T + 16, y: a.y * T + 16, type: 'key' }); }
    if (!cands.length && levers.length && !doors.length) cands = levers.slice();
    if (!cands.length && levers.length && doors.length) cands = levers.slice();
    if (!cands.length) cands = doors.slice();
    if (!cands.length) for (const a of w.actives) if (BLOCKS[a.id - 1].key === 'finish') cands.push({ x: a.x * T + 16, y: a.y * T + 16, type: 'finish' });
    if (!cands.length) return null;
    cands.sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x));
    return cands[0];
  }
  update(dt, game, me) {
    const onConv = game.world.under(me).some(u => u.d.key === 'conveyor');
    if (!onConv && Math.abs(me.x - this.lastX) < 1 && (this.s.left || this.s.right)) this.stuck += dt; else if (!onConv) this.stuck = 0;
    this.lastX = me.x; this.think -= dt; if (this.think > 0) return;
    this.think = [0.22, 0.14, 0.08][this.level - 1];
    const w = me.weapon(), foe = game.players.find(p => p !== me), duel = game.mode === 'duel';
    let goal = duel ? null : this.goal(me, game);
    const mcx = me.x + me.w / 2;
    // застрял рядом с запертой дверью? идём к рычагу или открываем дверь ключом
    if (this.stuck > 0.8 && !this.force) {
      const cands = [];
      for (const a of game.world.actives) { const d2 = BLOCKS[a.id - 1], s2 = game.world.state(a.x, a.y);
        if (d2.key === 'lever' && !s2.on) cands.push({ x: a.x * TILE + 16, y: a.y * TILE + 16, type: 'lever' });
        if (d2.key === 'door' && !s2.open) { const k = game.world.param(a.x, a.y, 'key') | 0; if (k > 0 && (me.keys[k] || 0) > 0) cands.push({ x: a.x * TILE + 16, y: a.y * TILE + 16, type: 'door' }); } }
      if (cands.length) { cands.sort((a, b) => Math.abs(a.x - me.x) - Math.abs(b.x - me.x)); this.force = cands[0]; this.forceT = 15; }
    }
    if (this.force) {
      this.forceT -= this.think;
      const ft = Math.floor(this.force.x / TILE), ftY = Math.floor(this.force.y / TILE);
      const done = this.force.type === 'lever' ? game.world.state(ft, ftY).on : game.world.state(ft, ftY).open;
      if (done || this.forceT <= 0) this.force = null; else goal = this.force;
    }
    let tx = null;
    if (duel && foe) tx = foe.x + foe.w / 2; if (goal) tx = goal.x;
    const d = tx == null ? 0 : tx - mcx; let want = 0;
    if (tx != null && Math.abs(d) > 14) want = Math.sign(d);
    if (this.stuck > 0.8 && !this.force) { this.dirFix = -want || 1; this.fixT = 0.5; this.stuck = 0; }
    if (this.fixT > 0) { this.fixT -= this.think; want = this.dirFix; }
    this.set('left', want < 0); this.set('right', want > 0);
    this.set('down', false);
    let jump = false; const dir = want || me.facing, fx = mcx + dir * 16, footY = me.y + me.h - 6;
    if (me.onGround) {
      if (this.solidAt(game, fx, footY) || this.solidAt(game, fx, me.y + me.h / 2)) jump = true;
      else if (want !== 0) {
        const g1 = this.groundBelow(game, mcx + dir * TILE * 1.3, me.y + me.h, 4), g2 = this.groundBelow(game, mcx + dir * TILE * 2.4, me.y + me.h, 5);
        if (!g1 && g2) jump = true;
        if (!g1 && !g2 && ((duel && foe && Math.abs(foe.x - me.x) < TILE * 4) || (goal && Math.abs(goal.x - mcx) > TILE * 3 && goal.x > me.x - TILE * 4))) jump = true;
      }
      const hd = BLOCKS[(game.world.grid[Math.floor(fx / TILE) + Math.floor((footY - 14) / TILE) * game.world.w] || 0) - 1];
      if (hd && hd.cat === 'hazard' && hd.key !== 'boulder') jump = true;
      if (goal && goal.y < me.y + 20 && Math.abs(goal.x - mcx) < TILE * 1.2) jump = true;
      else if (goal && goal.y < me.y - TILE * 1.2 && Math.abs(goal.x - mcx) < TILE * 3) jump = true;
      if (this.stuck > 0.3) jump = true;
      if (duel && Math.random() < 0.1 * this.level) jump = true;
    }
    this.set('up', jump);
    if (goal && goal.type === 'lever' && Math.abs(goal.x - mcx) < 26 && Math.abs(goal.y - (me.y + me.h / 2)) < 50) this.set('down', true);
    let atk = false;
    if (duel && foe && foe.alive) {
      const dx = Math.abs(foe.x - me.x), dy = Math.abs(foe.y - me.y), face = Math.sign(foe.x + foe.w / 2 - mcx || 1);
      if (Math.abs(d) <= 14) { this.set('left', face < 0); this.set('right', face > 0); }
      const facing = me.facing === face || Math.abs(d) <= 20;
      const chance = this.level === 3 ? 0.95 : this.level === 2 ? 0.7 : 0.45;
      if ((w.cat === 'melee' || w.thrown) && facing && dx < (w.thrown ? 300 : w.range + 8) && dy < 50) atk = Math.random() < chance;
      else if (!w.thrown && facing && dx < 640 && dy < 70 && this.clearLine(game, { x: mcx, y: me.y + 16 }, { x: foe.x + foe.w / 2, y: foe.y + 20 })) atk = Math.random() < chance;
      if (me.slots.length > 1 && Math.random() < 0.06) this.hits.next = true;
    }
    this.set('atk', atk);
  }
}

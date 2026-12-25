'use strict';
// =============================== МИР ===============================
class World {
  constructor(map) {
    this.map = map; this.w = map.w; this.h = map.h; this.grid = map.grid.slice(); this.props = map.props || (map.props = {});
    this.t = 0; this.st = {}; this.actives = []; this.ch = {}; this.keysTaken = {}; this.spawnPts = [[], []]; this.portals = { 1: [], 2: [], 3: [], 4: [] };
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const id = this.grid[y * this.w + x]; if (!id) continue; const d = BLOCKS[id - 1];
      if (d.anim) this.actives.push({ x, y, id });
      if (d.key === 'spawn1') this.spawnPts[0].push({ x, y });
      if (d.key === 'spawn2') this.spawnPts[1].push({ x, y });
      if (d.key === 'portal') (this.portals[this.props[x + ',' + y] && this.props[x + ',' + y].pair || 1] || this.portals[1]).push({ x, y });
    }
    this.hasFinish = this.actives.some(a => BLOCKS[a.id - 1].key === 'finish');
  }
  rot(x, y) { const p = this.props[x + ',' + y]; return (p && p.rot) || 0; }
  param(x, y, key) {
    const p = this.props[x + ',' + y]; if (p && p[key] !== undefined) return p[key];
    const id = this.grid[y * this.w + x], d = BLOCKS[id - 1]; if (!d) return 0;
    const q = d.params.find(a => a.key === key); return q ? q.def : 0;
  }
  state(x, y) {
    const k = x + ',' + y; let s = this.st[k];
    if (!s) {
      const id = this.grid[y * this.w + x], d = BLOCKS[id - 1];
      s = this.st[k] = { hp: d.key === 'door' ? this.param(x, y, 'hp') : d.hp, t0: Math.random(), open: false, gone: 0, cd: Math.random(), ext: 0, on: false, pressed: false, wasPressed: false, len: 0, aim: 0, phase: 0, flash: 0, unlocked: false, openT: 0, beam: null, cool: 0, hold: 0, max: 0, squash: 0, active: false, broken: false };
    }
    return s;
  }
  // Твёрдость клетки. dir: 'side' | 'up' | 'down'
  solid(x, y, e, dir, py) {
    if (x < 0 || x >= this.w || y >= this.h) return true; if (y < 0) return false;
    const id = this.grid[y * this.w + x]; if (!id) return false; const d = BLOCKS[id - 1];
    if (!d.solid) return false;
    const s = this.st[x + ',' + y];
    if (s) { if (s.gone > this.t) return false; if ((d.key === 'door' || d.key === 'phantom') && s.open) return false; }
    if (d.solid === 'oneway') { if (dir !== 'down' || !e || e.dropping > 0) return false; if (py + e.h > y * TILE + 5) return false; }
    return true;
  }
  castBeam(x, y, rot, max) {
    const dv = DIRS[rot & 3]; let n = max;
    for (let i = 1; i <= max; i++) { const tx = x + dv.x * i, ty = y + dv.y * i; if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h || this.solid(tx, ty, null, 'side')) { n = i - 1; break; } }
    const len = n * TILE + 2, sx = x * TILE + 16 + dv.x * 14, sy = y * TILE + 16 + dv.y * 14, ex = sx + dv.x * len, ey = sy + dv.y * len;
    return { x: Math.min(sx, ex) - 4, y: Math.min(sy, ey) - 4, w: Math.abs(ex - sx) + 8, h: Math.abs(ey - sy) + 8, len };
  }
  chAdd(c) { this.ch[c] = (this.ch[c] || 0) + 1; }
  chDel(c) { if (this.ch[c]) { this.ch[c]--; if (this.ch[c] <= 0) delete this.ch[c]; } }

  update(dt, game) {
    this.t += dt;
    for (let i = 0; i < this.actives.length; i++) {
      const a = this.actives[i], x = a.x, y = a.y, id = a.id, d = BLOCKS[id - 1], s = this.state(x, y);
      if (s.gone > this.t && d.key !== 'mine') continue;
      const cx = x * TILE + 16, cy = y * TILE + 16;
      switch (d.key) {
        case 'spikes': { const sp = this.param(x, y, 'speed'); s.ext = sp <= 0 ? 1 : 0.5 - 0.5 * Math.cos((this.t * sp + this.param(x, y, 'phase')) * TAU); break; }
        case 'laser': case 'flamer': {
          const on = this.param(x, y, 'on'), off = this.param(x, y, 'off');
          s.on = off <= 0 ? on > 0 : ((this.t + s.t0 * 10) % (on + off)) < on;
          s.beam = this.castBeam(x, y, this.rot(x, y), d.key === 'flamer' ? this.param(x, y, 'len') : 80); break;
        }
        case 'turret': {
          s.cd -= dt;
          if (game && game.players.length) {
            let best = null, bd = this.param(x, y, 'range') * TILE;
            for (const p of game.players) { if (!p.alive) continue; const dd = Math.hypot(p.x + p.w / 2 - cx, p.y + p.h / 2 - cy); if (dd < bd) { bd = dd; best = p; } }
            if (best) {
              const ta = Math.atan2(best.y + best.h / 2 - cy, best.x + best.w / 2 - cx); s.aim += angDiff(ta, s.aim) * Math.min(1, dt * 7);
              if (s.cd <= 0 && game.state === 'play') { s.cd = 1 / Math.max(0.1, this.param(x, y, 'rate')); game.spawnProj(new Projectile({ x: cx + Math.cos(s.aim) * 18, y: cy + Math.sin(s.aim) * 18, vx: Math.cos(s.aim) * 650, vy: Math.sin(s.aim) * 650, r: 4, dmg: this.param(x, y, 'dmg'), owner: -1, type: 'bullet', life: 2, color: '#ffb347' })); game.sfxAt('shoot', cx, cy); }
            }
          }
          break;
        }
        case 'dart': {
          s.cd -= dt;
          if (s.cd <= 0) {
            s.cd = this.param(x, y, 'interval');
            if (game && game.state === 'play') { s.flash = 0.15; const dv = DIRS[this.rot(x, y)], sp = this.param(x, y, 'speed'); game.spawnProj(new Projectile({ x: cx + dv.x * 14, y: cy + dv.y * 14, vx: dv.x * sp, vy: dv.y * sp, r: 4, dmg: this.param(x, y, 'dmg'), owner: -1, type: 'dart', life: 3 })); game.sfxAt('bow', cx, cy); }
          }
          break;
        }
        case 'boulder': {
          s.cd -= dt;
          if (s.cd <= 0) { s.cd = this.param(x, y, 'interval'); if (game && game.state === 'play' && game.countProj('boulder', a) < 3) { const dv = DIRS[this.rot(x, y)]; game.spawnProj(new Projectile({ x: cx + dv.x * 20, y: cy + dv.y * 20, vx: dv.x * 160, vy: dv.y * 160, r: 14, dmg: this.param(x, y, 'dmg'), owner: -1, type: 'boulder', life: 7, grav: 1500, dir: dv.x || 1, src: a })); } }
          break;
        }
        case 'crusher': {
          const depth = this.param(x, y, 'depth'), sp = this.param(x, y, 'speed');
          if (s.phase === 0) {
            s.cool -= dt;
            if (s.cool <= 0 && game) for (const p of game.players) { if (p.alive && Math.abs(p.x + p.w / 2 - cx) < 22 && p.y > y * TILE && p.y < y * TILE + depth * TILE + 40) { s.phase = 1; break; } }
          } else if (s.phase === 1) {
            let max = depth; for (let k = 1; k <= depth; k++) if (this.solid(x, y + k, null, 'side')) { max = k - 1; break; }
            s.max = max; s.ext = Math.min(max, s.ext + sp * dt);
            if (s.ext >= max) { s.phase = 2; s.hold = 0.35; if (max > 0 && game) game.shakeAt(4, cx, cy); }
          } else if (s.phase === 2) { s.hold -= dt; if (s.hold <= 0) s.phase = 3; }
          else { s.ext = Math.max(0, s.ext - sp * dt * 0.6); if (s.ext <= 0) { s.phase = 0; s.cool = 0.6; } }
          break;
        }
        case 'phantom': { if (this.keysTaken[this.param(x, y, 'key')]) { s.gone = Infinity; s.open = true; this.actives.splice(i, 1); i--; if (game) game.particles.burst(cx, cy, 14, KEY_COLORS[(this.param(x, y, 'key') | 0) - 1] || '#fff', 120, 0.5, 2); } break; }
        case 'door': {
          if (s.unlocked) { if (this.param(x, y, 'stay')) s.open = true; else { s.openT -= dt; s.open = s.openT > 0; if (!s.open) s.unlocked = false; } }
          else { const c = this.param(x, y, 'channel'); s.open = c > 0 && (this.ch[c] || 0) > 0; }
          break;
        }
        case 'button': {
          s.pressed = false;
          if (game) for (const p of game.players) if (p.alive && overlap(p, { x: x * TILE - 2, y: y * TILE + TILE - 12, w: TILE + 4, h: 14 })) { s.pressed = true; break; }
          { const c = this.param(x, y, 'channel'); if (s.wasPressed && !s.pressed) this.chDel(c); if (s.pressed && !s.wasPressed) this.chAdd(c); if (s.pressed !== s.wasPressed && game) game.sfxAt('click', cx, cy); s.wasPressed = s.pressed; }
          break;
        }
      }
      if (s.flash > 0) s.flash -= dt;
      if (s.squash > 0) s.squash -= dt;
    }
  }

  // Все эффекты клеток, которых касается сущность e
  applyHazards(e, dt, game) {
    const T = TILE, x0 = Math.floor((e.x - 2) / T), x1 = Math.floor((e.x + e.w + 2) / T), y0 = Math.floor((e.y - 2) / T), y1 = Math.floor((e.y + e.h + 2) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
      const id = this.grid[ty * this.w + tx]; if (!id) continue; const d = BLOCKS[id - 1], s = this.st[tx + ',' + ty];
      if (s && s.gone > this.t) continue;
      const cell = { x: tx * T, y: ty * T, w: T, h: T }, cx = tx * T + 16, cy = ty * T + 16;
      switch (d.key) {
        case 'spikes': if (s && s.ext > 0.5) { const r = rotRect(tx, ty, 4, 28, 24, -22 * s.ext, this.rot(tx, ty)); if (overlap(e, r)) e.hurt(this.param(tx, ty, 'dmg'), -e.facing * 150, -300, 'spike', 0.45, game); } break;
        case 'saw': if (overlap(e, shrink(cell, 4))) e.hurt(this.param(tx, ty, 'dmg'), Math.sign(e.x + e.w / 2 - cx || 1) * 380, -260, 'saw', 0.45, game); break;
        case 'spikeball': if (overlap(e, shrink(cell, 2))) e.hurt(this.param(tx, ty, 'dmg'), Math.sign(e.x + e.w / 2 - cx || 1) * 520, -320, 'spike', 0.45, game); break;
        case 'thorns': if (overlap(e, shrink(cell, 8))) e.hurt(this.param(tx, ty, 'dmg'), Math.sign(e.x + e.w / 2 - cx || 1) * 200, -160, 'spike', 0.45, game); break;
        case 'lava': if (overlap(e, shrink(cell, 4))) { e.dot(this.param(tx, ty, 'dmg') * dt, game); e.vy = Math.min(e.vy, -480); e.vx += rand(-60, 60); e.burn = 0.3; } break;
        case 'acid': if (overlap(e, shrink(cell, 4))) { e.dot(this.param(tx, ty, 'dmg') * dt, game); e.slowT = 0.2; } break;
        case 'gas': if (overlap(e, { x: cell.x - 6, y: cell.y - 6, w: T + 12, h: T + 12 })) e.dot(this.param(tx, ty, 'dmg') * dt, game); break;
        case 'key': {
          if (!overlap(e, shrink(cell, 6))) break;
          const k = this.param(tx, ty, 'key') | 0; e.keys[k] = (e.keys[k] || 0) + 1; const rs = this.param(tx, ty, 'respawn'); s.gone = rs > 0 ? this.t + rs : Infinity; this.keysTaken[k] = true;
          if (game) { game.sfxAt('key', cx, cy); game.msg(`${e.name}: ключ «${KEY_NAMES[k - 1] || '?'}»`, e.idx); game.particles.burst(cx, cy, 12, KEY_COLORS[k - 1] || '#fff', 150, 0.5, 2); }
          break;
        }
        case 'door': {
          if (!overlap(e, { x: cell.x - 8, y: cell.y - 2, w: T + 16, h: T + 4 })) break; const k = this.param(tx, ty, 'key') | 0;
          if (!s.open && k > 0 && (e.keys[k] || 0) > 0) { e.keys[k]--; s.unlocked = true; s.open = true; s.openT = this.param(tx, ty, 'openTime'); if (game) { game.sfxAt('door', cx, cy); game.msg(`${e.name} открыл дверь ключом «${KEY_NAMES[k - 1]}»`, e.idx); } }
          break;
        }
        case 'finish': if (overlap(e, shrink(cell, 4))) game.onFinish(e); break;
        case 'checkpoint': {
          const key = tx + ',' + ty; if (!overlap(e, cell) || e.cp === key) break;
          e.cp = key; e.cpPos = { x: tx * T + 7, y: ty * T + T - e.h }; s.active = true;
          if (game) { game.sfxAt('pickup', cx, cy); game.msg(`${e.name}: чекпоинт`, e.idx); game.particles.burst(cx, cy, 10, '#4cd964', 120, 0.5, 2); }
          break;
        }
        case 'crate': {
          if (!overlap(e, shrink(cell, 4))) break; const wp = this.param(tx, ty, 'weapon') | 0, rs = this.param(tx, ty, 'respawn'); s.gone = rs > 0 ? this.t + rs : Infinity;
          e.giveWeapon(wp > 0 ? wp : randi(1, WEAPONS.length), game); if (game) { game.sfxAt('pickup', cx, cy); game.particles.burst(cx, cy, 12, '#ffe9a8', 150, 0.5, 2); }
          break;
        }
        case 'medkit': {
          if (!overlap(e, shrink(cell, 6)) || e.hp >= e.maxHp) break; const rs = this.param(tx, ty, 'respawn'); s.gone = rs > 0 ? this.t + rs : Infinity;
          e.hp = Math.min(e.maxHp, e.hp + this.param(tx, ty, 'heal')); if (game) { game.sfxAt('pickup', cx, cy); game.particles.burst(cx, cy, 10, '#ff8a9a', 120, 0.5, 2); }
          break;
        }
        case 'portal': {
          if (!overlap(e, shrink(cell, 8)) || e.portalCd > 0) break; const list = this.portals[this.param(tx, ty, 'pair') | 0] || [];
          if (list.length > 1) { const idx = list.findIndex(q => q.x === tx && q.y === ty), n = list[(idx + 1) % list.length]; if (game) { game.particles.burst(cx, cy, 14, PAIR_COLORS[(this.param(tx, ty, 'pair') | 0) % 4], 160, 0.5, 2); game.sfxAt('teleport', cx, cy); } e.x = n.x * T + 7; e.y = n.y * T + T - e.h; e.portalCd = 1; if (game) game.particles.burst(e.x + 9, e.y + 22, 14, '#fff', 160, 0.5, 2); }
          break;
        }
        case 'lever': {
          if (!overlap(e, { x: cell.x - 6, y: cell.y, w: T + 12, h: T })) break;
          if (e.interactHit) { s.on = !s.on; const c = this.param(tx, ty, 'channel'); if (s.on) this.chAdd(c); else this.chDel(c); e.interactHit = false; if (game) { game.sfxAt('click', cx, cy); game.msg(`${e.name}: рычаг ${s.on ? 'включён' : 'выключен'}`, e.idx); } }
          break;
        }
      }
    }
    // Площадные ловушки
    for (const a of this.actives) {
      const d = BLOCKS[a.id - 1]; const k = d.key;
      if (k !== 'laser' && k !== 'flamer' && k !== 'tesla' && k !== 'crusher' && k !== 'mine') continue;
      const s = this.state(a.x, a.y), cx = a.x * T + 16, cy = a.y * T + 16;
      if (k === 'laser' || k === 'flamer') { if (s.on && s.beam && overlap(e, s.beam)) { e.dot(this.param(a.x, a.y, 'dmg') * dt, game); e.hitFlash = 0.08; } }
      else if (k === 'tesla') { if (Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - cy) < this.param(a.x, a.y, 'radius') * T + 6) { e.dot(this.param(a.x, a.y, 'dmg') * dt, game); e.hitFlash = 0.1; } }
      else if (k === 'crusher') { if (s.phase === 1 && s.ext > 0.05) { const r = { x: a.x * T + 2, y: a.y * T + 10, w: T - 4, h: s.ext * T + 6 }; if (overlap(e, r)) e.hurt(this.param(a.x, a.y, 'dmg'), 0, 260, 'crush', 0.45, game); } }
      else if (k === 'mine') { if (game && Math.hypot(e.x + e.w / 2 - cx, e.y + e.h / 2 - (cy + 6)) < 26) { const rs = this.param(a.x, a.y, 'respawn'); s.gone = rs > 0 ? this.t + rs : Infinity; game.explode(cx, cy + 4, this.param(a.x, a.y, 'radius'), this.param(a.x, a.y, 'dmg'), -1); } }
    }
  }

  cellsIn(r) { const out = [], x0 = Math.max(0, Math.floor(r.x / TILE)), x1 = Math.min(this.w - 1, Math.floor((r.x + r.w) / TILE)), y0 = Math.max(0, Math.floor(r.y / TILE)), y1 = Math.min(this.h - 1, Math.floor((r.y + r.h) / TILE)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]); return out; }
  hitTile(x, y, dmg, game) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const id = this.grid[y * this.w + x]; if (!id) return; const d = BLOCKS[id - 1];
    if (d.key === 'door') { const hp = this.param(x, y, 'hp'); if (hp <= 0) return; const s = this.state(x, y); s.hp -= dmg; s.flash = 0.12; if (s.hp <= 0) { s.open = true; s.unlocked = true; s.broken = true; if (game) { game.sfxAt('break', x * TILE, y * TILE); game.particles.burst(x * TILE + 16, y * TILE + 16, 12, '#8d97a5', 160, 0.5, 3); } } return; }
    if (!d.hp) return;
    const s = this.state(x, y); s.hp -= dmg; s.flash = 0.12;
    if (s.hp <= 0) this.removeTile(x, y, game);
  }
  removeTile(x, y, game) {
    const id = this.grid[y * this.w + x], d = BLOCKS[id - 1];
    this.grid[y * this.w + x] = 0; delete this.props[x + ',' + y]; delete this.st[x + ',' + y];
    this.actives = this.actives.filter(a => !(a.x === x && a.y === y));
    if (game) { game.sfxAt('break', x * TILE, y * TILE); game.particles.burst(x * TILE + 16, y * TILE + 16, 10, d.color, 150, 0.5, 3); }
  }
  // Клетки под ногами сущности
  under(e) {
    const out = [], ty = Math.floor((e.y + e.h + 2) / TILE); if (ty < 0 || ty >= this.h) return out;
    for (let tx = Math.floor(e.x / TILE); tx <= Math.floor((e.x + e.w - 0.01) / TILE); tx++) { if (tx < 0 || tx >= this.w) continue; const id = this.grid[ty * this.w + tx]; if (id) out.push({ id, d: BLOCKS[id - 1], x: tx, y: ty }); }
    return out;
  }
}

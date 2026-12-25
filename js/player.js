'use strict';
const PHYS = { speed: 270, accG: 3200, accA: 1900, fric: 2800, grav: 2100, jump: 650, maxFall: 1250 };

// Движение прямоугольника e с коллизиями по клеткам
function moveCollide(e, world, dt) {
  const T = TILE, steps = Math.max(1, Math.ceil(Math.max(Math.abs(e.vx), Math.abs(e.vy)) * dt / 12)), sdt = dt / steps;
  const colV = tx => { for (let ty = Math.floor(e.y / T); ty <= Math.floor((e.y + e.h - 0.01) / T); ty++) if (world.solid(tx, ty, e, 'side')) return true; return false; };
  const colH = (ty, dir, py) => { for (let tx = Math.floor(e.x / T); tx <= Math.floor((e.x + e.w - 0.01) / T); tx++) if (world.solid(tx, ty, e, dir, py)) return true; return false; };
  e.onGround = false;
  for (let i = 0; i < steps; i++) {
    e.x += e.vx * sdt;
    if (e.vx > 0) { const tx = Math.floor((e.x + e.w - 0.01) / T); if (colV(tx)) { e.x = tx * T - e.w - 0.01; e.vx = 0; } }
    else if (e.vx < 0) { const tx = Math.floor(e.x / T); if (colV(tx)) { e.x = (tx + 1) * T + 0.01; e.vx = 0; } }
    const py = e.y; e.y += e.vy * sdt;
    if (e.vy >= 0) { const ty = Math.floor((e.y + e.h) / T); if (colH(ty, 'down', py)) { e.y = ty * T - e.h - 0.01; if (e.vy > 0) e.landedVy = e.vy; e.vy = 0; e.onGround = true; } }
    if (e.vy < 0) { const ty = Math.floor(e.y / T); if (colH(ty, 'up', py)) { e.y = (ty + 1) * T + 0.01; e.vy = 0; } }
  }
}

class Player {
  constructor(idx, x, y, skin, loadout, ctrl, name) {
    this.idx = idx; this.x = x; this.y = y; this.w = 18; this.h = 44; this.vx = 0; this.vy = 0;
    this.facing = idx === 0 ? 1 : -1; this.onGround = false; this.coyote = 0; this.jbuf = 0; this.dropping = 0; this.portalCd = 0;
    this.maxHp = 100; this.hp = 100; this.inv = 0; this.alive = true; this.respawnT = 0; this.deadT = 0; this.hitFlash = 0; this.stun = 0; this.slowT = 0; this.burn = 0;
    this.keys = {}; this.cp = null; this.cpPos = null; this.spawn = { x, y };
    this.slots = (loadout || []).filter(id => id >= 2 && id <= WEAPONS.length).slice(0, 3); this.slot = 0; this.ammo = {};
    this.cd = 0; this.swingT = 0; this.swingDur = 0.2; this.pending = -1; this.pendW = null; this.runPh = 0; this.firing = 0; this.interactHit = false; this.trailT = 0; this.landedVy = 0;
    this.skin = skin; this.ctrl = ctrl; this.name = name; this.stats = { kills: 0, deaths: 0, dmg: 0 };
    this.slots.forEach(id => this.refill(id));
  }
  refill(id) { const w = WPN(id); if (w.ammo) this.ammo[id] = w.ammo; }
  weapon() { const id = this.slots[this.slot]; if (!id) return WPN(1); const w = WPN(id); return (w.ammo && !(this.ammo[id] > 0)) ? WPN(1) : w; }
  giveWeapon(id, game) {
    const w = WPN(id); this.refill(id);
    if (!this.slots.includes(id)) { if (this.slots.length < 3) { this.slots.push(id); this.slot = this.slots.length - 1; } else { this.slots[this.slot] = id; } }
    else this.slot = this.slots.indexOf(id);
    if (game) game.msg(`${this.name}: ${w.name}`, this.idx);
  }
  cycle(d) { const n = this.slots.length; if (n > 1) this.slot = (this.slot + d + n) % n; }
  update(dt, game, c) {
    if (!this.alive) { this.deadT += dt; this.respawnT -= dt; if (this.respawnT <= 0 && game.state === 'play') game.respawn(this); return; }
    this.cd -= dt; this.inv -= dt; this.hitFlash -= dt; this.stun -= dt; this.portalCd -= dt; this.dropping -= dt; this.slowT -= dt; this.burn -= dt; this.interactHit = false; this.landedVy = 0;
    if (c.downHit) this.interactHit = true;
    if (c.prevHit) this.cycle(-1); if (c.nextHit) this.cycle(1);
    const w = this.weapon(), slow = this.slowT > 0 ? 0.45 : 1, mv = PHYS.speed * slow * (this.firing > 0 && w.slow ? w.slow : 1);
    let dir = (c.right ? 1 : 0) - (c.left ? 1 : 0); if (this.stun > 0) dir = 0;
    if (dir) { this.facing = dir; const a = this.onGround ? PHYS.accG : PHYS.accA; if (Math.abs(this.vx) <= mv || this.vx * dir < 0) this.vx = clamp(this.vx + dir * a * dt, -mv, mv); }
    else if (this.onGround) { const f = (this.onIce ? PHYS.fric * 0.05 : PHYS.fric) * dt; if (Math.abs(this.vx) <= f) this.vx = 0; else this.vx -= Math.sign(this.vx) * f; }
    if (c.upHit) this.jbuf = 0.12; this.jbuf -= dt; this.coyote = this.onGround ? 0.1 : this.coyote - dt;
    if (this.jbuf > 0 && this.coyote > 0) { this.vy = -PHYS.jump; this.jbuf = 0; this.coyote = 0; this.onGround = false; if (this.onIce) this.vx += dir * 40; game.sfxAt('jump', this.x, this.y); game.particles.burst(this.x + 9, this.y + this.h, 5, 'rgba(255,255,255,0.7)', 60, 0.3, 2, -100); }
    if (!c.up && this.vy < -220) this.vy += 1600 * dt;
    if (c.down && this.onGround && this.onOneway) { this.dropping = 0.25; this.y += 3; this.onGround = false; }
    this.vy = Math.min(this.vy + PHYS.grav * dt, PHYS.maxFall);
    const wasGround = this.onGround; moveCollide(this, game.world, dt);
    this.onIce = false; this.onOneway = false;
    if (this.onGround) {
      let conv = 0;
      for (const u of game.world.under(this)) {
        if (u.d.key === 'ice') this.onIce = true; if (u.d.solid === 'oneway') this.onOneway = true;
        if (u.d.key === 'conveyor') conv += game.world.param(u.x, u.y, 'speed');
        if (u.d.key === 'trampoline' && !wasGround) { const pw = game.world.param(u.x, u.y, 'power'); this.vy = -pw; this.onGround = false; game.world.state(u.x, u.y).squash = 0.25; game.sfxAt('bounce', this.x, this.y); game.particles.burst(this.x + 9, this.y + this.h, 8, '#ff5c8a', 120, 0.4, 2); }
      }
      if (conv) { const ox = this.x; this.x += conv * dt; const fake = this; const T = TILE; const solidAtX = () => { for (let ty = Math.floor(this.y / T); ty <= Math.floor((this.y + this.h - 0.01) / T); ty++) if (game.world.solid(Math.floor((this.x + (conv > 0 ? this.w : 0)) / T), ty, fake, 'side')) return true; return false; }; if (solidAtX()) this.x = ox; void ox; }
      if (!wasGround) { if (this.landedVy > 500) { game.sfxAt('land', this.x, this.y); game.particles.burst(this.x + 9, this.y + this.h, 6, 'rgba(255,255,255,0.6)', 80, 0.3, 2, -100); } }
    }
    game.world.applyHazards(this, dt, game);
    if (!this.alive) return;
    if (this.burn > 0) this.dot(10 * dt, game);
    if (this.firing > 0) this.firing -= dt;
    if (c.atk && this.cd <= 0 && game.state === 'play') this.attack(game, w);
    if (this.pending >= 0) { this.pending -= dt; if (this.pending < 0) { if (this.pendW.thrown) this.fire(game, this.pendW, this.x + this.w / 2, this.y + 16, this.facing); else this.meleeHit(game, this.pendW); } }
    if (this.swingT > 0) this.swingT -= dt;
    if (this.onGround && Math.abs(this.vx) > 20) this.runPh += dt * Math.abs(this.vx) / 22;
    // След от скина
    const tr = this.skin.trail; if (tr && tr !== 'none' && (Math.abs(this.vx) + Math.abs(this.vy) > 300)) { this.trailT -= dt; if (this.trailT <= 0) { this.trailT = 0.03; const col = tr === 'rainbow' ? `hsl(${(game.time * 300) % 360},100%,60%)` : tr === 'smoke' ? 'rgba(200,200,220,0.5)' : this.skin.glow; game.particles.add(this.x + 9, this.y + 24, rand(-30, 30), rand(-30, 30), 0.5, col, tr === 'smoke' ? 7 : 3, tr === 'spark' ? -50 : 0); } }
  }
  attack(game, w) {
    const f = this.facing, cx = this.x + this.w / 2, cy = this.y + 16;
    this.cd = w.cd; this.swingDur = w.swing; this.swingT = w.swing;
    if (w.ammo) this.ammo[w.id]--;
    if (w.cat === 'melee' || w.thrown) { this.pending = w.thrown ? 0.12 : 0.04; this.pendW = w; if (w.lunge) this.vx += f * w.lunge; game.sfxAt(w.thrown ? 'throw' : (w.sfx || 'swing'), cx, cy); }
    else { this.swingDur = 0.16; this.swingT = 0.16; this.fire(game, w, cx, cy, f); }
    if (w.ammo && this.ammo[w.id] <= 0) { game.msg(`${this.name}: ${w.name} закончилось`, this.idx); this.cycle(1); }
  }
  fire(game, w, cx, cy, f) {
    const pr = w.proj;
    if (pr.type === 'laser') {
      let ex = cx + f * 16; const stopX = cx + f * pr.len;
      while (f > 0 ? ex < stopX : ex > stopX) { if (game.world.solid(Math.floor(ex / TILE), Math.floor(cy / TILE), null, 'side')) break; ex += f * 8; }
      const lo = Math.min(cx, ex), hi = Math.max(cx, ex);
      for (const p of game.players) if (p !== this && p.alive && p.x + p.w > lo && p.x < hi && cy > p.y - 3 && cy < p.y + p.h + 3) { p.dot(w.dmg, game); p.hitFlash = 0.06; this.stats.dmg += w.dmg; }
      game.beams.push({ x1: cx + f * 14, y1: cy, x2: ex, y2: cy, color: w.color, life: 0.07, max: 0.07 });
      game.shakeAt(1, cx, cy); game.sfxAt(w.sfx || 'laser', cx, cy); return;
    }
    const n = pr.count || 1;
    for (let i = 0; i < n; i++) {
      const a = pr.spread ? rand(-pr.spread, pr.spread) : 0, sp = pr.speed * (pr.type === 'flame' ? rand(0.7, 1.1) : 1);
      let vx, vy;
      if (w.thrown) { vx = f * sp * 0.8; vy = -sp * 0.55; }
      else if (pr.type === 'grenade' || pr.type === 'rocket') { vx = Math.cos(a) * sp * f; vy = Math.sin(a) * sp - (pr.type === 'grenade' ? 140 : 0); }
      else { vx = Math.cos(a) * sp * f; vy = Math.sin(a) * sp; }
      game.spawnProj(new Projectile({ x: cx + f * 14, y: cy - 2, vx, vy, r: pr.r, dmg: w.dmg, owner: this.idx, type: pr.type, life: pr.life, grav: pr.grav || 0, pierce: w.pierce || 0, explode: pr.explode || 0, bounce: !!pr.bounce, fuse: !!pr.fuse, fire: !!pr.fire, knock: w.knock || 160, color: w.color }));
    }
    this.vx -= f * (w.kick || 0);
    if (pr.type !== 'flame') game.particles.burst(cx + f * 22, cy - 2, 4, '#ffd27a', 160, 0.15, 2, 0);
    game.sfxAt(w.sfx || 'shoot', cx, cy);
    if (w.shake) game.shakeAt(w.shake, cx, cy);
  }
  meleeHit(game, w) {
    const f = this.facing, cx = this.x + this.w / 2;
    const r = { x: f > 0 ? cx : cx - w.range, y: this.y + (w.thin ? 14 : w.wide ? -6 : 2), w: w.range, h: this.h - (w.thin ? 28 : w.wide ? -12 : 4) };
    let hit = false;
    for (const p of game.players) if (p !== this && p.alive && overlap(r, p)) { if (p.hurt(w.dmg, f * w.knock, -160, 'melee', 0.45, game)) { hit = true; this.stats.dmg += w.dmg; game.particles.burst(p.x + p.w / 2, p.y + 20, 8, '#ff6a6a', 180, 0.35, 2.5); } }
    for (const [tx, ty] of game.world.cellsIn(r)) { const d = BLOCKS[game.world.grid[ty * game.world.w + tx] - 1]; if (d && (d.hp || d.key === 'door')) { game.world.hitTile(tx, ty, w.dmg * 0.6, game); hit = true; } }
    if (w.deflect) for (const q of game.projs) if (!q.dead && q.owner !== this.idx && !q.explode && q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.h) { q.owner = this.idx; q.vx = f * Math.max(700, Math.abs(q.vx) * 1.2); q.vy *= 0.3; game.particles.burst(q.x, q.y, 6, w.color, 160, 0.3, 2); }
    if (hit) { game.sfxAt('hit', cx, this.y); if (w.shake) game.shakeAt(w.shake, cx, this.y); }
  }
  hurt(dmg, kx, ky, type, inv = 0.45, game) {
    if (!this.alive || dmg <= 0 || this.inv > 0) return false;
    this.hp -= dmg; this.inv = inv; this.hitFlash = 0.15; this.stun = Math.min(0.25, 0.08 + dmg / 400); this.vx += kx; this.vy += ky;
    if (game) { game.sfxAt('hurt', this.x, this.y); game.markHit(this); }
    if (this.hp <= 0) this.die(game, type);
    return true;
  }
  dot(d, game) { if (!this.alive) return; this.hp -= d; if (this.hp <= 0) this.die(game, 'hazard'); }
  die(game, cause) {
    this.alive = false; this.hp = 0; this.deadT = 0; this.respawnT = game.mode === 'duel' ? 2.2 : 1.3; this.stats.deaths++;
    game.particles.burst(this.x + 9, this.y + 22, 24, this.skin.body.length === 7 ? this.skin.body : '#fff', 260, 0.7, 3);
    game.sfxAt('death', this.x, this.y); game.onDeath(this, cause);
  }
  draw(ctx, game) {
    const t = game.time;
    if (!this.alive) { if (this.deadT < 2) drawStick(ctx, this.skin, this.x + 9, this.y + this.h, { t, state: 'idle', facing: this.facing, dead: this.deadT, weapon: null, atk: -1 }); return; }
    const st = !this.onGround ? (this.vy < 0 ? 'jump' : 'fall') : Math.abs(this.vx) > 30 ? 'run' : 'idle';
    const atk = this.swingT > 0 ? 1 - this.swingT / this.swingDur : -1;
    if (this.inv > 0 && this.inv < 1.5 && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha = 0.55;
    drawStick(ctx, this.skin, this.x + 9, this.y + this.h, { t, state: st, runPh: this.runPh, speed: Math.min(1, Math.abs(this.vx) / PHYS.speed), atk, weapon: this.weapon(), facing: this.facing, hurt: this.hitFlash });
    ctx.globalAlpha = 1;
  }
}

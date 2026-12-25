'use strict';
// =============================== ЧАСТИЦЫ ===============================
class Particles {
  constructor(n = 600) { this.list = []; this.n = n; }
  add(x, y, vx, vy, life, color, size = 3, grav = 0) { if (this.list.length >= this.n) this.list.shift(); this.list.push({ x, y, vx, vy, life, max: life, color, size, grav }); }
  burst(x, y, n, color, speed = 150, life = 0.5, size = 3, grav = 400) { for (let i = 0; i < n; i++) { const a = rand(TAU), s = rand(0.3, 1) * speed; this.add(x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.5, 1) * life, color, rand(0.6, 1.3) * size, grav); } }
  update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; p.life -= dt; if (p.life <= 0) { this.list.splice(i, 1); continue; } p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
  draw(ctx) { for (const p of this.list) { ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.fillStyle = p.color; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); } ctx.globalAlpha = 1; }
  clear() { this.list.length = 0; }
}

// =============================== СНАРЯДЫ ===============================
class Projectile {
  constructor(o) {
    Object.assign(this, { x: 0, y: 0, vx: 0, vy: 0, r: 3, grav: 0, life: 1, pierce: 0, explode: 0, bounce: false, fuse: false, fire: false, owner: -1, type: 'bullet', rot: 0, dead: false, t: 0, knock: 160, dmg: 1, color: '#fff', dir: 1 }, o);
    this.hitSet = new Set(); this.px = this.x; this.py = this.y;
  }
  update(dt, game) {
    const w = game.world; this.t += dt; this.life -= dt;
    if (this.life <= 0) { this.end(game); return; }
    const sp = Math.hypot(this.vx, this.vy), n = Math.max(1, Math.ceil(sp * dt / 8)), h = dt / n;
    const fake = { dropping: 0, h: 0, py: -1e9 };
    for (let i = 0; i < n && !this.dead; i++) {
      this.vy += this.grav * h;
      this.px = this.x; this.py = this.y; this.x += this.vx * h; this.y += this.vy * h;
      const tx = Math.floor(this.x / TILE), ty = Math.floor(this.y / TILE);
      if (w.solid(tx, ty, fake, 'side')) {
        if (this.bounce || this.type === 'boulder' || this.type === 'molotov') {
          if (this.fire) { this.end(game); break; }
          const nx = this.px + this.vx * h, ny = this.py + this.vy * h;
          const sx = w.solid(Math.floor(nx / TILE), Math.floor(this.py / TILE), fake, 'side'), sy = w.solid(Math.floor(this.px / TILE), Math.floor(ny / TILE), fake, 'side');
          if (sx) { this.vx *= this.type === 'boulder' ? -0.35 : -0.45; this.x = this.px; }
          if (sy) { this.vy *= this.type === 'boulder' ? -0.25 : -0.5; this.vx *= 0.85; this.y = this.py; }
          if (!sx && !sy) { this.x = this.px; this.y = this.py; this.vx *= -0.4; this.vy *= -0.4; }
          if (Math.abs(this.vy) < 40) this.vy = 0;
          if (Math.abs(this.vx) < 20 && this.type !== 'boulder') this.vx = 0;
          if (this.type === 'boulder') { this.vx = this.dir * 170; if (sy) this.vy = 0; }
        } else {
          if (this.explode) this.end(game); else { w.hitTile(tx, ty, this.dmg, game); this.dead = true; game.particles.burst(this.x, this.y, 5, this.color, 100, 0.25, 2); }
          break;
        }
      }
      if (this.type === 'boulder' && i % 2 === 0) {
        // валун катится по земле
        const gy = Math.floor((this.y + this.r + 2) / TILE);
        if (w.solid(Math.floor(this.x / TILE), gy, fake, 'down')) { this.vy = Math.min(this.vy, 0); this.vx = this.dir * 170; }
      }
      for (const p of game.players) {
        if (!p.alive || p.idx === this.owner || this.hitSet.has(p.idx)) continue;
        const cx = clamp(this.x, p.x, p.x + p.w), cy = clamp(this.y, p.y, p.y + p.h);
        if ((this.x - cx) ** 2 + (this.y - cy) ** 2 < this.r * this.r) {
          if (this.explode) { this.end(game); break; }
          if (this.type === 'flame') { p.hurt(this.dmg, Math.sign(this.vx) * 30, -20, 'fire', 0.12, game); this.hitSet.add(p.idx); }
          else { p.hurt(this.dmg, Math.sign(this.vx || 1) * (this.knock || 160), this.type === 'boulder' ? -380 : -120, 'proj', 0.45, game); if (this.pierce > 0) { this.pierce--; this.hitSet.add(p.idx); } else this.dead = true; }
          if (this.dead) { game.particles.burst(this.x, this.y, 6, '#ff6a6a', 140, 0.3, 2); break; }
        }
      }
    }
  }
  end(game) {
    this.dead = true;
    if (this.explode) game.explode(this.x, this.y, this.explode, this.dmg, this.owner);
    if (this.fire) game.fire(this.x, this.y);
  }
  draw(ctx, t) {
    ctx.save(); ctx.translate(this.x, this.y);
    switch (this.type) {
      case 'bullet': ctx.strokeStyle = this.color || '#ffe9a8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-this.vx * 0.012, -this.vy * 0.012); ctx.lineTo(0, 0); ctx.stroke(); circle(ctx, 0, 0, this.r, '#fff'); break;
      case 'arrow': case 'dart': ctx.rotate(Math.atan2(this.vy, this.vx)); line(ctx, -14, 0, 8, 0, '#8b5a2b', 2.5); poly(ctx, [[8, -3], [14, 0], [8, 3]], '#dfe6ee'); poly(ctx, [[-14, -3], [-10, 0], [-14, 3]], '#e5533d'); break;
      case 'rocket': ctx.rotate(Math.atan2(this.vy, this.vx)); rrect(ctx, -12, -4, 22, 8, 3, '#4b5a3a'); poly(ctx, [[10, -5], [18, 0], [10, 5]], '#c0392b'); circle(ctx, -14 + rand(-2, 2), rand(-3, 3), 4 + rand(2), '#ff8c2a'); break;
      case 'grenade': ctx.rotate(this.t * 6); circle(ctx, 0, 0, this.r, '#2e7d32'); rect(ctx, -2, -this.r - 3, 4, 3, '#888'); break;
      case 'dynamite': ctx.rotate(this.t * 4); rect(ctx, -4, -8, 8, 16, '#c0392b'); rect(ctx, -4, -2, 8, 3, '#222'); if (Math.sin(this.t * 20) > 0) circle(ctx, 2, -10, 2, '#ffd93d'); break;
      case 'molotov': ctx.rotate(this.t * 5); rect(ctx, -4, -6, 8, 12, 'rgba(180,220,255,0.6)'); rect(ctx, -2, -10, 4, 4, '#888'); circle(ctx, 0, -13, 4, '#ff8c2a'); break;
      case 'flame': { const a = this.life / 0.42; ctx.globalAlpha = a; circle(ctx, 0, 0, this.r * (1.4 - a * 0.4), a > 0.55 ? '#ffe066' : '#ff8c2a'); break; }
      case 'plasma': ctx.shadowColor = '#7dff5c'; ctx.shadowBlur = 12; circle(ctx, 0, 0, this.r, '#7dff5c'); circle(ctx, 0, 0, this.r * 0.5, '#fff'); break;
      case 'boulder': ctx.rotate(this.rot); circle(ctx, 0, 0, this.r, '#6b7078'); circle(ctx, -4, -4, 3, '#55595f'); circle(ctx, 5, 3, 4, '#55595f'); circle(ctx, 2, -7, 2, '#55595f'); circle(ctx, -6, 6, 2.5, '#55595f'); break;
    }
    ctx.restore();
  }
}

class Explosion {
  constructor(x, y, r) { this.x = x; this.y = y; this.r = r; this.t = 0; this.dur = 0.5; }
  update(dt) { this.t += dt; }
  get dead() { return this.t >= this.dur; }
  draw(ctx) {
    const p = this.t / this.dur, rr = this.r * (0.3 + 0.7 * easeOut(p));
    ctx.save(); ctx.globalAlpha = 1 - p; ctx.shadowColor = '#ff8c2a'; ctx.shadowBlur = 30;
    circle(ctx, this.x, this.y, rr, `rgba(255,${140 - p * 100 | 0},40,${0.75 - p * 0.5})`); ctx.shadowBlur = 0; circle(ctx, this.x, this.y, rr * 0.55 * (1 - p), `rgba(255,245,180,${0.9 - p})`);
    ctx.strokeStyle = `rgba(255,255,255,${0.8 - p})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.x, this.y, this.r * (0.5 + p * 0.8), 0, TAU); ctx.stroke(); ctx.restore();
  }
}

class FirePatch {
  constructor(x, y, life) { this.x = x; this.y = y; this.w = 30; this.h = 14; this.life = life; this.max = life; }
  update(dt, game) {
    this.life -= dt;
    for (const p of game.players) if (p.alive && overlap(p, this)) { p.dot(16 * dt, game); p.burn = 0.3; }
  }
  draw(ctx, t) {
    const a = clamp(this.life / this.max * 2, 0, 1); ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < 4; i++) { const fx = this.x + this.w * (0.15 + i * 0.24), h = 8 + Math.abs(Math.sin(t * 9 + i * 2)) * 12; circle(ctx, fx, this.y + this.h - h * 0.4, h * 0.45, '#ff8c2a'); circle(ctx, fx, this.y + this.h - h * 0.6, h * 0.22, '#ffe066'); }
    ctx.restore();
  }
}

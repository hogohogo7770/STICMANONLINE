'use strict';
// =============================== ЗАПУСК ===============================
function boot() {
  UI.init(); Game.init(); Input.init(); Sfx.on = Settings.sfx !== false;
  Input.onKey = e => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    Sfx.ready();
    if (e.code === 'KeyM' && Game.screen !== 'editor') { Sfx.on = !Sfx.on; Settings.sfx = Sfx.on; saveSettings(); toast(Sfx.on ? 'Звук включён' : 'Звук выключен'); return; }
    if (Game.screen === 'editor' && Editor.active) { if (e.code === 'Space') e.preventDefault(); Editor.onKey(e); return; }
    if (e.code === 'Escape') { e.preventDefault(); Game.onEsc(); }
  };
  addEventListener('pointerdown', () => Sfx.ready(), { once: false });
  Game.showMenu();
  let last = performance.now();
  const loop = ts => { const dt = Math.min(0.033, Math.max(0, (ts - last) / 1000)); last = ts; Game.frame(dt); Input.end(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
addEventListener('DOMContentLoaded', boot);

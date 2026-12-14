// input.js — mouse + keyboard: select, move, forecast, strike, abilities,
// shove, overwatch, relic draft, help. Buttons come from the last render.
import { heroesOf, foesOf, selected, unitAt, moveTiles, effectiveRange,
  moveUnit, heroAttack, shove, useAbility, overwatch, endTurn, pickRelic, dist } from './world.js';
import { tileAt } from './render.js';
import { toggleMute } from './audio.js';

export function attachInput(canvas, state, restart) {
  const toLocal = (ev) => {
    const r = canvas.getBoundingClientRect();
    return [(ev.clientX - r.left) * 1280 / r.width, (ev.clientY - r.top) * 800 / r.height];
  };
  canvas.addEventListener('pointermove', (ev) => {
    const [px, py] = toLocal(ev);
    state.battle.hover = tileAt(px, py);
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const [px, py] = toLocal(ev);
    clickAt(state, px, py, restart);
  });
  window.addEventListener('keydown', (ev) => keyPress(state, ev, restart));
}
export function clickAt(state, px, py, restart) {
  const b = state.battle;
  if (state.screen === 'help') { state.screen = 'battle'; return; }
  for (const btn of [...(state._buttons || [])].reverse()) {
    if (px < btn.x || px > btn.x + btn.w || py < btn.y || py > btn.y + btn.h) continue;
    if (btn.id === 'help') { state.screen = 'help'; return; }
    if (btn.id === 'mute') { toggleMute(); return; }
    if (btn.id === 'restart') { restart(); return; }
    if (btn.id === 'relic') { pickRelic(state, btn.idx); return; }
    if (state.screen !== 'battle' || b.phase !== 'player') return;
    if (btn.id === 'end') { endTurn(state); return; }
    if (btn.id === 'select') { b.selectedId = btn.unitId; b.mode = 'move'; return; }
    if (btn.id === 'move') { b.mode = 'move'; return; }
    if (btn.id === 'shove') { b.mode = 'shove'; return; }
    if (btn.id === 'overwatch') { const s = selected(b); if (s && !s.acted) overwatch(state, s); return; }
    if (btn.id === 'ability') { b.mode = 'ability'; b.abilityIdx = btn.idx; return; }
  }
  if (state.screen !== 'battle' || b.phase !== 'player') return;
  const tile = tileAt(px, py);
  if (!tile) return;
  const sel = selected(b), clicked = unitAt(b, tile.x, tile.y);
  if (clicked && clicked.side === 'hero') { b.selectedId = clicked.id; b.mode = 'move'; return; }
  if (!sel || sel.side !== 'hero') return;
  if (b.mode === 'ability' && !sel.acted) {
    const ab = sel.abilities[b.abilityIdx];
    const d = Math.abs(tile.x - sel.x) + Math.abs(tile.y - sel.y);
    if (d <= (ab.range ?? 99) && useAbility(state, sel, b.abilityIdx, tile.x, tile.y)) b.mode = 'move';
    return;
  }
  if (clicked && clicked.side === 'foe' && !sel.acted) {
    if (b.mode === 'shove' && dist(sel, clicked) === 1) { shove(state, sel, clicked); b.mode = 'move'; return; }
    const d = dist(sel, clicked);
    if (d >= sel.rng[0] && d <= effectiveRange(state, sel)) { heroAttack(state, sel, clicked); return; }
  }
  if (!sel.moved && moveTiles(state, sel).has(`${tile.x},${tile.y}`)) moveUnit(state, sel, tile.x, tile.y);
}
export function keyPress(state, ev, restart) {
  const b = state.battle, k = ev.key.toLowerCase();
  if (k === 'h' || k === '?') { state.screen = state.screen === 'help' ? 'battle' : 'help'; return; }
  if (k === 'm') { toggleMute(); return; }
  if (state.screen === 'draft' && ['1', '2', '3'].includes(k)) { pickRelic(state, Number(k) - 1); return; }
  if ((state.screen === 'victory' || state.screen === 'defeat') && k === 'enter') { restart(); return; }
  if (state.screen !== 'battle' || b.phase !== 'player') return;
  const sel = selected(b);
  if (k === ' ') { ev.preventDefault(); endTurn(state); }
  else if (k === 'tab') { ev.preventDefault();
    const ready = heroesOf(b).filter((u) => !u.acted);
    const next = ready.find((u) => u.id !== b.selectedId) || ready[0];
    if (next) { b.selectedId = next.id; b.mode = 'move'; } }
  else if (k === 'q') { b.mode = 'ability'; b.abilityIdx = 0; }
  else if (k === 'w') { b.mode = 'ability'; b.abilityIdx = 1; }
  else if (k === 'e') b.mode = 'shove';
  else if (k === 'r' && sel && !sel.acted) overwatch(state, sel);
  else if (k === 'escape') { b.mode = 'move'; b.forecastFor = null; }
  else if (k.startsWith('arrow')) {
    ev.preventDefault();
    const cur = b.hover || (sel ? { x: sel.x, y: sel.y } : { x: 0, y: 0 });
    const d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    b.hover = { x: Math.max(0, Math.min(11, cur.x + d[0])), y: Math.max(0, Math.min(8, cur.y + d[1])) };
  } else if (k === 'enter' && b.hover) {
    const { BOARD_X, BOARD_Y, TILE } = { BOARD_X: 14, BOARD_Y: 76, TILE: 62 };
    clickAt(state, BOARD_X + b.hover.x * TILE + 31, BOARD_Y + b.hover.y * TILE + 31, restart);
  }
}
export { foesOf };

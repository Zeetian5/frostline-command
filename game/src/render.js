// render.js — Frostline Command at 1280×800: saturated aurora header, a
// high-contrast glacier board with big units, and a dense command panel
// (objective, turn order, roster, abilities, exact intents, terrain key).
import { BOARD_W, BOARD_H, TERRAIN, MISSIONS } from './data.js';
import { heroesOf, foesOf, selected, terrainAt, moveTiles, rangeTiles,
  effectiveRange, forecast, unitAt, dist } from './world.js';
import { drawUnit, drawTerrainGlyph } from './art.js';

export const VIEW_W = 1280, VIEW_H = 800;
export const BOARD_X = 14, BOARD_Y = 76, TILE = 62;
export const PANEL_X = 772, PANEL_W = 494;
export const tileCenter = (x, y) => [BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2];
export function tileAt(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE), y = Math.floor((py - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H ? { x, y } : null;
}
const F = (w, s) => `${w} ${s}px Arial, Helvetica, sans-serif`;
function rr(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function clip(ctx, str, maxW, font) {
  ctx.font = font;
  if (ctx.measureText(str).width <= maxW) return str;
  while (str.length > 3 && ctx.measureText(str + '…').width > maxW) str = str.slice(0, -1);
  return str + '…';
}

export function render(ctx, state) {
  state._buttons = [];
  drawBackdrop(ctx, state);
  drawHeader(ctx, state);
  drawBoard(ctx, state);
  drawBottomBar(ctx, state);
  drawPanel(ctx, state);
  if (state.screen === 'draft') drawDraft(ctx, state);
  if (state.screen === 'victory') drawEnd(ctx, state, true);
  if (state.screen === 'defeat') drawEnd(ctx, state, false);
  if (state.screen === 'help') drawHelp(ctx, state);
}
function drawBackdrop(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#071a38'); g.addColorStop(0.55, '#0a2a52'); g.addColorStop(1, '#0d3a5e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // aurora ribbons
  const ribbons = [['rgba(63,224,197,.35)', 26], ['rgba(255,92,168,.28)', 44], ['rgba(183,139,255,.3)', 60]];
  for (const [color, base] of ribbons) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW_W; x += 32) {
      const y = base + Math.sin(x / 190 + state.t * 0.4 + base) * 13;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color; ctx.lineWidth = 15; ctx.stroke();
  }
  for (let i = 0; i < 70; i++) { // stars, deterministic
    const x = (i * 173) % VIEW_W, y = (i * 97) % 70;
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x, y, 2, 2);
  }
}
function drawHeader(ctx, state) {
  const b = state.battle;
  text(ctx, '❄', 34, 34, F(900, 34), '#7fe7ff', 'center');
  text(ctx, 'FROSTLINE COMMAND', 60, 27, F(900, 34), '#ffffff');
  text(ctx, 'Aurora wardens of the glacier road · 10 missions · 8 classes · 18 tactics', 62, 52, F(700, 14), '#aee9ff');
  const pill = `Mission ${state.missionIdx + 1}/10 · ${b.mission.name} · Turn ${b.turn}`;
  rr(ctx, 742, 12, 404, 40, 20, 'rgba(7,26,56,.85)', '#3fe0c5');
  text(ctx, clip(ctx, pill, 388, F(800, 16)), 944, 33, F(800, 16), '#ffffff', 'center');
  rr(ctx, 1156, 12, 50, 40, 12, 'rgba(7,26,56,.85)', '#3fe0c5');
  text(ctx, '?', 1181, 33, F(900, 20), '#ffffff', 'center');
  state._buttons.push({ id: 'help', x: 1156, y: 12, w: 50, h: 40 });
  rr(ctx, 1214, 12, 52, 40, 12, 'rgba(7,26,56,.85)', '#3fe0c5');
  text(ctx, '♪', 1240, 33, F(900, 20), '#ffffff', 'center');
  state._buttons.push({ id: 'mute', x: 1214, y: 12, w: 52, h: 40 });
}
function drawBoard(ctx, state) {
  const b = state.battle, sel = selected(b);
  rr(ctx, BOARD_X - 6, BOARD_Y - 6, BOARD_W * TILE + 12, BOARD_H * TILE + 12, 16, '#06263f', '#3fe0c5');
  for (let x = 0; x < BOARD_W; x++) for (let y = 0; y < BOARD_H; y++) {
    const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
    const t = terrainAt(b, x, y);
    ctx.fillStyle = (x + y) % 2 ? '#155e7a' : '#1a7291';
    if (t === 'deep') ctx.fillStyle = '#cfeaff';
    if (t === 'crack') ctx.fillStyle = '#7fd4ff';
    if (t === 'pine') ctx.fillStyle = '#0e5a4a';
    if (t === 'gate') ctx.fillStyle = '#2a4a9a';
    ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.fillRect(px + 1, py + 1, TILE - 2, 5);
    const [cx, cy] = tileCenter(x, y);
    if (t !== 'ice') drawTerrainGlyph(ctx, t, cx, cy + 4, TILE * 0.92);
    else { ctx.fillStyle = 'rgba(255,255,255,.4)';
      ctx.fillRect(cx - 16 + ((x * 7 + y * 13) % 26), cy + ((x * 11 + y * 5) % 22) - 10, 8, 2);
      ctx.fillRect(cx - 12 + ((x * 17 + y * 3) % 22), cy + ((x * 5 + y * 19) % 24) - 6, 5, 2);
      if ((x + y * 2) % 5 === 0) { ctx.strokeStyle = 'rgba(174,233,255,.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px + 8, py + TILE - 10); ctx.lineTo(px + TILE - 14, py + 12); ctx.stroke(); } }
  }
  // move + range overlays: bright, never hiding the board
  if (sel && sel.side === 'hero' && b.phase === 'player' && state.screen === 'battle') {
    if (!sel.moved && b.mode === 'move') {
      for (const t of moveTiles(state, sel).values()) {
        const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
        ctx.fillStyle = 'rgba(79,195,255,.5)'; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
        ctx.strokeStyle = '#bffcff'; ctx.lineWidth = 2; ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        const [cx, cy] = tileCenter(t.x, t.y);
        ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
      }
    }
    if (!sel.acted && (b.mode === 'move' || b.mode === 'shove')) {
      ctx.strokeStyle = '#ff3b6b'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
      for (const t of rangeTiles(sel, effectiveRange(state, sel) - sel.rng[1])) {
        const foe = unitAt(b, t.x, t.y);
        if (foe && foe.side === 'foe') ctx.strokeRect(BOARD_X + t.x * TILE + 4, BOARD_Y + t.y * TILE + 4, TILE - 8, TILE - 8);
      }
      ctx.setLineDash([]);
    }
    if (b.mode === 'ability' && b.hover) {
      const ab = sel.abilities[b.abilityIdx];
      const r = ab.kind === 'blast' ? (ab.radius || 1) : 0;
      for (let x = b.hover.x - r; x <= b.hover.x + r; x++)
        for (let y = b.hover.y - r; y <= b.hover.y + r; y++) {
          if (x < 0 || y < 0 || x >= BOARD_W || y >= BOARD_H) continue;
          ctx.fillStyle = 'rgba(255,92,168,.45)';
          ctx.fillRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
          ctx.strokeStyle = '#ff7ad9'; ctx.lineWidth = 2;
          ctx.strokeRect(BOARD_X + x * TILE + 3, BOARD_Y + y * TILE + 3, TILE - 6, TILE - 6);
        }
    }
  }
  if (b.hover) {
    ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
    ctx.strokeRect(BOARD_X + b.hover.x * TILE + 2, BOARD_Y + b.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  // threat lines from foes to their telegraphed targets
  ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
  for (const foe of foesOf(b)) {
    if (!foe.intent || !foe.intent.target || foe.intent.advance) continue;
    const [x1, y1] = tileCenter(foe.x, foe.y), [x2, y2] = tileCenter(foe.intent.target.x, foe.intent.target.y);
    ctx.strokeStyle = 'rgba(255,59,107,.55)';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  ctx.setLineDash([]);
  // units sorted by row
  for (const u of [...b.units].filter((v) => v.hp > 0).sort((a, c) => a.y - c.y)) {
    const [cx, cy] = tileCenter(u.x, u.y);
    if (sel && u.id === sel.id) {
      ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 4;
      ctx.strokeRect(BOARD_X + u.x * TILE + 2, BOARD_Y + u.y * TILE + 2, TILE - 4, TILE - 4);
    }
    const done = u.side === 'hero' && u.acted;
    ctx.globalAlpha = done ? 0.55 : 1;
    drawUnit(ctx, u, cx, cy + 2, TILE * 0.96, state.t);
    ctx.globalAlpha = 1;
    // HP bar + number
    const bw = 46, bx = cx - bw / 2, by = cy - TILE / 2 + 3;
    rr(ctx, bx - 1, by - 1, bw + 2, 9, 4, 'rgba(4,20,40,.85)');
    ctx.fillStyle = u.hp / u.maxHp > 0.45 ? '#3fe07a' : u.hp / u.maxHp > 0.22 ? '#ffd166' : '#ff3b6b';
    ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), 7);
    text(ctx, String(u.hp), cx, by + 3.5, F(900, 9), '#ffffff', 'center');
    // letter badge
    ctx.beginPath(); ctx.arc(cx - TILE / 2 + 11, cy + TILE / 2 - 11, 10, 0, Math.PI * 2);
    ctx.fillStyle = u.side === 'hero' ? u.cloak : '#7a1030'; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, u.letter, cx - TILE / 2 + 11, cy + TILE / 2 - 10, F(900, 12), '#ffffff', 'center');
    if (u.shield > 0) {
      rr(ctx, cx + TILE / 2 - 34, cy + TILE / 2 - 20, 32, 17, 8, '#1450b4', '#bfe9ff');
      text(ctx, `🛡${u.shield}`, cx + TILE / 2 - 18, cy + TILE / 2 - 11, F(800, 11), '#ffffff', 'center');
    }
    if (u.side === 'foe' && u.intent && u.intent.target && !u.intent.advance) {
      const label = u.intent.heal ? '✚ heal' : `×${u.intent.dmg}`;
      rr(ctx, cx + 0, cy + TILE / 2 - 20, 36, 18, 9, '#c21847', '#ffffff');
      text(ctx, label, cx + 18, cy + TILE / 2 - 10.5, F(900, 12), '#ffffff', 'center');
    }
    if (u.overwatch) text(ctx, '◎', cx + TILE / 2 - 12, cy - TILE / 2 + 21, F(900, 16), '#ffe066', 'center');
  }
  for (const beam of b.beams) {
    const [x1, y1] = tileCenter(beam.x1, beam.y1), [x2, y2] = tileCenter(beam.x2, beam.y2);
    ctx.strokeStyle = beam.color; ctx.lineWidth = 5; ctx.globalAlpha = Math.max(0, 1 - beam.t * 2);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.globalAlpha = 1;
  }
  for (const f of b.floaters) {
    const [cx, cy] = tileCenter(f.x, f.y);
    ctx.globalAlpha = Math.max(0, 1 - f.t * 0.8);
    text(ctx, f.text, cx, cy - 34 - f.t * 26, F(900, f.text.length > 8 ? 15 : 19), f.color, 'center');
    ctx.globalAlpha = 1;
  }
}
function drawBottomBar(ctx, state) {
  const b = state.battle, sel = selected(b);
  const y = 648;
  rr(ctx, 14, y, 744, 138, 14, 'rgba(7,26,56,.92)', '#3fe0c5');
  const foe = b.forecastFor ? b.units.find((u) => u.id === b.forecastFor && u.hp > 0)
    : b.hover ? unitAt(b, b.hover.x, b.hover.y) : null;
  if (sel && foe && foe.side === 'foe' && sel.side === 'hero') {
    const f = forecast(state, sel, foe);
    rr(ctx, 28, y + 14, 400, 110, 12, '#fff7e6', f.lethal ? '#ff3b6b' : '#ffd166');
    text(ctx, `${sel.name} ⚔ ${foe.name} (${foe.hp} HP)`, 44, y + 36, F(900, 19), '#14213d');
    if (f.lethal) { rr(ctx, 316, y + 24, 96, 26, 13, '#ff3b6b');
      text(ctx, 'LETHAL!', 364, y + 37.5, F(900, 15), '#ffffff', 'center'); }
    text(ctx, `HIT ${f.hit}%`, 44, y + 70, F(900, 26), f.hit >= 85 ? '#0e7c4f' : '#c21847');
    text(ctx, `DMG ${f.dmg}`, 168, y + 70, F(900, 26), '#14213d');
    text(ctx, `CRIT ${f.critDmg} (${f.crit}%)`, 276, y + 70, F(800, 16), '#7a1f3d');
    text(ctx, clip(ctx, f.mods.length ? f.mods.join(' · ') : 'clean shot, no modifiers', 372, F(700, 14)), 44, y + 98, F(700, 14), '#43506b');
    text(ctx, f.counter ? `Counter: ${f.counter.dmg} dmg at ${f.counter.hit}% — click foe to strike · Esc cancel`
      : '✓ No counter — click foe to strike · Esc cancel', 44, y + 118, F(700, 13), '#43506b');
  } else {
    text(ctx, clip(ctx, sel ? `${sel.name} the ${sel.cls} — ${sel.weapon}` : 'Select a warden', 410, F(900, 20)), 30, y + 30, F(900, 20), '#ffffff');
    text(ctx, 'Blue tiles = move range · red dashes = weapon range · ×N badge = exact enemy intent', 30, y + 56, F(700, 15), '#aee9ff');
    text(ctx, 'Hover a foe for the forecast. Shove foes onto cracked ice. Crystals supercharge abilities.', 30, y + 78, F(700, 15), '#aee9ff');
    const acts = [['move', '➤ MOVE'], ['shove', '⇥ SHOVE [E]'], ['overwatch', '◎ WATCH [R]']];
    acts.forEach(([id, label], i) => {
      const bx = 30 + i * 168;
      const active = b.mode === id;
      rr(ctx, bx, y + 94, 156, 34, 10, active ? '#ffe066' : '#123a5e', '#3fe0c5');
      text(ctx, label, bx + 78, y + 111.5, F(900, 15), active ? '#14213d' : '#ffffff', 'center');
      state._buttons.push({ id, x: bx, y: y + 94, w: 156, h: 34 });
    });
  }
  // log, right side of bottom bar
  text(ctx, 'BATTLE LOG', 452, y + 24, F(900, 13), '#3fe0c5');
  state.log.slice(0, 5).forEach((line, i) =>
    text(ctx, clip(ctx, '· ' + line, 292, F(700, 13)), 452, y + 46 + i * 19, F(700, 13), '#d9f4ff'));
}
function drawPanel(ctx, state) {
  const b = state.battle, sel = selected(b);
  let y = 76;
  rr(ctx, PANEL_X, y, PANEL_W, 710, 16, 'rgba(7,26,56,.92)', '#3fe0c5');
  const x = PANEL_X + 16, w = PANEL_W - 32;
  // objective
  rr(ctx, x, y + 12, w, 52, 12, '#0e5a6b', '#3fe0c5');
  text(ctx, `⚑ ${b.mission.objective}`, x + 14, y + 30, F(900, 17), '#ffffff');
  const foesLeft = foesOf(b).length;
  const sub = b.mission.kind === 'survive' ? `Turn ${b.turn} of ${b.mission.turns} · ${foesLeft} foes on the ice`
    : b.mission.kind === 'boss' ? `The Queen must fall · ${foesLeft} foes remain`
    : `${foesLeft} foes left · relics: ${state.relics.length ? state.relics.map((r) => r.name).join(', ') : 'none yet'}`;
  text(ctx, clip(ctx, sub, w - 28, F(700, 13)), x + 14, y + 50, F(700, 13), '#bffcff');
  y += 70;
  // turn order by speed
  text(ctx, 'TURN ORDER — fastest first', x, y + 8, F(900, 12), '#3fe0c5');
  const order = [...b.units].filter((u) => u.hp > 0 && u.side !== 'sled')
    .sort((a, c) => c.speed - a.speed).slice(0, 14);
  order.forEach((u, i) => {
    const cx = x + 15 + i * 33;
    ctx.beginPath(); ctx.arc(cx, y + 32, 14, 0, Math.PI * 2);
    ctx.fillStyle = u.side === 'hero' ? u.cloak : '#7a1030'; ctx.fill();
    ctx.strokeStyle = sel && u.id === sel.id ? '#ffe066' : '#ffffff'; ctx.lineWidth = sel && u.id === sel.id ? 3 : 1.5; ctx.stroke();
    text(ctx, u.letter, cx, y + 32.5, F(900, 13), '#ffffff', 'center');
  });
  y += 50;
  // roster
  text(ctx, 'AURORA WARDENS — click to select', x, y + 8, F(900, 12), '#3fe0c5');
  y += 18;
  heroesOf(b).concat(b.units.filter((u) => u.side === 'hero' && u.hp <= 0)).forEach((u) => {
    const active = sel && u.id === sel.id;
    rr(ctx, x, y, w, 28, 9, active ? '#ffe9a8' : 'rgba(18,58,94,.9)', active ? '#ffd166' : 'rgba(63,224,197,.4)');
    ctx.beginPath(); ctx.arc(x + 17, y + 15.5, 12, 0, Math.PI * 2);
    ctx.fillStyle = u.cloak; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, u.letter, x + 17, y + 16, F(900, 12), '#ffffff', 'center');
    const ink = active ? '#14213d' : '#ffffff';
    text(ctx, `${u.name} · ${u.cls}`, x + 36, y + 11, F(800, 14), ink);
    text(ctx, `MOV ${u.mov}  RNG ${u.rng[0]}-${u.rng[1]}  DMG ${u.dmg}`, x + w - 8, y + 11, F(800, 13), ink, 'right');
    rr(ctx, x + 36, y + 20, 190, 7, 3, 'rgba(4,20,40,.7)');
    ctx.fillStyle = u.hp / u.maxHp > 0.45 ? '#3fe07a' : '#ff3b6b';
    ctx.fillRect(x + 37, y + 21, 188 * Math.max(0, u.hp / u.maxHp), 5);
    text(ctx, `${u.hp}/${u.maxHp}`, x + 232, y + 24, F(700, 11), ink);
    text(ctx, u.hp <= 0 ? 'fallen' : u.acted ? '✓ done' : '✦ ready', x + w - 8, y + 24, F(800, 12),
      u.acted || u.hp <= 0 ? '#8aa4c4' : '#3fe0c5', 'right');
    state._buttons.push({ id: 'select', unitId: u.id, x, y, w, h: 28 });
    y += 31;
  });
  // selected abilities
  if (sel && sel.side === 'hero') {
    y += 4;
    rr(ctx, x, y, w, 88, 12, 'rgba(255,247,230,.97)', '#ffd166');
    text(ctx, `${sel.name} — ${sel.cls}`, x + 14, y + 17, F(900, 16), '#14213d');
    text(ctx, `HP ${sel.hp}/${sel.maxHp} · MOV ${sel.mov} · RNG ${sel.rng[0]}-${sel.rng[1]} · DMG ${sel.dmg} · HIT ${Math.min(100, sel.hit)} · CRIT ${sel.crit}`,
      x + 14, y + 36, F(700, 13), '#43506b');
    sel.abilities.forEach((ab, i) => {
      const bx = x + 12 + i * ((w - 24) / 2), bw = (w - 32) / 2;
      const ready = sel.cds[i] === 0 && !sel.acted;
      const active = b.mode === 'ability' && b.abilityIdx === i;
      rr(ctx, bx, y + 48, bw, 40, 10, active ? '#ff5ca8' : ready ? '#0e7c86' : '#8aa4c4', '#ffffff');
      text(ctx, clip(ctx, `✦ ${ab.name}${sel.cds[i] ? ` (${sel.cds[i]})` : ''}`, bw - 12, F(900, 13)),
        bx + bw / 2, y + 61, F(900, 13), '#ffffff', 'center');
      text(ctx, clip(ctx, ab.text, bw - 10, F(700, 11)), bx + bw / 2, y + 78, F(700, 11), '#eaffff', 'center');
      state._buttons.push({ id: 'ability', idx: i, x: bx, y: y + 48, w: bw, h: 40 });
    });
    y += 94;
  }
  // intents
  text(ctx, 'ENEMY INTENTS — exact, live-updating', x, y + 8, F(900, 12), '#ff8ab0');
  y += 18;
  const intents = foesOf(b).filter((f) => f.intent && f.intent.target);
  intents.slice(0, 4).forEach((f) => {
    ctx.beginPath(); ctx.arc(x + 11, y + 10, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#7a1030'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, f.letter, x + 11, y + 10.5, F(900, 11), '#ffffff', 'center');
    const label = f.intent.heal ? `${f.name} ✚ mends ${f.intent.heal.name}`
      : f.intent.advance ? `${f.name} ➤ advances on ${f.intent.target.name}`
      : `${f.name} ⚔ ${f.intent.target.name} ${f.intent.dmg} dmg ${f.intent.hit}%${f.intent.lethal ? ' LETHAL' : ''}`;
    text(ctx, clip(ctx, label, w - 120, F(700, 13.5)), x + 28, y + 10, F(700, 13.5),
      f.intent.lethal ? '#ff8a7a' : '#ffffff');
    text(ctx, `${f.hp} HP`, x + w - 4, y + 10, F(700, 12), '#aee9ff', 'right');
    y += 22;
  });
  if (intents.length > 4) { text(ctx, `+ ${intents.length - 4} more foes (badges show damage)`, x + 28, y + 8, F(700, 12), '#aee9ff'); y += 18; }
  // terrain key
  y += 6;
  text(ctx, 'GLACIER TERRAIN', x, y + 8, F(900, 12), '#3fe0c5');
  y += 18;
  const keys = ['pine', 'ridge', 'crack', 'vent', 'crystal', 'deep', 'sled', 'gate'];
  keys.forEach((k, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const kx = x + col * (w / 2), ky = y + row * 19;
    drawTerrainGlyph(ctx, k, kx + 12, ky + 9, 24);
    text(ctx, clip(ctx, `${{pine:'Pine',ridge:'Ridge',crack:'Cracked ice',vent:'Vent',crystal:'Crystal',deep:'Deep snow',sled:'Sled',gate:'Gate'}[k]}: ${TERRAIN[k].note}`, w / 2 - 34, F(700, 11.5)),
      kx + 28, ky + 10, F(700, 11.5), '#d9f4ff');
  });
  y += 4 * 19 + 8;
  rr(ctx, x, y, w, 46, 12, '#e8442e', '#ffd166');
  text(ctx, `END TURN ${b.turn}  [Space]`, x + w / 2, y + 23.5, F(900, 20), '#ffffff', 'center');
  state._buttons.push({ id: 'end', x, y, w, h: 46 });
}
function drawDraft(ctx, state) {
  ctx.fillStyle = 'rgba(4,16,36,.78)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, '✦ VICTORY — CHOOSE A RELIC ✦', VIEW_W / 2, 150, F(900, 42), '#ffe066', 'center');
  text(ctx, `Mission ${state.missionIdx + 1} cleared · wounds carry on, 25% healed · next: ${MISSIONS[state.missionIdx + 1].name}`,
    VIEW_W / 2, 196, F(700, 18), '#ffffff', 'center');
  state.draftChoices.forEach((relic, i) => {
    const x = 190 + i * 310, y = 250;
    rr(ctx, x, y, 280, 300, 20, '#fff7e6', '#ffd166');
    text(ctx, '✦', x + 140, y + 62, F(900, 54), '#ff5ca8', 'center');
    text(ctx, relic.name, x + 140, y + 128, F(900, 25), '#14213d', 'center');
    text(ctx, clip(ctx, relic.text, 248, F(700, 17)), x + 140, y + 168, F(700, 17), '#43506b', 'center');
    rr(ctx, x + 40, y + 216, 200, 46, 12, '#0e7c86');
    text(ctx, `TAKE  [${i + 1}]`, x + 140, y + 239.5, F(900, 18), '#ffffff', 'center');
    state._buttons.push({ id: 'relic', idx: i, x, y, w: 280, h: 300 });
  });
}
function drawEnd(ctx, state, won) {
  ctx.fillStyle = 'rgba(4,16,36,.8)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, won ? '👑 THE AURORA QUEEN FALLS' : '❄ THE FROSTLINE BREAKS', VIEW_W / 2, 240, F(900, 48),
    won ? '#ffe066' : '#aee9ff', 'center');
  text(ctx, won ? 'Dawn returns to the glacier road. The wardens hold the line.'
    : 'The ice takes another patrol. Regroup and try again.', VIEW_W / 2, 300, F(700, 20), '#ffffff', 'center');
  const s = state.stats;
  const acc = s.shots ? Math.round(100 * s.hits / s.shots) : 0;
  text(ctx, `Missions cleared ${won ? 10 : state.missionIdx} · foes felled ${s.kills} · turns ${s.turns} · accuracy ${acc}% · relics ${state.relics.length}`,
    VIEW_W / 2, 356, F(800, 19), '#bffcff', 'center');
  rr(ctx, VIEW_W / 2 - 150, 420, 300, 56, 14, '#e8442e', '#ffd166');
  text(ctx, 'PLAY AGAIN  [Enter]', VIEW_W / 2, 448.5, F(900, 20), '#ffffff', 'center');
  state._buttons.push({ id: 'restart', x: VIEW_W / 2 - 150, y: 420, w: 300, h: 56 });
}
function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(4,16,36,.88)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  rr(ctx, 290, 110, 700, 580, 20, '#fff7e6', '#ffd166');
  text(ctx, 'HOW TO PLAY FROSTLINE COMMAND', 640, 152, F(900, 28), '#14213d', 'center');
  const lines = [
    'Click a warden (or the roster), click blue tiles to move,',
    'hover a foe to read the exact forecast, click to strike.',
    'Every foe telegraphs its intent: ×N badge, dashed line, panel list.',
    'Intents recompute after every action — the badge never lies.',
    '',
    '8 classes × 2 abilities + Shove + Overwatch = 18 tactics.',
    'Shove foes onto cracked ice (8 dmg). Stand on aurora crystals',
    'to supercharge abilities. Pines and steam hide you; ridges',
    'extend range; deep snow slows; vents heal; gates armor you.',
    '',
    '10 missions: rout, survive, escort the sled, seize the gate,',
    'and bring down the Aurora Queen. Draft a relic after each win.',
    'Wounds carry between missions (25% healed).',
    '',
    'Keys: Tab next · Q/W abilities · E shove · R overwatch ·',
    'Space end turn · arrows + Enter cursor · 1-3 relic · M mute · H help',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 200 + i * 27, F(700, 17), '#2a3852', 'center'));
  text(ctx, 'Click anywhere or press H to return', 640, 656, F(800, 15), '#7a1f3d', 'center');
}

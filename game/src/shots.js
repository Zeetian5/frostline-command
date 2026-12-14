// shots.js — deterministic screenshot staging through the real rules:
// missions start normally, then units walk into the exact mid-fight moment
// each shot must show (forecast up, intents telegraphed, draft open).
import { startMission, refreshIntents } from './world.js';
import { RELICS } from './data.js';

function place(state, key, x, y, hp, nth = 0) {
  const u = state.battle.units.filter((v) => v.key === key)[nth];
  if (!u) return null;
  u.x = x; u.y = y; u.dx = x; u.dy = y;
  if (hp != null) u.hp = hp;
  return u;
}
function cover(state) {
  state.relics = [RELICS[0]];
  const b = startMission(state, 0);
  b.turn = 3;
  state.stats = { kills: 2, turns: 2, shots: 9, hits: 8 };
  const captain = place(state, 'captain', 5, 4, 28);
  place(state, 'ranger', 3, 3, 21);
  place(state, 'shaman', 4, 6, 18);
  place(state, 'mender', 2, 5, 24);
  const skater = place(state, 'skater', 7, 6, 16);
  const warden = place(state, 'warden', 4, 4, 36);
  warden.shield = 6;
  skater.moved = true; skater.acted = true;
  const brute = place(state, 'wolf', 6, 4, 9);
  place(state, 'husk', 7, 3, 11, 0);
  place(state, 'husk', 8, 6, 14, 1);
  place(state, 'slinger', 9, 2, 12, 0);
  place(state, 'slinger', 10, 7, 8, 1);
  place(state, 'husk', 9, 5, 13, 2);
  b.selectedId = captain.id; b.mode = 'move';
  b.forecastFor = brute.id; b.hover = { x: 6, y: 4 };
  b.beams.push({ x1: 3, y1: 3, x2: 7, y2: 3, color: '#ffe066', t: 0.1 });
  b.floaters.push({ x: 7, y: 3, text: '-8', color: '#ffffff', t: 0.25 });
  b.floaters.push({ x: 10, y: 7, text: 'MISS — pine cover', color: '#cfe8ff', t: 0.4 });
  state.log = ['Yrsa pins Snow Husk for 8', 'Ice Slinger misses Finn (pine cover)', 'Mission 1: Dawn on the Frozen Lake'];
  refreshIntents(state);
}
function ability(state) {
  state.relics = [RELICS[0], RELICS[10]];
  const b = startMission(state, 7);
  b.turn = 2;
  state.stats = { kills: 21, turns: 17, shots: 44, hits: 38 };
  place(state, 'captain', 4, 4, 26);
  place(state, 'ranger', 3, 2, 20);
  const shaman = place(state, 'shaman', 4, 3, 18);
  place(state, 'mender', 3, 6, 22);
  place(state, 'skater', 6, 6, 17);
  place(state, 'warden', 5, 5, 34);
  place(state, 'witch', 6, 3, 13, 0);
  place(state, 'witch', 8, 5, 15, 1);
  place(state, 'lancer', 7, 4, 16);
  place(state, 'golem', 8, 2, 22);
  place(state, 'slinger', 9, 6, 11);
  place(state, 'raven', 7, 1, 11);
  place(state, 'mender', 10, 4, 14, 1);
  b.selectedId = shaman.id; b.mode = 'ability'; b.abilityIdx = 0;
  b.hover = { x: 6, y: 3 };
  b.beams.push({ x1: 4, y1: 3, x2: 6, y2: 3, color: '#b78bff', t: 0.05 });
  b.floaters.push({ x: 6, y: 3, text: 'CHAIN ⚡', color: '#e6ccff', t: 0.2 });
  state.log = ['Bram shoves Frost Lancer back', 'Rime Witch splashes Sigrun for 8', 'Mission 8: Crystal Choir'];
  refreshIntents(state);
}
function boss(state) {
  state.relics = [RELICS[0], RELICS[1], RELICS[4]];
  const b = startMission(state, 9);
  b.turn = 4;
  state.stats = { kills: 52, turns: 41, shots: 120, hits: 102 };
  const captain = place(state, 'captain', 7, 4, 24);
  place(state, 'ranger', 4, 3, 17);
  place(state, 'shaman', 4, 6, 14);
  place(state, 'mender', 3, 5, 20);
  place(state, 'skater', 7, 6, 15);
  const warden = place(state, 'warden', 6, 5, 31);
  warden.shield = 10;
  const queen = place(state, 'queen', 8, 4, 41);
  place(state, 'witch', 9, 2, 12);
  place(state, 'lancer', 9, 6, 15);
  place(state, 'raven', 8, 1, 9);
  place(state, 'golem', 10, 5, 20);
  place(state, 'mender', 10, 3, 13, 1);
  b.selectedId = captain.id; b.mode = 'move';
  b.forecastFor = queen.id; b.hover = { x: 8, y: 4 };
  b.beams.push({ x1: 4, y1: 3, x2: 8, y2: 4, color: '#ffe066', t: 0.1 });
  b.floaters.push({ x: 8, y: 4, text: 'CRIT -17', color: '#ffe066', t: 0.25 });
  state.log = ['Yrsa crits the Aurora Queen for 17', 'Elin mends Bram for 13', 'Mission 10: The Aurora Queen'];
  refreshIntents(state);
}
function draft(state) {
  state.relics = [RELICS[0], RELICS[2]];
  startMission(state, 2);
  state.stats = { kills: 14, turns: 11, shots: 30, hits: 26 };
  state.draftChoices = [RELICS[1], RELICS[10], RELICS[4]];
  state.screen = 'draft';
}
export function stageShot(state, name) {
  ({ cover, ability, boss, draft }[name] || cover)(state);
  state.t = 3.7;
  return state;
}

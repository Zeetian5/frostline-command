// world.js — Frostline Command rules: grid movement, forecasts, telegraphed
// enemy intents, abilities, terrain that fights back, campaign + relic draft.
import { BOARD_W, BOARD_H, HEROES, FOES, MISSIONS, RELICS } from './data.js';
import { createRandom } from './random.js';
import { beep } from './audio.js';

let nextId = 1;
export const key = (x, y) => `${x},${y}`;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < BOARD_W && y < BOARD_H;
export const hasRelic = (state, name) => state.relics.some((r) => r.name === name);
export const heroesOf = (b) => b.units.filter((u) => u.side === 'hero' && u.hp > 0);
export const foesOf = (b) => b.units.filter((u) => u.side === 'foe' && u.hp > 0);
export const unitAt = (b, x, y) => b.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
export const terrainAt = (b, x, y) => b.terrain.get(key(x, y)) || 'ice';
export const selected = (b) => b.units.find((u) => u.id === b.selectedId) || null;

export function newCampaign(seed = 'frostline') {
  const state = { seed, rng: createRandom(seed), screen: 'battle', missionIdx: 0,
    relics: [], log: [], stats: { kills: 0, turns: 0, shots: 0, hits: 0 },
    t: 0, draftChoices: [], heroHp: {}, secondWindUsed: false, battle: null };
  startMission(state, 0);
  return state;
}

function makeHero(state, def, x, y) {
  const maxHp = def.hp + (hasRelic(state, 'Heart of Ice') ? 6 : 0);
  const carried = state.heroHp[def.key];
  return { id: nextId++, key: def.key, side: 'hero', name: def.name, cls: def.cls,
    letter: def.letter, color: def.color, cloak: def.cloak, weapon: def.weapon,
    abilities: def.abilities, x, y, dx: x, dy: y, maxHp,
    hp: carried == null ? maxHp : Math.max(1, Math.min(maxHp, carried)),
    mov: def.mov + (hasRelic(state, 'Snowshoes') ? 1 : 0),
    rng: [def.rng[0], def.rng[1] + (def.rng[1] > 1 && hasRelic(state, 'Dawn Banner') ? 1 : 0)],
    dmg: def.dmg + (hasRelic(state, 'Rime Edge') ? 2 : 0),
    hit: def.hit + (hasRelic(state, 'Aurora Lens') ? 10 : 0),
    crit: def.crit + (hasRelic(state, 'Crit Crystal') ? 10 : 0),
    speed: def.speed, moved: false, acted: false, shield: 0, cds: [0, 0],
    frozen: false, slow: 0, hitMod: 0, taunt: false, overwatch: false, dmgBuff: 0 };
}
function makeFoe(foeKey, x, y, scale) {
  const def = FOES[foeKey];
  return { id: nextId++, key: foeKey, side: 'foe', name: def.name, cls: def.name,
    letter: def.letter, color: def.color, cloak: '#2a1a4a', x, y, dx: x, dy: y,
    maxHp: def.hp + scale, hp: def.hp + scale, mov: def.mov, rng: def.rng,
    dmg: def.dmg, hit: def.hit, crit: 8, speed: def.speed, splash: def.splash || 0,
    heals: !!def.heals, explodes: def.explodes || 0, armor: def.armor || 0,
    boss: !!def.boss, moved: false, acted: false, shield: 0, cds: [9, 9],
    frozen: false, slow: 0, hitMod: 0, taunt: false, overwatch: false, dmgBuff: 0, intent: null };
}

export function startMission(state, idx) {
  state.missionIdx = idx; state.screen = 'battle';
  const mission = MISSIONS[idx];
  const rng = createRandom(`${state.seed}-m${idx}`);
  const terrain = new Map();
  const spots = rng.shuffle([...Array(BOARD_W * BOARD_H).keys()]
    .map((i) => [i % BOARD_W, Math.floor(i / BOARD_W)])
    .filter(([x]) => x >= 2 && x <= 9));
  mission.terrain.forEach((t, i) => { const [x, y] = spots[i]; terrain.set(key(x, y), t); });
  if (mission.kind === 'seize') { terrain.set(key(10, 4), 'gate'); terrain.set(key(11, 4), 'gate'); }
  if (mission.kind === 'boss') terrain.set(key(10, 4), 'gate');
  const units = [];
  const heroSpots = [[1,1],[1,3],[1,5],[1,7],[2,2],[2,6]];
  HEROES.slice(0, 6).forEach((def, i) => units.push(makeHero(state, def, ...heroSpots[i])));
  const foeSpots = [[10,1],[10,3],[10,5],[10,7],[9,2],[9,6],[11,2],[11,6],[8,4]];
  mission.foes.forEach((fk, i) => units.push(makeFoe(fk, ...foeSpots[i], Math.floor(idx / 3))));
  if (mission.kind === 'escort') units.push({ id: nextId++, key: 'sled', side: 'sled',
    name: 'Supply Sled', cls: 'Supply Sled', letter: '▣', color: '#ffd166', cloak: '#8a4b12',
    x: 2, y: 4, dx: 2, dy: 4, hp: 30, maxHp: 30, mov: 0, rng: [0, 0], dmg: 0, hit: 0,
    crit: 0, speed: 0, moved: true, acted: true, shield: 0, cds: [9, 9], frozen: false,
    slow: 0, hitMod: 0, taunt: false, overwatch: false, dmgBuff: 0 });
  state.battle = { mission, turn: 1, phase: 'player', units, terrain,
    selectedId: units[0].id, mode: 'move', abilityIdx: 0, hover: null,
    forecastFor: null, floaters: [], beams: [], banner: null, sledMoved: 0 };
  state.log = [`Mission ${idx + 1}: ${mission.name}`, mission.objective];
  refreshIntents(state);
  return state.battle;
}

// ---------- movement ----------
export function moveTiles(state, unit) {
  const b = state.battle, budget = Math.max(0, unit.mov - (unit.slow || 0));
  const cost = new Map([[key(unit.x, unit.y), 0]]), prev = new Map(), queue = [[unit.x, unit.y]];
  while (queue.length) {
    const [x, y] = queue.shift(), c = cost.get(key(x, y));
    for (const [nx, ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
      if (!inBoard(nx, ny)) continue;
      const t = terrainAt(b, nx, ny);
      if (t === 'rock') continue;
      const occ = unitAt(b, nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const step = t === 'deep' && !(unit.side === 'hero' && hasRelic(state, 'Iron Crampons')) ? 2 : 1;
      const nc = c + step;
      if (nc > budget || (cost.has(key(nx, ny)) && cost.get(key(nx, ny)) <= nc)) continue;
      cost.set(key(nx, ny), nc); prev.set(key(nx, ny), [x, y]); queue.push([nx, ny]);
    }
  }
  const out = new Map();
  for (const [k, c] of cost) {
    const [x, y] = k.split(',').map(Number);
    if (!unitAt(b, x, y) || (x === unit.x && y === unit.y)) out.set(k, { x, y, cost: c });
  }
  return out;
}
export function rangeTiles(unit, extra = 0) {
  const out = [];
  for (let x = 0; x < BOARD_W; x++) for (let y = 0; y < BOARD_H; y++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d >= unit.rng[0] && d <= unit.rng[1] + extra) out.push({ x, y });
  }
  return out;
}
export function effectiveRange(state, unit) {
  return unit.rng[1] + (terrainAt(state.battle, unit.x, unit.y) === 'ridge' ? 1 : 0);
}

// ---------- forecast: the exact card the player plans around ----------
export function forecast(state, atk, def, power = null) {
  const b = state.battle, mods = [];
  let hit = atk.hit + (atk.hitMod || 0), dmg = (power ?? atk.dmg) + (atk.dmgBuff || 0);
  const dt = terrainAt(b, def.x, def.y), at = terrainAt(b, atk.x, atk.y);
  if (at === 'ridge') { hit += 15; mods.push('ridge +15 hit'); }
  if (dt === 'pine') { hit -= 25; mods.push('pine cover −25'); }
  if (dt === 'deep') { hit -= 10; mods.push('deep snow −10'); }
  if (dt === 'vent') { hit -= 15; mods.push('steam −15'); }
  const sledNear = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => terrainAt(b, def.x + dx, def.y + dy) === 'sled');
  if (sledNear) { hit -= 15; mods.push('sled cover −15'); }
  const flank = b.units.some((u) => u.side === atk.side && u.id !== atk.id && u.hp > 0 && dist(u, def) === 1);
  if (flank) { const f = atk.side === 'hero' && hasRelic(state, 'Wolf Fang') ? 2 : 1;
    hit += 10 * f; dmg += 2 * f; mods.push(`flank +${10 * f} hit +${2 * f} dmg`); }
  if (dt === 'gate') { dmg -= 2; mods.push('frost gate −2 dmg'); }
  if (def.armor) { dmg -= def.armor; mods.push(`armor −${def.armor}`); }
  if (def.side === 'hero' && hasRelic(state, 'Gate Sigil')) dmg -= 1;
  dmg = Math.max(1, dmg);
  hit = Math.max(5, Math.min(100, hit));
  const crit = atk.crit + (at === 'crystal' ? 10 : 0);
  const critDmg = Math.round(dmg * 1.6);
  let counter = null;
  const d = dist(atk, def);
  if (def.hp > dmg && d >= def.rng[0] && d <= def.rng[1] && def.dmg > 0)
    counter = { dmg: Math.max(1, def.dmg - (atk.armor || 0)), hit: Math.max(5, Math.min(100, def.hit)) };
  return { hit, dmg, crit, critDmg, mods, lethal: dmg >= def.hp + (def.shield || 0), counter, flank };
}

function floater(b, x, y, text, color) { b.floaters.push({ x, y, text, color, t: 0 }); }
function log(state, text) { state.log.unshift(text); state.log = state.log.slice(0, 6); }

export function damageUnit(state, unit, amount, source) {
  const b = state.battle;
  let left = amount;
  if (unit.shield > 0) { const used = Math.min(unit.shield, left); unit.shield -= used; left -= used; }
  unit.hp -= left;
  floater(b, unit.x, unit.y, `-${amount}`, unit.side === 'hero' ? '#ff8a7a' : '#ffffff');
  if (unit.side === 'hero' && hasRelic(state, 'Queen’s Mirror') && source && source.side === 'foe' && source.hp > 0)
    source.hp -= 2;
  if (unit.hp <= 0) {
    unit.hp = 0;
    log(state, `${unit.name} falls!`);
    if (unit.side === 'foe') { state.stats.kills++; if (unit.explodes) {
      for (const u of b.units) if (u.hp > 0 && u.id !== unit.id && dist(u, unit) <= 1) {
        u.hp -= unit.explodes; floater(b, u.x, u.y, `💥-${unit.explodes}`, '#ffd166'); }
      log(state, `${unit.name} explodes for ${unit.explodes}!`); } }
    if (unit.side === 'hero' && hasRelic(state, 'Second Wind') && !state.secondWindUsed) {
      state.secondWindUsed = true; unit.hp = Math.ceil(unit.maxHp / 2);
      floater(b, unit.x, unit.y, 'SECOND WIND!', '#7be495'); log(state, `${unit.name} rises again!`); }
  }
}

export function attack(state, atk, def, power = null) {
  const b = state.battle, f = forecast(state, atk, def, power);
  state.stats.shots++;
  b.beams.push({ x1: atk.x, y1: atk.y, x2: def.x, y2: def.y,
    color: atk.side === 'hero' ? '#ffe066' : '#ff5ca8', t: 0 });
  if (!state.rng.chance(f.hit)) {
    const why = f.mods.find((m) => m.includes('−')) || 'the wind takes it';
    floater(b, def.x, def.y, `MISS — ${why}`, '#cfe8ff');
    log(state, `${atk.name} misses ${def.name} (${why})`); beep('miss');
    return { hit: false, ...f };
  }
  state.stats.hits++;
  const crit = state.rng.chance(f.crit);
  const dmg = crit ? f.critDmg : f.dmg;
  damageUnit(state, def, dmg, atk);
  if (crit) { floater(b, def.x, def.y, 'CRIT!', '#ffe066'); beep('crit'); } else beep('hit');
  log(state, `${atk.name} hits ${def.name} for ${dmg}${crit ? ' CRIT' : ''}`);
  if (atk.splash) for (const u of b.units)
    if (u.side === def.side && u.id !== def.id && u.hp > 0 && dist(u, def) <= 1)
      damageUnit(state, u, atk.splash, atk);
  if (def.hp > 0 && f.counter && power == null) {
    if (state.rng.chance(f.counter.hit)) {
      damageUnit(state, atk, f.counter.dmg, def);
      log(state, `${def.name} counters for ${f.counter.dmg}`);
    } else floater(b, atk.x, atk.y, 'counter misses', '#cfe8ff');
  }
  return { hit: true, dmg, crit, ...f };
}

// ---------- hero actions ----------
export function moveUnit(state, unit, x, y) {
  unit.x = x; unit.y = y; unit.moved = true; beep('move');
  log(state, `${unit.name} moves to ${terrainAt(state.battle, x, y)}`);
  refreshIntents(state);
}
export function heroAttack(state, hero, foe) {
  const r = attack(state, hero, foe); hero.acted = true;
  refreshIntents(state); checkEnd(state); return r;
}
export function shove(state, hero, foe) {
  const b = state.battle;
  const dx = Math.sign(foe.x - hero.x), dy = Math.sign(foe.y - hero.y);
  const nx = foe.x + dx, ny = foe.y + dy;
  hero.acted = true;
  if (!inBoard(nx, ny) || unitAt(b, nx, ny) || terrainAt(b, nx, ny) === 'rock') {
    damageUnit(state, foe, 4, hero); log(state, `${hero.name} slams ${foe.name} into the ice for 4`);
  } else {
    foe.x = nx; foe.y = ny; foe.dx = nx; foe.dy = ny;
    if (terrainAt(b, nx, ny) === 'crack') { damageUnit(state, foe, 8, hero);
      floater(b, nx, ny, 'CRACKED ICE −8', '#7fe7ff');
      log(state, `${hero.name} shoves ${foe.name} onto cracked ice for 8!`); }
    else log(state, `${hero.name} shoves ${foe.name} back`);
  }
  beep('hit'); refreshIntents(state); checkEnd(state);
}
export function useAbility(state, hero, idx, tx, ty) {
  const b = state.battle, ab = hero.abilities[idx];
  if (!ab || hero.cds[idx] > 0 || hero.acted) return false;
  const bonus = (terrainAt(b, hero.x, hero.y) === 'crystal' ? 3 : 0)
    + (hasRelic(state, 'Storm Drum') ? 3 : 0);
  const power = ab.power + (['blast','strike','chain','freeze','pushall'].includes(ab.kind) ? bonus : 0);
  const target = unitAt(b, tx, ty);
  hero.acted = true;
  hero.cds[idx] = Math.max(1, ab.cd - (hasRelic(state, 'Swift Boots') ? 1 : 0));
  b.beams.push({ x1: hero.x, y1: hero.y, x2: tx, y2: ty, color: hero.color, t: 0 });
  if (ab.kind === 'blast') {
    for (const u of foesOf(b)) if (Math.abs(u.x - tx) <= ab.radius && Math.abs(u.y - ty) <= ab.radius)
      damageUnit(state, u, power, hero);
    floater(b, tx, ty, ab.name.toUpperCase(), hero.color);
    if (hero.key === 'skater') hero.moved = false;
  } else if (ab.kind === 'strike' && target) {
    attack(state, hero, target, power);
    if (ab.name === 'Pinning Volley') target.slow = 2;
    if (ab.name === 'Discord Note') target.hitMod = -20;
  } else if (ab.kind === 'chain' && target) {
    let cur = target; const hitSet = new Set();
    for (let i = 0; i < 3 && cur; i++) {
      damageUnit(state, cur, power - i * 2, hero); hitSet.add(cur.id);
      cur = foesOf(b).filter((u) => !hitSet.has(u.id) && dist(u, target) <= 2)
        .sort((a, c) => dist(a, target) - dist(c, target))[0];
    }
    floater(b, tx, ty, 'CHAIN ⚡', hero.color);
  } else if (ab.kind === 'freeze' && target) {
    damageUnit(state, target, power, hero); target.frozen = true;
    floater(b, tx, ty, 'FROZEN ❄', '#7fe7ff');
  } else if (ab.kind === 'heal' && target) {
    target.hp = Math.min(target.maxHp, target.hp + ab.power);
    floater(b, tx, ty, `+${ab.power} HP`, '#7be495'); beep('heal');
  } else if (ab.kind === 'mendall') {
    for (const u of heroesOf(b)) { u.hp = Math.min(u.maxHp, u.hp + ab.power);
      floater(b, u.x, u.y, `+${ab.power}`, '#7be495'); } beep('heal');
  } else if (ab.kind === 'buff') {
    if (ab.name === 'Hold the Line') for (const u of heroesOf(b)) u.shield += ab.power;
    else for (const u of heroesOf(b)) u.dmgBuff += ab.power;
    floater(b, hero.x, hero.y, ab.name.toUpperCase(), hero.color);
  } else if (ab.kind === 'shield') {
    hero.shield += ab.power; hero.taunt = true;
    floater(b, hero.x, hero.y, `🛡 +${ab.power}`, '#ffd166');
  } else if (ab.kind === 'pushall') {
    for (const u of foesOf(b).filter((f) => dist(f, hero) === 1)) {
      damageUnit(state, u, power, hero);
      const nx = u.x + Math.sign(u.x - hero.x), ny = u.y + Math.sign(u.y - hero.y);
      if (inBoard(nx, ny) && !unitAt(b, nx, ny) && terrainAt(b, nx, ny) !== 'rock') {
        u.x = nx; u.y = ny; u.dx = nx; u.dy = ny;
        if (terrainAt(b, nx, ny) === 'crack') damageUnit(state, u, 8, hero);
      }
    }
    floater(b, hero.x, hero.y, 'SHIELD SLAM', hero.color);
  }
  log(state, `${hero.name}: ${ab.name}`);
  refreshIntents(state); checkEnd(state);
  return true;
}
export function overwatch(state, hero) {
  hero.overwatch = true; hero.acted = true;
  floater(state.battle, hero.x, hero.y, 'OVERWATCH ◎', '#ffe066');
  log(state, `${hero.name} watches the ice`);
}

// ---------- telegraphed intents: exact, recomputed after every action ----------
export function bestFoePlan(state, foe) {
  const b = state.battle;
  const targets = [...heroesOf(b), ...b.units.filter((u) => u.side === 'sled' && u.hp > 0)];
  if (foe.heals) {
    const hurt = foesOf(b).filter((u) => u.id !== foe.id && u.hp < u.maxHp)
      .sort((a, c) => a.hp / a.maxHp - c.hp / c.maxHp)[0];
    if (hurt) return { heal: hurt, dmg: 0, hit: 100 };
  }
  const tiles = [...moveTiles(state, foe).values()];
  let best = null;
  for (const t of targets) {
    const taunt = heroesOf(b).find((u) => u.taunt);
    if (taunt && t.id !== taunt.id && t.side === 'hero') continue;
    for (const tile of tiles) {
      const d = Math.abs(tile.x - t.x) + Math.abs(tile.y - t.y);
      if (d < foe.rng[0] || d > foe.rng[1]) continue;
      const ghost = { ...foe, x: tile.x, y: tile.y };
      const f = forecast(state, ghost, t);
      const score = f.dmg * f.hit / 100 + (f.lethal ? 50 : 0) + (t.side === 'sled' ? 4 : 0);
      if (!best || score > best.score)
        best = { target: t, moveTo: tile, dmg: f.dmg, hit: f.hit, lethal: f.lethal, score };
    }
  }
  if (!best && targets.length) {
    const t = targets.sort((a, c) => dist(a, foe) - dist(c, foe))[0];
    best = { target: t, advance: true, dmg: 0, hit: 0, score: 0 };
  }
  return best;
}
export function refreshIntents(state) {
  for (const foe of foesOf(state.battle)) foe.intent = foe.frozen ? null : bestFoePlan(state, foe);
}

// ---------- enemy phase + turn cycle ----------
export function endTurn(state) {
  const b = state.battle;
  if (b.phase !== 'player') return;
  b.phase = 'enemy';
  for (const foe of foesOf(b)) {
    if (foe.hp <= 0) continue;
    if (foe.frozen) { foe.frozen = false; floater(b, foe.x, foe.y, 'thaws out', '#7fe7ff'); continue; }
    const plan = bestFoePlan(state, foe);
    if (!plan) continue;
    if (plan.heal) {
      plan.heal.hp = Math.min(plan.heal.maxHp, plan.heal.hp + 9);
      floater(b, plan.heal.x, plan.heal.y, '+9 HP', '#8bffb0');
      log(state, `${foe.name} mends ${plan.heal.name} for 9`); continue;
    }
    const tiles = [...moveTiles(state, foe).values()];
    let dest = plan.moveTo;
    if (!dest) dest = tiles.sort((a, c) =>
      (Math.abs(a.x - plan.target.x) + Math.abs(a.y - plan.target.y))
      - (Math.abs(c.x - plan.target.x) + Math.abs(c.y - plan.target.y)))[0];
    if (dest && (dest.x !== foe.x || dest.y !== foe.y)) {
      foe.x = dest.x; foe.y = dest.y;
      for (const h of heroesOf(b).filter((u) => u.overwatch)) {
        const d = dist(h, foe);
        if (d >= h.rng[0] && d <= effectiveRange(state, h)) {
          h.overwatch = false; log(state, `${h.name} overwatch shot!`); attack(state, h, foe);
          if (foe.hp <= 0) break;
        }
      }
      if (foe.hp <= 0) continue;
    }
    const d = dist(foe, plan.target);
    if (plan.target.hp > 0 && d >= foe.rng[0] && d <= foe.rng[1]) attack(state, foe, plan.target);
    foe.hitMod = 0; foe.slow = 0;
  }
  if (checkEnd(state)) return;
  // sled rolls east; seize / survive clocks tick
  const sled = b.units.find((u) => u.side === 'sled' && u.hp > 0);
  if (sled) for (let step = 0; step < 2 && sled.x < BOARD_W - 1; step++) {
    if (!unitAt(b, sled.x + 1, sled.y)) { sled.x++; }
    else if (sled.y > 0 && !unitAt(b, sled.x + 1, sled.y - 1)) { sled.x++; sled.y--; }
    else if (sled.y < BOARD_H - 1 && !unitAt(b, sled.x + 1, sled.y + 1)) { sled.x++; sled.y++; }
    else break;
    sled.dx = sled.x; sled.dy = sled.y;
  }
  b.turn++; state.stats.turns++;
  for (const h of heroesOf(b)) {
    h.moved = false; h.acted = false; h.taunt = false; h.overwatch = false; h.dmgBuff = 0;
    h.cds = h.cds.map((c) => Math.max(0, c - 1));
    if (terrainAt(b, h.x, h.y) === 'vent') h.hp = Math.min(h.maxHp, h.hp + 4);
    if (hasRelic(state, 'Steam Charm')) h.hp = Math.min(h.maxHp, h.hp + 3);
  }
  b.phase = 'player'; b.mode = 'move';
  const first = heroesOf(b).find((u) => !u.acted);
  if (first) b.selectedId = first.id;
  refreshIntents(state);
  checkEnd(state);
}

export function checkEnd(state) {
  const b = state.battle, m = b.mission;
  if (b.phase === 'won' || b.phase === 'lost') return true;
  const sled = b.units.find((u) => u.side === 'sled');
  let won = false, lost = false;
  if (heroesOf(b).length === 0) lost = true;
  if (sled && sled.hp <= 0) lost = true;
  if (m.kind === 'rout' && foesOf(b).length === 0) won = true;
  if (m.kind === 'boss' && !foesOf(b).some((u) => u.boss)) won = true;
  if (m.kind === 'survive' && (b.turn > m.turns || foesOf(b).length === 0)) won = true;
  if (m.kind === 'escort' && sled && sled.x >= BOARD_W - 1) won = true;
  if (m.kind === 'seize' && heroesOf(b).some((u) => terrainAt(b, u.x, u.y) === 'gate')
      && b.phase === 'enemy') won = true;
  if (!won && !lost) return false;
  b.phase = won ? 'won' : 'lost';
  for (const h of b.units.filter((u) => u.side === 'hero'))
    state.heroHp[h.key] = h.hp > 0 ? h.hp : Math.ceil(h.maxHp / 2);
  if (lost) { state.screen = 'defeat'; beep('lose'); return true; }
  beep('win');
  const healPct = hasRelic(state, 'Thaw Flask') ? 0.4 : 0.25;
  for (const k of Object.keys(state.heroHp)) {
    const def = HEROES.find((h) => h.key === k);
    state.heroHp[k] = Math.min(def.hp, state.heroHp[k] + Math.ceil(def.hp * healPct));
  }
  if (state.missionIdx >= MISSIONS.length - 1) { state.screen = 'victory'; return true; }
  state.draftChoices = state.rng.shuffle(RELICS.filter((r) => !hasRelic(state, r.name))).slice(0, 3);
  state.screen = 'draft';
  return true;
}
export function pickRelic(state, idx) {
  const relic = state.draftChoices[idx];
  if (relic) { state.relics.push(relic); log(state, `Relic claimed: ${relic.name}`); }
  startMission(state, state.missionIdx + 1);
}

// ---------- greedy bot: balance proof + sim-test ----------
export function greedyPlayerTurn(state) {
  const b = state.battle;
  for (const hero of heroesOf(b)) {
    if (b.phase !== 'player' || state.screen !== 'battle') return;
    if (hero.hp <= 0) continue;
    // heal first if a mender can save someone
    const healIdx = hero.abilities.findIndex((a) => a.kind === 'heal');
    if (healIdx >= 0 && hero.cds[healIdx] === 0) {
      const hurt = heroesOf(b).filter((u) => u.hp < u.maxHp * 0.55 && dist(u, hero) <= 3)
        .sort((a, c) => a.hp - c.hp)[0];
      if (hurt) { useAbility(state, hero, healIdx, hurt.x, hurt.y); continue; }
    }
    const blastIdx = hero.abilities.findIndex((a) => a.kind === 'blast');
    if (blastIdx >= 0 && hero.cds[blastIdx] === 0) {
      const ab = hero.abilities[blastIdx];
      let bestTile = null, bestCount = 1;
      for (const foe of foesOf(b)) {
        if (dist(hero, foe) > (ab.range || 1) + 1) continue;
        const n = foesOf(b).filter((u) => Math.abs(u.x - foe.x) <= 1 && Math.abs(u.y - foe.y) <= 1).length;
        if (n > bestCount) { bestCount = n; bestTile = foe; }
      }
      if (bestTile && dist(hero, bestTile) <= (ab.range || 1)) {
        useAbility(state, hero, blastIdx, bestTile.x, bestTile.y); continue;
      }
    }
    let acted = false;
    const tryAttack = () => {
      const targets = foesOf(b).filter((f) => { const d = dist(hero, f);
        return d >= hero.rng[0] && d <= effectiveRange(state, hero); })
        .sort((a, c) => a.hp - c.hp);
      if (targets.length) { heroAttack(state, hero, targets[0]); return true; }
      return false;
    };
    if (tryAttack()) continue;
    const foes = foesOf(b);
    if (!foes.length) break; // escort: keep ending turns so the sled rolls east
    const tiles = [...moveTiles(state, hero).values()];
    const scored = tiles.map((t) => {
      const nearest = Math.min(...foes.map((f) => Math.abs(t.x - f.x) + Math.abs(t.y - f.y)));
      const canHit = foes.some((f) => { const d = Math.abs(t.x - f.x) + Math.abs(t.y - f.y);
        return d >= hero.rng[0] && d <= hero.rng[1]; }) ? 0 : 1;
      const terr = terrainAt(b, t.x, t.y);
      const bonus = terr === 'pine' || terr === 'ridge' || terr === 'vent' ? -0.5 : 0;
      const gateBonus = b.mission.kind === 'seize'
        ? (Math.abs(t.x - 10) + Math.abs(t.y - 4)) * 0.8 - (terr === 'gate' ? 6 : 0) : 0;
      return { t, score: canHit * 10 + nearest + bonus + gateBonus };
    }).sort((a, c) => a.score - c.score);
    if (scored.length && (scored[0].t.x !== hero.x || scored[0].t.y !== hero.y))
      moveUnit(state, hero, scored[0].t.x, scored[0].t.y);
    acted = tryAttack();
    if (!acted && hero.hp > 0 && !hero.acted) overwatch(state, hero);
  }
  if (state.screen === 'battle' && b.phase === 'player') endTurn(state);
}

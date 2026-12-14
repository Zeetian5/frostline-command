// data.js — every roster, mission, terrain and relic Frostline Command ships.
// 10 glacier missions, 8 hero classes with 2 abilities each (plus shared
// Shove and Overwatch = 18 tactics), 11 foe kinds, 9 terrains, 15 relics.

export const BOARD_W = 12;
export const BOARD_H = 9;

export const TERRAIN = {
  ice:    { name: 'Glacier ice',   glyph: 'ice',    note: 'open ground' },
  deep:   { name: 'Deep snow',     glyph: 'snow',   note: 'slow · −10 hit vs you' },
  pine:   { name: 'Pine cover',    glyph: 'pine',   note: '−25 hit vs you' },
  ridge:  { name: 'Ice ridge',     glyph: 'ridge',  note: '+15 hit · +1 range' },
  crack:  { name: 'Cracked ice',   glyph: 'crack',  note: 'shove foes in: 8 dmg' },
  vent:   { name: 'Steam vent',    glyph: 'vent',   note: 'heals 4 · −15 hit vs you' },
  crystal:{ name: 'Aurora crystal',glyph: 'crystal',note: '+10 crit · ability +3' },
  sled:   { name: 'Supply sled',   glyph: 'sled',   note: 'cover beside it −15 hit' },
  gate:   { name: 'Frost gate',    glyph: 'gate',   note: '−2 damage taken' },
  rock:   { name: 'Boulder',       glyph: 'rock',   note: 'blocks move + sight' },
};

// ability effect kinds: blast (aoe dmg), strike (single dmg), heal, shield,
// freeze (skip foe turn), chain (jump dmg), pushall, buff (team), mendall
export const HEROES = [
  { key:'captain', name:'Sigrun', cls:'Frost Captain', letter:'C', color:'#ffcf3f', cloak:'#e8442e',
    hp:32, mov:4, rng:[1,1], dmg:11, hit:92, crit:12, speed:9, weapon:'Rimebrand axe',
    abilities:[
      { name:'Aurora Cleave', kind:'blast', power:8, radius:1, range:1, cd:3, text:'Hit every adjacent foe for 8' },
      { name:'Hold the Line', kind:'buff', power:4, cd:4, text:'All allies +4 shield' } ] },
  { key:'ranger', name:'Yrsa', cls:'Aurora Ranger', letter:'R', color:'#3fe0c5', cloak:'#0e7c86',
    hp:23, mov:4, rng:[2,4], dmg:9, hit:90, crit:18, speed:8, weapon:'Longbow of dawn',
    abilities:[
      { name:'Pinning Volley', kind:'strike', power:7, range:4, cd:2, text:'7 dmg, foe loses 2 move' },
      { name:'Skyfall Arrow', kind:'blast', power:9, radius:1, range:4, cd:4, text:'9 dmg in a 3×3 skyfall' } ] },
  { key:'shaman', name:'Noa', cls:'Storm Shaman', letter:'S', color:'#b78bff', cloak:'#5b2ea6',
    hp:21, mov:4, rng:[1,3], dmg:8, hit:88, crit:10, speed:7, weapon:'Thunder drum',
    abilities:[
      { name:'Chain Lightning', kind:'chain', power:8, range:3, cd:3, text:'8 dmg, jumps to 2 more foes' },
      { name:'Static Cage', kind:'freeze', power:4, range:3, cd:4, text:'4 dmg + foe skips its turn' } ] },
  { key:'mender', name:'Elin', cls:'Spring Mender', letter:'M', color:'#7be495', cloak:'#1d7a4f',
    hp:24, mov:4, rng:[1,2], dmg:6, hit:90, crit:8, speed:6, weapon:'Hot-spring staff',
    abilities:[
      { name:'Spring Surge', kind:'heal', power:13, range:3, cd:2, text:'Heal an ally for 13' },
      { name:'Thaw Blessing', kind:'mendall', power:6, cd:4, text:'Heal every ally for 6' } ] },
  { key:'skater', name:'Finn', cls:'Blade Skater', letter:'K', color:'#4fc3ff', cloak:'#1450b4',
    hp:22, mov:6, rng:[1,1], dmg:9, hit:94, crit:22, speed:10, weapon:'Twin ice blades',
    abilities:[
      { name:'Crosscut', kind:'strike', power:12, range:1, cd:2, text:'12 dmg, +20 crit from the flank' },
      { name:'Whiteout Dash', kind:'blast', power:6, radius:1, range:1, cd:3, text:'6 dmg to all adjacent, then move again' } ] },
  { key:'warden', name:'Bram', cls:'Gate Warden', letter:'W', color:'#ffb35c', cloak:'#8a4b12',
    hp:40, mov:3, rng:[1,1], dmg:10, hit:90, crit:8, speed:5, weapon:'Tower shield + maul',
    abilities:[
      { name:'Shield Slam', kind:'pushall', power:7, range:1, cd:2, text:'7 dmg + shove every adjacent foe' },
      { name:'Bulwark', kind:'shield', power:14, cd:3, text:'Gain 14 shield, taunt foes' } ] },
  { key:'alchemist', name:'Petra', cls:'Frost Alchemist', letter:'A', color:'#ff7ad9', cloak:'#a1126b',
    hp:20, mov:4, rng:[2,3], dmg:8, hit:87, crit:12, speed:7, weapon:'Volatile flasks',
    abilities:[
      { name:'Shatter Flask', kind:'blast', power:10, radius:1, range:3, cd:3, text:'10 dmg in a 3×3 shatter' },
      { name:'Flash Freeze', kind:'freeze', power:5, range:3, cd:4, text:'5 dmg + foe skips its turn' } ] },
  { key:'skald', name:'Odin', cls:'War Skald', letter:'D', color:'#ffe9a8', cloak:'#7a1f3d',
    hp:25, mov:4, rng:[1,2], dmg:7, hit:90, crit:10, speed:8, weapon:'Runed harp-bow',
    abilities:[
      { name:'Battle Hymn', kind:'buff', power:3, cd:3, text:'All allies +3 dmg this round' },
      { name:'Discord Note', kind:'strike', power:9, range:3, cd:2, text:'9 dmg, foe −20 hit next turn' } ] },
];

export const FOES = {
  husk:    { name:'Snow Husk',     letter:'h', color:'#9fd8ff', hp:14, mov:4, rng:[1,1], dmg:7,  hit:82, speed:6 },
  wolf:    { name:'Dire Wolf',     letter:'w', color:'#c9d6ff', hp:13, mov:6, rng:[1,1], dmg:8,  hit:86, speed:9 },
  slinger: { name:'Ice Slinger',   letter:'s', color:'#7fe7ff', hp:12, mov:4, rng:[2,3], dmg:7,  hit:84, speed:7 },
  brute:   { name:'Glacier Brute', letter:'B', color:'#5aa2ff', hp:30, mov:3, rng:[1,1], dmg:12, hit:80, speed:4 },
  witch:   { name:'Rime Witch',    letter:'x', color:'#d18bff', hp:15, mov:4, rng:[1,3], dmg:8,  hit:85, speed:7, splash:2 },
  mender:  { name:'Cult Mender',   letter:'+', color:'#8bffb0', hp:14, mov:4, rng:[1,2], dmg:5,  hit:80, speed:6, heals:true },
  lancer:  { name:'Frost Lancer',  letter:'L', color:'#ffd166', hp:18, mov:5, rng:[1,2], dmg:10, hit:85, speed:8 },
  golem:   { name:'Crack Golem',   letter:'G', color:'#a8e6ff', hp:26, mov:3, rng:[1,1], dmg:9,  hit:82, speed:4, explodes:6 },
  raven:   { name:'Storm Raven',   letter:'v', color:'#8ea2ff', hp:11, mov:6, rng:[1,2], dmg:7,  hit:88, speed:10 },
  shielder:{ name:'Shield Thrall', letter:'T', color:'#ffb35c', hp:24, mov:3, rng:[1,1], dmg:8,  hit:84, speed:5, armor:2 },
  queen:   { name:'The Aurora Queen', letter:'Q', color:'#ff5ca8', hp:64, mov:4, rng:[1,3], dmg:13, hit:88, speed:8, splash:3, boss:true },
};

const M = (name, objective, kind, terrain, foes, extra={}) => ({ name, objective, kind, terrain, foes, ...extra });
export const MISSIONS = [
  M('Dawn on the Frozen Lake','Rout every husk on the lake','rout',
    ['pine','pine','ridge','crack','crack','vent','sled','deep','deep','crystal'],
    ['husk','husk','husk','wolf','slinger','slinger']),
  M('Hold the Steam Vents','Survive 5 turns at the vents','survive',
    ['vent','vent','pine','pine','crack','ridge','sled','deep','rock','crystal'],
    ['husk','wolf','wolf','slinger','witch','husk'], { turns:5 }),
  M('Escort the Supply Sled','Escort the sled to the east gate','escort',
    ['sled','pine','deep','deep','crack','crack','ridge','vent','rock','pine'],
    ['wolf','wolf','slinger','lancer','husk','witch']),
  M('Ambush in the Pinewood','Rout the ambush in the pines','rout',
    ['pine','pine','pine','pine','deep','deep','ridge','vent','crack','sled'],
    ['raven','raven','wolf','slinger','slinger','mender','lancer']),
  M('The Cracked Causeway','Cross the causeway — shove foes into cracks','rout',
    ['crack','crack','crack','crack','ridge','ridge','pine','vent','sled','crystal'],
    ['brute','husk','husk','golem','slinger','witch']),
  M('Seize the Frost Gate','Seize the frost gate and hold it','seize',
    ['gate','gate','ridge','pine','pine','crack','deep','vent','sled','rock'],
    ['shielder','shielder','lancer','slinger','mender','brute']),
  M('Whiteout Rush','Survive 6 turns of the whiteout rush','survive',
    ['deep','deep','deep','pine','vent','crack','ridge','sled','crystal','rock'],
    ['wolf','wolf','raven','raven','husk','husk','witch'], { turns:6 }),
  M('Crystal Choir','Rout the choir — crystals supercharge abilities','rout',
    ['crystal','crystal','crystal','pine','ridge','vent','crack','deep','sled','pine'],
    ['witch','witch','mender','lancer','golem','slinger','raven']),
  M('The Gatehouse Siege','Break the gatehouse guard','rout',
    ['gate','gate','shielderRock','pine','ridge','crack','vent','sled','deep','crystal'].map(t=>t==='shielderRock'?'rock':t),
    ['shielder','brute','lancer','lancer','witch','mender','golem']),
  M('The Aurora Queen','Bring down the Aurora Queen','boss',
    ['crystal','crystal','gate','ridge','ridge','pine','vent','crack','crack','sled'],
    ['queen','witch','mender','lancer','raven','golem']),
];

export const RELICS = [
  { name:'Aurora Lens', text:'+10 hit for every hero' },
  { name:'Rime Edge', text:'+2 damage for every hero' },
  { name:'Snowshoes', text:'+1 move for every hero' },
  { name:'Heart of Ice', text:'+6 max HP, heal 6 now' },
  { name:'Crit Crystal', text:'+10 crit for every hero' },
  { name:'Steam Charm', text:'Heal 3 at each turn start' },
  { name:'Gate Sigil', text:'−1 damage taken' },
  { name:'Swift Boots', text:'Abilities cool down 1 faster' },
  { name:'Wolf Fang', text:'Flank bonus doubled' },
  { name:'Thaw Flask', text:'Heal 40% between missions' },
  { name:'Storm Drum', text:'Ability damage +3' },
  { name:'Iron Crampons', text:'Deep snow no longer slows' },
  { name:'Queen’s Mirror', text:'Reflect 2 damage to attackers' },
  { name:'Dawn Banner', text:'+1 range for ranged heroes' },
  { name:'Second Wind', text:'First fallen hero revives at half' },
];

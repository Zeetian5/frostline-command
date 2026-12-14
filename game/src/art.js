// art.js — big readable silhouettes: every class and foe kind drawn from
// shapes, white-outlined so units pop off the ice at thumbnail size.
function shape(ctx, pts, fill, stroke = 'rgba(255,255,255,.9)', lw = 2) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function disc(ctx, x, y, r, fill, stroke) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, w = 3) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}

export function drawUnit(ctx, u, cx, cy, s, t = 0) {
  const bob = Math.sin(t * 3 + u.id * 1.7) * 1.2;
  const y = cy + bob, hero = u.side === 'hero';
  // shadow + team ring
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.42, s * 0.34, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(4,20,40,.45)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.42, s * 0.36, s * 0.11, 0, 0, Math.PI * 2);
  ctx.strokeStyle = hero ? '#ffe066' : u.side === 'sled' ? '#ffd166' : '#ff3b6b';
  ctx.lineWidth = 3; ctx.stroke();
  if (u.side === 'sled') return drawSled(ctx, cx, y, s);
  const cloak = hero ? u.cloak : '#33204f';
  const trim = u.color;
  // cloak body — wide trapezoid, the readable silhouette
  shape(ctx, [[cx - s * 0.3, y + s * 0.42], [cx - s * 0.2, y - s * 0.18],
    [cx + s * 0.2, y - s * 0.18], [cx + s * 0.3, y + s * 0.42]], cloak);
  shape(ctx, [[cx - s * 0.3, y + s * 0.42], [cx + s * 0.3, y + s * 0.42],
    [cx + s * 0.26, y + s * 0.3], [cx - s * 0.26, y + s * 0.3]], trim, null);
  drawAccessory(ctx, u, cx, y, s, trim);
  // head on top of hood/hat so faces always read
  disc(ctx, cx, y - s * 0.32, s * 0.185, hero ? '#ffd9b3' : '#cfe6ff', 'rgba(255,255,255,.95)');
  disc(ctx, cx - s * 0.065, y - s * 0.32, s * 0.028, '#14213d', null);
  disc(ctx, cx + s * 0.065, y - s * 0.32, s * 0.028, '#14213d', null);
  ctx.beginPath(); ctx.arc(cx, y - s * 0.27, s * 0.06, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.strokeStyle = '#14213d'; ctx.lineWidth = 2; ctx.stroke();
  if (u.frozen) { ctx.globalAlpha = 0.45;
    shape(ctx, [[cx - s*.36, y + s*.44], [cx - s*.3, y - s*.52], [cx + s*.3, y - s*.52], [cx + s*.36, y + s*.44]], '#aee9ff', '#ffffff');
    ctx.globalAlpha = 1; }
}
function drawSled(ctx, cx, y, s) {
  shape(ctx, [[cx - s * .42, y + s * .18], [cx + s * .42, y + s * .18],
    [cx + s * .34, y + s * .36], [cx - s * .34, y + s * .36]], '#8a4b12');
  shape(ctx, [[cx - s * .3, y - s * .22], [cx + s * .05, y - s * .22],
    [cx + s * .05, y + s * .18], [cx - s * .3, y + s * .18]], '#e8442e');
  shape(ctx, [[cx + s * .08, y - s * .1], [cx + s * .36, y - s * .1],
    [cx + s * .36, y + s * .18], [cx + s * .08, y + s * .18]], '#0e7c86');
  line(ctx, cx - s * .46, y + s * .44, cx + s * .46, y + s * .44, '#ffd166', 4);
  disc(ctx, cx - s * .12, y - s * .02, s * .07, '#ffe066', null);
}
function drawAccessory(ctx, u, cx, y, s, trim) {
  const k = u.key;
  if (k === 'captain') { // horned helm + axe
    shape(ctx, [[cx - s*.2, y - s*.42], [cx + s*.2, y - s*.42], [cx + s*.14, y - s*.24], [cx - s*.14, y - s*.24]], '#ffd166');
    shape(ctx, [[cx - s*.2, y - s*.4], [cx - s*.38, y - s*.52], [cx - s*.16, y - s*.3]], '#fff3d6');
    shape(ctx, [[cx + s*.2, y - s*.4], [cx + s*.38, y - s*.52], [cx + s*.16, y - s*.3]], '#fff3d6');
    line(ctx, cx + s*.3, y + s*.3, cx + s*.42, y - s*.3, '#8a4b12', 4);
    shape(ctx, [[cx + s*.42, y - s*.34], [cx + s*.58, y - s*.18], [cx + s*.4, y - s*.02]], '#bfe9ff');
  } else if (k === 'ranger') { // hood + bow
    shape(ctx, [[cx - s*.22, y - s*.16], [cx, y - s*.56], [cx + s*.22, y - s*.16]], trim);
    ctx.beginPath(); ctx.arc(cx + s*.34, y, s*.3, -1.2, 1.2);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
    line(ctx, cx + s*.45, y - s*.26, cx + s*.45, y + s*.26, '#ffffff', 2);
  } else if (k === 'shaman') { // tall hat + drum
    shape(ctx, [[cx - s*.2, y - s*.4], [cx + s*.04, y - s*.78], [cx + s*.2, y - s*.4]], trim);
    disc(ctx, cx + s*.05, y - s*.8, s*.07, '#ffe066', null);
    disc(ctx, cx + s*.32, y + s*.16, s*.16, '#fff3d6', trim);
    disc(ctx, cx + s*.32, y + s*.16, s*.07, trim, null);
  } else if (k === 'mender') { // circlet + staff with orb
    ctx.beginPath(); ctx.arc(cx, y - s*.34, s*.18, Math.PI, Math.PI*2);
    ctx.strokeStyle = '#7be495'; ctx.lineWidth = 5; ctx.stroke();
    line(ctx, cx + s*.34, y + s*.4, cx + s*.34, y - s*.42, '#8a4b12', 4);
    disc(ctx, cx + s*.34, y - s*.5, s*.11, '#7be495', '#ffffff');
    line(ctx, cx + s*.34, y - s*.58, cx + s*.34, y - s*.42, '#ffffff', 3);
    line(ctx, cx + s*.26, y - s*.5, cx + s*.42, y - s*.5, '#ffffff', 3);
  } else if (k === 'skater') { // scarf + twin blades
    shape(ctx, [[cx - s*.2, y - s*.14], [cx - s*.52, y + s*.02], [cx - s*.18, y + s*.08]], trim);
    line(ctx, cx - s*.34, y + s*.34, cx - s*.5, y - s*.06, '#bfe9ff', 5);
    line(ctx, cx + s*.34, y + s*.34, cx + s*.5, y - s*.06, '#bfe9ff', 5);
    shape(ctx, [[cx - s*.2, y - s*.44], [cx + s*.2, y - s*.44], [cx + s*.12, y - s*.3], [cx - s*.12, y - s*.3]], trim);
  } else if (k === 'warden') { // tower shield
    shape(ctx, [[cx + s*.12, y - s*.34], [cx + s*.52, y - s*.34], [cx + s*.52, y + s*.24],
      [cx + s*.32, y + s*.44], [cx + s*.12, y + s*.24]], '#ffb35c');
    shape(ctx, [[cx + s*.2, y - s*.24], [cx + s*.44, y - s*.24], [cx + s*.44, y + s*.16],
      [cx + s*.32, y + s*.3], [cx + s*.2, y + s*.16]], '#1450b4', null);
    disc(ctx, cx + s*.32, y - s*.04, s*.08, '#ffe066', null);
    shape(ctx, [[cx - s*.2, y - s*.46], [cx + s*.2, y - s*.46], [cx + s*.14, y - s*.3], [cx - s*.14, y - s*.3]], '#c9d6ff');
  } else if (k === 'alchemist') { // goggles + flask
    disc(ctx, cx - s*.08, y - s*.32, s*.07, '#7fe7ff', '#14213d');
    disc(ctx, cx + s*.08, y - s*.32, s*.07, '#7fe7ff', '#14213d');
    shape(ctx, [[cx - s*.18, y - s*.44], [cx + s*.18, y - s*.44], [cx + s*.1, y - s*.34], [cx - s*.1, y - s*.34]], trim);
    disc(ctx, cx + s*.36, y + s*.2, s*.15, '#ff7ad9', '#ffffff');
    line(ctx, cx + s*.36, y + s*.06, cx + s*.36, y - s*.06, '#ffffff', 4);
  } else if (k === 'skald') { // feather cap + harp
    shape(ctx, [[cx - s*.2, y - s*.4], [cx + s*.2, y - s*.4], [cx + s*.12, y - s*.28], [cx - s*.12, y - s*.28]], '#7a1f3d');
    shape(ctx, [[cx + s*.14, y - s*.42], [cx + s*.4, y - s*.66], [cx + s*.2, y - s*.36]], '#ffe066');
    ctx.beginPath(); ctx.arc(cx + s*.34, y + s*.08, s*.24, -1.4, 1.4);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.stroke();
    line(ctx, cx + s*.2, y - s*.12, cx + s*.2, y + s*.28, '#ffffff', 2);
  } else if (k === 'wolf' || k === 'raven') { // ears / wings
    shape(ctx, [[cx - s*.2, y - s*.4], [cx - s*.3, y - s*.64], [cx - s*.04, y - s*.44]], trim);
    shape(ctx, [[cx + s*.2, y - s*.4], [cx + s*.3, y - s*.64], [cx + s*.04, y - s*.44]], trim);
    if (k === 'raven') { shape(ctx, [[cx - s*.24, y], [cx - s*.56, y - s*.3], [cx - s*.2, y + s*.24]], '#4a3a8a');
      shape(ctx, [[cx + s*.24, y], [cx + s*.56, y - s*.3], [cx + s*.2, y + s*.24]], '#4a3a8a'); }
  } else if (k === 'queen') { // crown + aurora cape
    shape(ctx, [[cx - s*.3, y + s*.42], [cx - s*.52, y - s*.3], [cx - s*.14, y - s*.1]], '#ff5ca8');
    shape(ctx, [[cx + s*.3, y + s*.42], [cx + s*.52, y - s*.3], [cx + s*.14, y - s*.1]], '#3fe0c5');
    shape(ctx, [[cx - s*.22, y - s*.4], [cx - s*.22, y - s*.66], [cx - s*.08, y - s*.48],
      [cx, y - s*.74], [cx + s*.08, y - s*.48], [cx + s*.22, y - s*.66], [cx + s*.22, y - s*.4]], '#ffd166');
    disc(ctx, cx, y - s*.52, s*.06, '#ff5ca8', null);
  } else if (k === 'brute' || k === 'golem' || k === 'shielder') { // big shoulders
    disc(ctx, cx - s*.3, y - s*.12, s*.16, trim, '#ffffff');
    disc(ctx, cx + s*.3, y - s*.12, s*.16, trim, '#ffffff');
    shape(ctx, [[cx - s*.18, y - s*.44], [cx + s*.18, y - s*.44], [cx + s*.1, y - s*.3], [cx - s*.1, y - s*.3]], trim);
    if (k === 'golem') line(ctx, cx - s*.1, y - s*.1, cx + s*.08, y + s*.3, '#7fe7ff', 3);
  } else if (k === 'witch' || k === 'mender') {
    shape(ctx, [[cx - s*.24, y - s*.38], [cx + s*.1, y - s*.74], [cx + s*.24, y - s*.38]], trim);
    disc(ctx, cx + s*.34, y - s*.3, s*.09, trim, '#ffffff');
    line(ctx, cx + s*.34, y + s*.36, cx + s*.34, y - s*.22, '#8a4b12', 4);
  } else { // husk / slinger / lancer: hood + weapon
    shape(ctx, [[cx - s*.22, y - s*.14], [cx, y - s*.54], [cx + s*.22, y - s*.14]], '#241640');
    line(ctx, cx + s*.32, y + s*.36, cx + s*.44, y - s*.4, trim, 4);
    shape(ctx, [[cx + s*.44, y - s*.48], [cx + s*.54, y - s*.3], [cx + s*.38, y - s*.28]], '#bfe9ff');
  }
}
export function drawTerrainGlyph(ctx, type, cx, cy, s) {
  if (type === 'pine') {
    shape(ctx, [[cx, cy - s*.42], [cx + s*.3, cy + s*.1], [cx - s*.3, cy + s*.1]], '#0e7c5a');
    shape(ctx, [[cx, cy - s*.26], [cx + s*.36, cy + s*.3], [cx - s*.36, cy + s*.3]], '#12a06b');
    shape(ctx, [[cx, cy - s*.42], [cx + s*.12, cy - s*.18], [cx - s*.12, cy - s*.18]], '#ffffff', null);
    line(ctx, cx, cy + s*.3, cx, cy + s*.44, '#8a4b12', 5);
  } else if (type === 'ridge') {
    shape(ctx, [[cx - s*.42, cy + s*.36], [cx - s*.1, cy - s*.34], [cx + s*.16, cy + s*.36]], '#7fd4ff');
    shape(ctx, [[cx - s*.02, cy + s*.36], [cx + s*.24, cy - s*.2], [cx + s*.44, cy + s*.36]], '#bfe9ff');
    shape(ctx, [[cx - s*.1, cy - s*.34], [cx + s*.02, cy - s*.12], [cx - s*.2, cy - s*.12]], '#ffffff', null);
  } else if (type === 'crack') {
    line(ctx, cx - s*.4, cy - s*.2, cx - s*.1, cy + s*.05, '#06263f', 5);
    line(ctx, cx - s*.1, cy + s*.05, cx + s*.14, cy - s*.08, '#06263f', 5);
    line(ctx, cx + s*.14, cy - s*.08, cx + s*.42, cy + s*.22, '#06263f', 5);
    line(ctx, cx - s*.1, cy + s*.05, cx + s*.02, cy + s*.36, '#0e5a86', 4);
  } else if (type === 'vent') {
    disc(ctx, cx, cy + s*.28, s*.26, '#0e7c86', '#7fe7ff');
    disc(ctx, cx, cy + s*.28, s*.15, '#bffcff', null);
    for (const dx of [-0.16, 0, 0.16]) {
      ctx.beginPath(); ctx.arc(cx + s*dx, cy - s*.12, s*.13, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); }
  } else if (type === 'crystal') {
    shape(ctx, [[cx, cy - s*.46], [cx + s*.2, cy + s*.36], [cx - s*.2, cy + s*.36]], '#ff7ad9');
    shape(ctx, [[cx - s*.3, cy - s*.2], [cx - s*.08, cy + s*.36], [cx - s*.36, cy + s*.36]], '#3fe0c5');
    shape(ctx, [[cx + s*.3, cy - s*.14], [cx + s*.38, cy + s*.36], [cx + s*.14, cy + s*.36]], '#b78bff');
    disc(ctx, cx, cy - s*.1, s*.06, '#ffffff', null);
  } else if (type === 'deep') {
    for (const [dx, dy, r] of [[-.24,.2,.2],[.1,.28,.26],[.3,.05,.16]]) {
      ctx.beginPath(); ctx.ellipse(cx + s*dx, cy + s*dy, s*r, s*r*.55, 0, 0, Math.PI*2);
      ctx.fillStyle = '#eaf7ff'; ctx.fill(); }
  } else if (type === 'sled') {
    shape(ctx, [[cx - s*.36, cy], [cx + s*.1, cy], [cx + s*.1, cy + s*.32], [cx - s*.36, cy + s*.32]], '#e8442e');
    shape(ctx, [[cx + s*.14, cy - s*.16], [cx + s*.38, cy - s*.16], [cx + s*.38, cy + s*.32], [cx + s*.14, cy + s*.32]], '#0e7c86');
    line(ctx, cx - s*.42, cy + s*.4, cx + s*.42, cy + s*.4, '#ffd166', 4);
  } else if (type === 'gate') {
    shape(ctx, [[cx - s*.38, cy + s*.42], [cx - s*.38, cy - s*.3], [cx - s*.14, cy - s*.3], [cx - s*.14, cy + s*.42]], '#1450b4');
    shape(ctx, [[cx + s*.14, cy + s*.42], [cx + s*.14, cy - s*.3], [cx + s*.38, cy - s*.3], [cx + s*.38, cy + s*.42]], '#1450b4');
    shape(ctx, [[cx - s*.42, cy - s*.3], [cx + s*.42, cy - s*.3], [cx + s*.42, cy - s*.12], [cx - s*.42, cy - s*.12]], '#ffd166');
    disc(ctx, cx, cy - s*.21, s*.07, '#ff5ca8', null);
  } else if (type === 'rock') {
    shape(ctx, [[cx - s*.4, cy + s*.36], [cx - s*.28, cy - s*.2], [cx + s*.08, cy - s*.4],
      [cx + s*.4, cy - s*.08], [cx + s*.36, cy + s*.36]], '#5a6b8a');
    shape(ctx, [[cx - s*.28, cy - s*.2], [cx + s*.08, cy - s*.4], [cx + s*.16, cy - s*.14], [cx - s*.1, cy - s*.04]], '#dfeaff', null);
  }
}

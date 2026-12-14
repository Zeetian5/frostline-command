// main.js — boot Frostline Command, fit the canvas, run the frame loop,
// stage deterministic screenshots via ?shot=cover|ability|boss|draft.
import { newCampaign } from './world.js';
import { render, VIEW_W, VIEW_H } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
let state = newCampaign(params.get('seed') || 'frostline-1');
const shot = params.get('shot');
if (shot) stageShot(state, shot);

function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
attachInput(canvas, state, () => { state = newCampaign(`frostline-${Date.now()}`); });
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.t += dt;
  for (const u of state.battle.units) { u.dx += (u.x - u.dx) * 0.2; u.dy += (u.y - u.dy) * 0.2; }
  for (const f of state.battle.floaters) f.t += dt;
  for (const beam of state.battle.beams) beam.t += dt;
  state.battle.floaters = state.battle.floaters.filter((f) => f.t < 1.4);
  state.battle.beams = state.battle.beams.filter((beam) => beam.t < 0.6);
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

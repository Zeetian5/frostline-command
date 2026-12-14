// sim-test.mjs — balance proof: a greedy bot (best target, no lookahead)
// plays the real rules headlessly. A human reading telegraphed intents
// plays far better. Run: node sim-test.mjs
import { newCampaign, startMission, greedyPlayerTurn, pickRelic } from './game/src/world.js';
import { MISSIONS } from './game/src/data.js';

function playMission(idx, seed) {
  const state = newCampaign(seed);
  startMission(state, idx);
  let guard = 0;
  while (state.screen === 'battle' && guard++ < 40) greedyPlayerTurn(state);
  return { won: state.screen === 'draft' || state.screen === 'victory', turns: state.battle.turn };
}
for (let i = 0; i < MISSIONS.length; i++) {
  let wins = 0, turns = 0;
  for (let s = 0; s < 30; s++) {
    const r = playMission(i, `sim-${i}-${s}`);
    if (r.won) wins++;
    turns += r.turns;
  }
  console.log(`M${i + 1} ${MISSIONS[i].name.padEnd(28)} wins ${wins}/30 (${Math.round(wins / 30 * 100)}%) avg turns ${(turns / 30).toFixed(1)}`);
}
let campaignWins = 0;
for (let s = 0; s < 20; s++) {
  const state = newCampaign(`campaign-${s}`);
  let guard = 0;
  while (guard++ < 400) {
    if (state.screen === 'battle') greedyPlayerTurn(state);
    else if (state.screen === 'draft') pickRelic(state, s % 3);
    else break;
  }
  if (state.screen === 'victory') campaignWins++;
}
console.log(`Full campaign (rotating relics): ${campaignWins}/20 victories`);

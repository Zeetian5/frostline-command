// audio.js — tiny WebAudio bleeps, no assets, mute with M.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
export function beep(kind) {
  if (muted || typeof window === 'undefined' || !window.AudioContext) return;
  try {
    ctx = ctx || new window.AudioContext();
    const notes = { hit:[220,0.08,'square'], crit:[660,0.14,'square'], miss:[140,0.1,'sawtooth'],
      heal:[520,0.16,'sine'], move:[330,0.05,'sine'], win:[523,0.3,'triangle'], lose:[110,0.4,'sawtooth'] };
    const [freq, dur, type] = notes[kind] || notes.move;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.06, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch { /* audio is decoration */ }
}

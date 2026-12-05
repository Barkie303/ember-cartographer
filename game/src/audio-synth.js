// audio-synth.js — WebAudio voices for scan pings, discovery chimes, thrust and alarms. M mutes.
export function createAudioSynth() {
  return { ctx: null, muted: false, master: null };
}

export function ensureAudio(synth) {
  if (synth.ctx) return synth.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  synth.ctx = new AC();
  synth.master = synth.ctx.createGain();
  synth.master.gain.value = 0.35;
  synth.master.connect(synth.ctx.destination);
  return synth.ctx;
}

function tone(synth, freq, dur, type, vol, slideTo) {
  if (synth.muted) return;
  const ctx = ensureAudio(synth);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  gain.gain.setValueAtTime(vol || 0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(gain);
  gain.connect(synth.master);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function playScanPing(synth) { tone(synth, 880, 0.18, "sine", 0.22, 1320); }
export function playDiscoveryChime(synth) {
  tone(synth, 659, 0.25, "sine", 0.3);
  setTimeout(() => tone(synth, 988, 0.35, "sine", 0.3), 90);
  setTimeout(() => tone(synth, 1319, 0.45, "sine", 0.24), 180);
}
export function playThrustLoop(synth) { tone(synth, 90, 0.12, "sawtooth", 0.08, 60); }
export function playAlarm(synth) { tone(synth, 440, 0.2, "square", 0.16, 330); }
export function playBeaconLit(synth) {
  tone(synth, 523, 0.5, "sine", 0.3);
  setTimeout(() => tone(synth, 784, 0.6, "sine", 0.3), 140);
  setTimeout(() => tone(synth, 1047, 0.8, "sine", 0.26), 280);
}
export function playSamplePickup(synth) { tone(synth, 1175, 0.15, "triangle", 0.25, 1568); }
export function toggleMute(synth) { synth.muted = !synth.muted; return synth.muted; }

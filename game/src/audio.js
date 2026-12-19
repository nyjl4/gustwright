// Tiny WebAudio synth — engine hum, ring chime, gust whoosh. No files.
let ctx = null, engine = null;
export function ensureAudio(on) {
  if (!on || typeof window === "undefined") return;
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = "sawtooth";
    const g = ctx.createGain(); g.gain.value = 0.015;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 320;
    engine.connect(f).connect(g).connect(ctx.destination); engine.start();
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function enginePitch(speed, on) {
  if (engine && on) engine.frequency.value = 55 + speed * 0.55;
}
export function blip(freq, dur = 0.16, type = "sine", vol = 0.08) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}

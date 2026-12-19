// Seeded course: rings down a valley, thermals to bank gust in,
// storm cells to avoid, and a runway finale after the last ring.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function makeCourse(seed, ringCount) {
  const r = rng(seed), rings = [], thermals = [], storms = [];
  for (let i = 0; i < ringCount; i++)
    rings.push({ z: 900 + i * 850, x: (r() - 0.5) * 560, y: 150 + r() * 260,
      r: 95 - Math.min(30, i * 2), taken: null });
  for (let i = 0; i < 9; i++)
    thermals.push({ z: 600 + i * 1150 + r() * 300, x: (r() - 0.5) * 700, r: 150 });
  for (let i = 0; i < 4; i++)
    storms.push({ z: 2200 + i * 2400 + r() * 500, x: (r() - 0.5) * 600, r: 170 });
  return { rings, thermals, storms,
    runwayZ: 900 + ringCount * 850 + 1400, length: 900 + ringCount * 850 + 2600 };
}
// Terrain height (metres) at lateral x, distance z — valley with ridges.
export function terrainH(x, z) {
  const ridge = Math.pow(Math.min(1, Math.abs(x) / 900), 2) * 420;
  const hills = 60 * Math.sin(z * 0.0016 + x * 0.002) + 40 * Math.sin(z * 0.004 - x * 0.001);
  return Math.max(0, ridge + hills - 30);
}
export function freshState(diffIdx = 1, seed = 7) {
  return {
    mode: "title", diffIdx, seed, t: 0,
    x: 0, y: 320, z: 0, heading: 352, speed: 118, throttle: 0.62,
    bank: 0, pitch: 0, gust: 35, hull: 100, fuel: 100,
    you: 0, mira: 0, combo: 0, bestCombo: 0, ringIdx: 0,
    course: makeCourse(seed, [10, 12, 14][diffIdx]),
    log: ["Sortie started — valley course, wind from the west."],
    bubble: "", bubbleT: 0, intent: "Race you to Ring 1",
    reads: "You favour the centre line", counter: "She will cut inside",
    hint: false, sound: true, paused: false, flash: 0, shake: 0,
    history: [], landed: false, verdict: "",
  };
}

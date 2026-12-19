// Flight model + duel logic: restraint (bank gust) vs combo (spend it).
import { DIFFS, RIVAL } from "./config.js";
import { terrainH } from "./world.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function say(s, line) { s.bubble = line; s.bubbleT = 4.5; }
export function log(s, line) { s.log.push(line); if (s.log.length > 8) s.log.shift(); }

export function step(s, input, dt) {
  if (s.mode !== "play" || s.paused) return;
  s.t += dt;
  const diff = DIFFS[s.diffIdx];
  // snapshot for UNDO (rewind 3 s)
  s.history.push(JSON.stringify({ ...s, history: [], course: s.course }));
  if (s.history.length > 180) s.history.shift();

  const turn = input.turn + Math.sin(s.t * 0.7) * diff.wind * 0.12;
  s.bank += (clamp(turn, -1, 1) - s.bank) * Math.min(1, dt * 5);
  s.x = clamp(s.x + s.bank * 260 * dt, -820, 820);
  s.heading = (s.heading + s.bank * 26 * dt + 360) % 360;
  s.pitch += (clamp(input.pitch, -1, 1) - s.pitch) * Math.min(1, dt * 4);
  s.throttle = clamp(s.throttle + input.throttle * dt * 0.7, 0.15, 1);
  const gustBoost = s.flash > 0 ? 55 : 0;
  s.speed += ((72 + s.throttle * 96 - s.pitch * 26 + gustBoost) - s.speed) * dt * 1.6;
  s.y = clamp(s.y + (s.pitch * 120 + (s.speed - 118) * 0.35) * dt, 24, 720);
  s.z += s.speed * 3.1 * dt;
  s.fuel = clamp(s.fuel - dt * (0.55 + s.throttle * 0.8), 0, 100);
  s.flash = Math.max(0, s.flash - dt);
  s.shake = Math.max(0, s.shake - dt * 14);
  if (s.bubbleT > 0 && (s.bubbleT -= dt) <= 0) s.bubble = "";

  // thermals bank gust — diving through one banks faster (restraint rewarded)
  for (const t of s.course.thermals)
    if (Math.abs(s.z - t.z) < 190 && Math.abs(s.x - t.x) < t.r) {
      const gain = (s.pitch < -0.25 ? 26 : 13) * dt;
      if (s.gust < 100) { s.gust = clamp(s.gust + gain, 0, 100);
        if (Math.random() < dt * 0.5) log(s, `Thermal! Gust banked to ${Math.round(s.gust)}.`); }
      s.y = clamp(s.y + 26 * dt, 24, 720);
    }
  // storm cells: turbulence + hull damage
  for (const st of s.course.storms)
    if (Math.abs(s.z - st.z) < 170 && Math.abs(s.x - st.x) < st.r && s.y > 210) {
      s.hull -= 7 * dt; s.shake = 5; s.x += Math.sin(s.t * 17) * 90 * dt;
      if (Math.random() < dt * 0.4) { log(s, "Storm cell! Hull taking a beating."); say(s, RIVAL.lines.storm); }
    }
  // ground scrape
  const ground = terrainH(s.x, s.z);
  if (s.y * 1.0 < ground * 0.55 + 26 && s.z < s.course.runwayZ) {
    s.hull -= 16 * dt; s.shake = 6; s.y += 60 * dt;
    if (Math.random() < dt) log(s, "Ridge scrape! Climb!");
  }

  // rings: centre = combo points, edge = 1, miss lets Mira steal
  const r = s.course.rings[s.ringIdx];
  if (r && s.z >= r.z) {
    const d = Math.hypot(s.x - r.x, (s.y - r.y) * 1.15);
    if (d < r.r * 0.45) {
      s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo);
      const pts = 2 + (s.combo % 3 === 0 ? 1 : 0);
      s.you += pts; r.taken = "you";
      log(s, `Ring ${s.ringIdx + 1} dead centre! +${pts} (combo ×${s.combo}).`);
      if (s.you > s.mira) say(s, RIVAL.lines.ahead);
    } else if (d < r.r) {
      s.you += 1; s.combo = 0; r.taken = "you";
      log(s, `Ring ${s.ringIdx + 1} clipped through. +1.`);
    } else {
      s.mira += 2; s.combo = 0; r.taken = "mira";
      log(s, `Missed Ring ${s.ringIdx + 1} — Mira steals it. +2 to her.`);
      say(s, RIVAL.lines.steal);
    }
    s.ringIdx++;
    const next = s.course.rings[s.ringIdx];
    if (next) {
      s.intent = `Cut inside to Ring ${s.ringIdx + 1}`;
      s.reads = s.combo > 1 ? "You chase centre bonuses" : "You fly safe, wide lines";
      s.counter = s.gust > 50 ? "She baits your gust early" : "She dives for the thermal";
    }
  }
  // Mira's steady pressure between rings
  if (Math.random() < diff.rivalRate * dt * 60 * 0.016 && s.ringIdx > 0) {
    // (kept rare: her real points come from steals)
  }
  // finale: land on the runway
  if (s.ringIdx >= s.course.rings.length) {
    s.intent = "Beat you to the runway"; s.counter = "She lands hot and fast";
    if (s.z >= s.course.runwayZ) {
      const clean = Math.abs(s.x) < 130 && s.y < 190 && s.speed < 165;
      s.landed = clean;
      if (clean) { s.you += 3; log(s, "Clean landing! +3 style points."); }
      else log(s, "Rough arrival — no landing bonus.");
      s.mode = s.you > s.mira ? "win" : "lose";
      say(s, s.mode === "win" ? RIVAL.lines.lose : RIVAL.lines.win);
    }
  }
  if (s.hull <= 0 || s.fuel <= 0) {
    s.mode = "lose"; log(s, s.hull <= 0 ? "Hull gone — forced landing." : "Tanks dry — gliding in.");
    say(s, RIVAL.lines.win);
  }
}

export function spendGust(s) {
  if (s.mode !== "play" || s.gust < 25) return false;
  s.gust -= 25; s.flash = 1.1; s.speed += 34;
  log(s, "GUST SPENT — surge forward!");
  return true;
}
export function undo(s) {
  const snap = s.history[Math.max(0, s.history.length - 170)];
  if (!snap) return false;
  const keep = s.history;
  Object.assign(s, JSON.parse(snap));
  s.history = keep.slice(0, Math.max(0, keep.length - 170));
  log(s, "Undo — rewound 3 seconds. Fly it cleaner.");
  return true;
}

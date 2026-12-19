// Deterministic screenshot states (?shot=cover|play|win|lose) — real
// game states rendered by the same draw() the player sees.
import { freshState } from "./world.js";
import { RIVAL } from "./config.js";

export function shotState(name) {
  const s = freshState(1, 7);
  // mid-duel: close score, combo running, next ring ahead, runway beyond
  s.you = 7; s.mira = 6; s.combo = 3; s.bestCombo = 4;
  s.ringIdx = 5; s.gust = 68; s.hull = 86; s.fuel = 61;
  s.speed = 142; s.y = 318; s.heading = 8; s.bank = -0.34; s.pitch = 0.12;
  s.course.rings.forEach((r, i) => {
    if (i < 5) r.taken = i % 2 ? "mira" : "you";
  });
  const next = s.course.rings[5];
  s.z = next.z - 620; s.x = next.x - 130; s.y = next.y + 24;
  s.intent = "Cut inside, Ring 6";
  s.reads = "You chase centre hits";
  s.counter = "Baits your gust early";
  s.log = [
    "Thermal! Gust banked to 68.",
    "Ring 5 dead centre! +3 (combo ×3).",
    "Mira stole Ring 4 — 7–6, still yours.",
    "Storm cell north-west. Stay low.",
  ];
  s.bubble = RIVAL.lines.ahead; s.hint = true; s.flash = 0.6; s.t = 42;
  if (name === "cover") { s.mode = "title"; s.bubble = RIVAL.lines.start; }
  else if (name === "win") {
    s.mode = "win"; s.you = 14; s.mira = 11; s.landed = true;
    s.bubble = ""; s.log.push("Clean landing! +3 style points.");
  } else if (name === "lose") {
    s.mode = "lose"; s.you = 9; s.mira = 13; s.landed = false; s.bubble = "";
  } else s.mode = "play";
  return s;
}

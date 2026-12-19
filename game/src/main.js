// Boot, keyboard+mouse input, fixed-step loop.
import { freshState } from "./world.js";
import { draw } from "./render.js";
import { step, spendGust, undo, say, log } from "./sim.js";
import { ensureAudio, enginePitch, blip } from "./audio.js";
import { shotState } from "./shots.js";
import { RIVAL } from "./config.js";

const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
let s = params.get("shot") ? shotState(params.get("shot")) : freshState(1, 7);
const keys = new Set(); let mouseX = null;
const input = { turn: 0, pitch: 0, throttle: 0 };

function start(diffIdx = s.diffIdx) {
  const sound = s.sound;
  s = freshState(diffIdx, 7 + diffIdx * 13);
  s.sound = sound; s.mode = "play";
  say(s, RIVAL.lines.start);
  log(s, "Takeoff! Ring 1 ahead — bank gust in the thermals.");
  ensureAudio(s.sound); blip(660, 0.2, "triangle");
}
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  keys.add(k);
  if (k === " " && spendGust(s)) blip(220, 0.35, "sawtooth", 0.05);
  if (k === "h") { s.hint = !s.hint; }
  if (k === "z" && undo(s)) blip(440, 0.15, "triangle");
  if (k === "m") { s.sound = !s.sound; ensureAudio(s.sound); }
  if (k === "p") s.paused = !s.paused;
  if (k === "r" || (k === "enter" && s.mode !== "play")) start();
  if (["1", "2", "3"].includes(k)) start(Number(k) - 1);
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - r.left) / r.width - 0.5) * 2;
  input.pitch = -((e.clientY - r.top) / r.height - 0.5) * 1.6;
});
canvas.addEventListener("click", (e) => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * 1280;
  const y = (e.clientY - r.top) / r.height * 720;
  if (s.mode === "title" && y > 540 && y < 645) return start();
  if (s.mode === "title" && y >= 646) {
    const i = Math.floor((x - 380) / 190);
    if (i >= 0 && i < 3) return start(i);
  }
  if (x > 886 && y > 620 && y < 675) { // HINT / UNDO buttons
    if (x < 1070) s.hint = !s.hint; else undo(s);
    return;
  }
  if (s.mode === "play" && spendGust(s)) blip(220, 0.35, "sawtooth", 0.05);
  if (s.mode === "win" || s.mode === "lose") start();
});

let last = performance.now(), acc = 0, lastYou = 0;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  input.turn = (keys.has("arrowright") || keys.has("d") ? 1 : 0) -
    (keys.has("arrowleft") || keys.has("a") ? 1 : 0) +
    (mouseX !== null && !keys.size ? mouseX * 0.8 : 0);
  if (keys.has("arrowup") || keys.has("w")) input.pitch = 1;
  if (keys.has("arrowdown") || keys.has("s")) input.pitch = -1;
  input.throttle = (keys.has("shift") ? 1 : 0) - (keys.has("control") ? 1 : 0);
  while (acc > 1 / 60) { step(s, input, 1 / 60); acc -= 1 / 60; }
  if (s.you !== lastYou) { lastYou = s.you; blip(880, 0.18, "sine"); }
  enginePitch(s.speed, s.sound && s.mode === "play");
  draw(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

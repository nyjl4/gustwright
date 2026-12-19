// All drawing: chase view over a valley, lit instruments, rival panel, HUD.
import { W, H, TITLE, SLOGAN, RIVAL, DIFFS, KEYS, CONTENT_LINE } from "./config.js";
import { terrainH } from "./world.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function panel(c, x, y, w, h, fill = "rgba(8,14,34,.82)") {
  rr(c, x, y, w, h, 14); c.fillStyle = fill; c.fill();
  c.strokeStyle = "rgba(140,220,255,.55)"; c.lineWidth = 2; c.stroke();
}
function text(c, s, x, y, size, color = "#fff", align = "left", weight = 800) {
  c.font = `${weight} ${size}px Arial,Helvetica,sans-serif`;
  c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = color;
  c.fillText(s, x, y);
}

export function project(s, x, y, z) {
  const dz = z - s.z; if (dz < 12) return null;
  const k = 720 / dz, horizon = 318 + s.pitch * 90;
  return { x: W / 2 + (x - s.x) * k, y: horizon - (y - s.y) * k, k, dz };
}

function sky(c, s) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b3a8f"); g.addColorStop(0.42, "#3f8fd2");
  g.addColorStop(0.55, "#ffd9a0"); g.addColorStop(0.62, "#ffb877");
  g.addColorStop(1, "#2e6b46");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // sun + clouds
  const sun = c.createRadialGradient(1020, 118, 8, 1020, 118, 150);
  sun.addColorStop(0, "rgba(255,246,200,1)"); sun.addColorStop(0.25, "rgba(255,210,120,.85)");
  sun.addColorStop(1, "rgba(255,210,120,0)");
  c.fillStyle = sun; c.fillRect(830, 0, 420, 320);
  c.fillStyle = "rgba(255,255,255,.88)";
  for (let i = 0; i < 14; i++) {
    const cx = ((i * 263 - s.z * (0.02 + i * 0.004)) % 1500 + 1500) % 1500 - 110;
    const cy = 46 + (i * 53) % 190, r = 26 + (i * 17) % 34;
    c.beginPath(); c.ellipse(cx, cy, r * 1.9, r * 0.55, 0, 0, 7); c.fill();
    c.beginPath(); c.ellipse(cx + r, cy - r * 0.3, r * 1.2, r * 0.5, 0, 0, 7); c.fill();
  }
}

function terrain(c, s) {
  const horizon = 318 + s.pitch * 90;
  // distant ridge silhouettes (recognisable mountains, snow caps)
  for (const [base, col, amp, par] of [[horizon + 6, "#5b6fae", 150, 0.05],
                                       [horizon + 26, "#3d5a4a", 105, 0.12]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, base);
    for (let x = 0; x <= W; x += 40) {
      const hgt = amp * (0.45 + 0.55 * Math.abs(Math.sin(x * 0.006 + s.z * par * 0.01 + amp)));
      c.lineTo(x, base - hgt);
      if (hgt > amp * 0.82) { c.lineTo(x + 9, base - hgt + 16); c.lineTo(x + 18, base - hgt); }
    }
    c.lineTo(W, base); c.closePath(); c.fill();
  }
  // valley floor: perspective field strips scrolling toward the pilot
  const rows = 42;
  for (let i = rows - 1; i >= 0; i--) {
    const d0 = 60 * Math.pow(1.24, i), d1 = 60 * Math.pow(1.24, i + 1);
    const y0 = horizon + 26000 / d0, y1 = horizon + 26000 / d1;
    const band = Math.floor((s.z + d0) / 420);
    c.fillStyle = band % 2 ? "#3f9e57" : "#57b368";
    c.fillRect(0, y1, W, y0 - y1 + 2);
    // field patches + river, offset by lateral position
    for (let f = -3; f <= 3; f++) {
      const fx = W / 2 + (f * 420 - s.x + ((band * 137) % 200)) * 720 / d0;
      const fw = 300 * 720 / d0;
      c.fillStyle = ["#e8c95a", "#7cc46a", "#c98f4e", "#4da35e"][(band + f + 8) % 4];
      c.globalAlpha = 0.32; c.fillRect(fx, y1, fw, y0 - y1 + 2); c.globalAlpha = 1;
    }
    const rx = W / 2 + (Math.sin((s.z + d0) * 0.0011) * 320 - s.x) * 720 / d0;
    c.fillStyle = "#57c8e8"; c.fillRect(rx - 26 * 720 / d0, y1, 52 * 720 / d0, y0 - y1 + 2);
  }
  // side ridges closing the valley
  for (const side of [-1, 1]) {
    c.fillStyle = side < 0 ? "#2f6b45" : "#35754c";
    c.beginPath(); c.moveTo(side < 0 ? 0 : W, H);
    for (let i = 0; i <= 10; i++) {
      const d = 90 * Math.pow(1.45, i);
      const px = W / 2 + side * (760 - s.x * 0.4) * 720 / d;
      const py = horizon + 26000 / d - terrainH(side * 800, s.z + d) * 720 / d;
      c.lineTo(clamp(px, -80, W + 80), py);
    }
    c.lineTo(side < 0 ? 0 : W, horizon); c.closePath(); c.fill();
  }
}

function ring(c, s, r, isNext) {
  const p = project(s, r.x, r.y, r.z); if (!p || p.dz > 4200) return;
  const rad = r.r * p.k;
  c.save(); c.translate(p.x, p.y);
  c.lineWidth = Math.max(3, 13 * p.k);
  c.strokeStyle = r.taken === "you" ? "#37e08b" : r.taken === "mira" ? "#ff5470"
    : isNext ? "#ffd23f" : "rgba(255,210,63,.55)";
  c.shadowColor = c.strokeStyle; c.shadowBlur = isNext ? 26 : 8;
  c.beginPath(); c.ellipse(0, 0, rad, rad * 0.92, 0, 0, 7); c.stroke();
  c.shadowBlur = 0; c.lineWidth = Math.max(2, 4 * p.k); c.strokeStyle = "#fff7d6";
  c.beginPath(); c.ellipse(0, 0, rad * 0.86, rad * 0.79, 0, 0, 7); c.stroke();
  if (isNext && rad > 26) text(c, "NEXT RING", 0, -rad - 20, 24, "#ffd23f", "center");
  c.restore();
}

function thermal(c, s, t) {
  const p = project(s, t.x, 240, t.z); if (!p || p.dz > 3600) return;
  c.save(); c.translate(p.x, p.y);
  c.strokeStyle = "rgba(140,240,255,.75)"; c.lineWidth = Math.max(2, 5 * p.k);
  for (let i = 0; i < 3; i++) {
    const yy = ((s.t * 90 + i * 90) % 270) - 135;
    c.beginPath(); c.ellipse(0, yy * p.k, t.r * p.k * (1 - Math.abs(yy) / 340),
      20 * p.k, 0, 0, 7); c.stroke();
  }
  if (p.dz < 1600) text(c, "THERMAL +GUST", 0, -190 * p.k, 21, "#aef3ff", "center");
  c.restore();
}

function storm(c, s, st) {
  const p = project(s, st.x, 380, st.z); if (!p || p.dz > 4000) return;
  c.save(); c.translate(p.x, p.y);
  c.fillStyle = "rgba(38,42,72,.92)";
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.ellipse((i - 3) * 46 * p.k, Math.sin(i * 2.1) * 22 * p.k,
      74 * p.k, 44 * p.k, 0, 0, 7); c.fill();
  }
  c.strokeStyle = "#ffe95a"; c.lineWidth = Math.max(2, 5 * p.k);
  c.beginPath(); const lx = 10 * p.k;
  c.moveTo(lx, 30 * p.k); c.lineTo(lx - 16 * p.k, 95 * p.k);
  c.lineTo(lx + 4 * p.k, 95 * p.k); c.lineTo(lx - 12 * p.k, 165 * p.k); c.stroke();
  if (p.dz < 1800) text(c, "STORM CELL", 0, -86 * p.k, 22, "#ffe95a", "center");
  c.restore();
}

function runway(c, s) {
  const z0 = s.course.runwayZ;
  const a = project(s, -70, 0, z0), b = project(s, 70, 0, z0);
  const d = project(s, 70, 0, z0 + 1500), e = project(s, -70, 0, z0 + 1500);
  if (!a || !b) return;
  const far = d && e ? [e, d] : [{ x: W / 2 - 14, y: 330 }, { x: W / 2 + 14, y: 330 }];
  c.fillStyle = "#333a4d"; c.beginPath();
  c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(far[1].x, far[1].y);
  c.lineTo(far[0].x, far[0].y); c.closePath(); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const p = project(s, 0, 0, z0 + i * 240), q = project(s, 0, 0, z0 + i * 240 + 110);
    if (p && q) { c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
  }
  const t = project(s, 0, 60, z0);
  if (t && t.dz < 3000) text(c, "RUNWAY — LAND TO FINISH", t.x, t.y, 26, "#ffffff", "center");
}

function plane(c, s) {
  const cx = W / 2, cy = 545 + Math.sin(s.t * 2.2) * 5;
  c.save(); c.translate(cx, cy); c.rotate(s.bank * 0.55);
  // slipstream ribbons when gust is spent
  if (s.flash > 0) {
    c.strokeStyle = "rgba(160,245,255,.9)"; c.lineWidth = 7;
    for (const side of [-1, 1]) {
      c.beginPath(); c.moveTo(side * 190, 6);
      c.quadraticCurveTo(side * 280, 60, side * 330, 150); c.stroke();
    }
  }
  // wings
  const wing = c.createLinearGradient(-260, 0, 260, 0);
  wing.addColorStop(0, "#e8452c"); wing.addColorStop(0.5, "#ff7a3c");
  wing.addColorStop(1, "#e8452c");
  c.fillStyle = wing;
  c.beginPath(); c.moveTo(-268, 34); c.lineTo(-40, -6); c.lineTo(40, -6);
  c.lineTo(268, 34); c.lineTo(238, 58); c.lineTo(-238, 58); c.closePath(); c.fill();
  c.fillStyle = "#fff3d6";
  c.fillRect(-268, 30, 52, 14); c.fillRect(216, 30, 52, 14);
  // fuselage + tail
  const body = c.createLinearGradient(0, -90, 0, 90);
  body.addColorStop(0, "#ffe9c9"); body.addColorStop(0.55, "#f4a950");
  body.addColorStop(1, "#c95d27");
  c.fillStyle = body;
  c.beginPath(); c.ellipse(0, 6, 47, 96, 0, 0, 7); c.fill();
  c.fillStyle = "#d63c2a";
  c.beginPath(); c.moveTo(-88, 84); c.lineTo(0, 58); c.lineTo(88, 84);
  c.lineTo(70, 104); c.lineTo(-70, 104); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0, 44); c.lineTo(16, 108); c.lineTo(-16, 108);
  c.closePath(); c.fillStyle = "#b02a1e"; c.fill();
  // canopy with pilot + lit instrument glow
  c.fillStyle = "#173a5e"; c.beginPath(); c.ellipse(0, -26, 30, 44, 0, 0, 7); c.fill();
  c.fillStyle = "#8fd8ff"; c.beginPath(); c.ellipse(-9, -42, 13, 22, -0.4, 0, 7); c.fill();
  c.fillStyle = "#f2c094"; c.beginPath(); c.arc(0, -18, 13, 0, 7); c.fill();
  c.fillStyle = "#5a3418"; c.beginPath(); c.arc(0, -24, 13, Math.PI, 0); c.fill();
  for (let i = 0; i < 5; i++) {
    c.fillStyle = ["#37e08b", "#ffd23f", "#37e08b", "#ff5470", "#57c8e8"][i];
    c.shadowColor = c.fillStyle; c.shadowBlur = 9;
    c.beginPath(); c.arc(-24 + i * 12, 22, 4, 0, 7); c.fill();
  }
  c.shadowBlur = 0;
  // spinning prop arc ahead
  c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 6;
  c.beginPath(); c.ellipse(0, -96, 62, 13, 0, 0, 7); c.stroke();
  c.restore();
}

function avatar(c, x, y, r) {
  c.save(); c.translate(x, y);
  c.fillStyle = "#ffd9c2"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.fillStyle = "#26355e"; c.beginPath(); c.arc(0, -r * 0.28, r, Math.PI, 0); c.fill();
  c.fillStyle = RIVAL.color; c.fillRect(-r, -r * 0.34, r * 2, r * 0.22);
  c.fillStyle = "#12233f";
  rr(c, -r * 0.78, -r * 0.22, r * 0.66, r * 0.42, r * 0.18); c.fill();
  rr(c, r * 0.12, -r * 0.22, r * 0.66, r * 0.42, r * 0.18); c.fill();
  c.fillStyle = "#9fe8ff";
  rr(c, -r * 0.68, -r * 0.14, r * 0.3, r * 0.16, 4); c.fill();
  rr(c, r * 0.22, -r * 0.14, r * 0.3, r * 0.16, 4); c.fill();
  c.strokeStyle = "#a34a3a"; c.lineWidth = Math.max(2, r * 0.08);
  c.beginPath(); c.arc(0, r * 0.34, r * 0.34, 0.25, Math.PI - 0.25); c.stroke();
  c.fillStyle = "#ff5470"; c.beginPath();
  c.moveTo(-r * 0.7, r * 0.95); c.lineTo(r * 0.2, r * 0.72);
  c.lineTo(r * 1.15, r * 1.25); c.lineTo(r * 0.1, r * 1.3); c.closePath(); c.fill();
  c.restore();
}

function gauge(c, x, y, r, frac, label, color) {
  c.fillStyle = "#0d1830"; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = "#8cdcff"; c.lineWidth = 2; c.stroke();
  c.strokeStyle = color; c.lineWidth = 5;
  c.beginPath(); c.arc(x, y, r - 6, Math.PI * 0.75,
    Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5); c.stroke();
  text(c, label, x, y + r + 13, 15, "#cfefff", "center");
}

function hud(c, s) {
  // top score duel — deliberately close
  panel(c, 390, 14, 500, 66);
  text(c, `YOU  ${s.you}`, 470, 48, 40, "#37e08b", "center");
  text(c, "—", 640, 48, 36, "#fff", "center");
  text(c, `${s.mira}  MIRA`, 812, 48, 40, "#ff7d95", "center");
  text(c, `RING ${Math.min(s.ringIdx + 1, s.course.rings.length)}/${s.course.rings.length}`,
    640, 96, 22, "#ffd23f", "center");
  // big flight numbers, left
  panel(c, 16, 14, 238, 196);
  const rows = [["ALT", `${Math.round(s.y * 3)} m`], ["SPD", `${Math.round(s.speed)} kt`],
    ["HDG", `${String(Math.round(s.heading) % 360).padStart(3, "0")}°`]];
  rows.forEach(([k, v], i) => {
    text(c, k, 36, 52 + i * 58, 24, "#8cdcff");
    text(c, v, 238, 52 + i * 58, 40, "#ffffff", "right");
  });
  // rival intent panel, right
  panel(c, 946, 14, 318, 232);
  avatar(c, 1002, 66, 38);
  text(c, RIVAL.name, 1056, 48, 27, "#ff7d95");
  text(c, RIVAL.callsign + " · RIVAL PILOT", 1056, 78, 17, "#cfefff");
  const intent = [["INTENDS", s.intent], ["READS YOU", s.reads], ["COUNTER", s.counter]];
  intent.forEach(([k, v], i) => {
    text(c, k, 966, 128 + i * 40, 17, "#ffd23f");
    text(c, v, 966, 148 + i * 40, 17, "#ffffff");
  });
  if (s.bubble) {
    panel(c, 548, 150, 330, 74, "rgba(255,255,255,.94)");
    c.fillStyle = "#fff"; c.beginPath();
    c.moveTo(878, 196); c.lineTo(940, 196); c.lineTo(880, 222); c.fill();
    wrap(c, `“${s.bubble}”`, 564, 176, 300, 21, "#16233f");
  }
  // bottom-left: gust bank + hull/fuel + lit gauges
  panel(c, 16, 492, 330, 176);
  text(c, "GUST BANK  [SPACE]", 36, 522, 22, "#aef3ff");
  rr(c, 36, 540, 290, 26, 8); c.fillStyle = "#12233f"; c.fill();
  rr(c, 36, 540, 290 * clamp(s.gust / 100, 0, 1), 26, 8);
  c.fillStyle = s.gust > 25 ? "#37e0c8" : "#ff5470"; c.fill();
  text(c, `${Math.round(s.gust)}`, 326, 553, 24, "#fff", "right");
  gauge(c, 84, 616, 30, s.hull / 100, "HULL", "#37e08b");
  gauge(c, 176, 616, 30, s.fuel / 100, "FUEL", "#ffd23f");
  gauge(c, 268, 616, 30, s.throttle, "THR", "#ff7a3c");
  // bottom-right: flight log, settlement preview, hint/undo
  panel(c, 886, 430, 378, 238);
  text(c, "FLIGHT LOG", 906, 456, 21, "#8cdcff");
  s.log.slice(-4).forEach((l, i) => wrap(c, "• " + l, 906, 484 + i * 34, 340, 18, "#eaf6ff"));
  const margin = s.you - s.mira;
  text(c, `IF IT ENDED NOW: ${margin > 0 ? "YOU WIN" : margin < 0 ? "MIRA WINS" : "DEAD HEAT"} ${s.you}–${s.mira}`,
    906, 614, 20, margin >= 0 ? "#37e08b" : "#ff7d95");
  for (const [x, label, on] of [[906, "HINT [H]", s.hint], [1076, "UNDO [Z]", true]]) {
    rr(c, x, 630, 158, 30, 9);
    c.fillStyle = on && label.startsWith("HINT") ? "#ffd23f" : "#1d3a66"; c.fill();
    text(c, label, x + 79, 646, 19, on && label.startsWith("HINT") ? "#16233f" : "#fff", "center");
  }
  if (s.combo > 1) text(c, `COMBO ×${s.combo}`, 640, 150, 38, "#ffd23f", "center");
  if (s.paused) text(c, "PAUSED [P]", 640, 330, 54, "#fff", "center");
  // footer strip: controls + quantified content
  c.fillStyle = "rgba(5,10,26,.88)"; c.fillRect(0, H - 34, W, 34);
  text(c, "←→ bank · SPACE gust · H hint · Z undo · M sound " +
    (s.sound ? "ON" : "OFF") + " · " + CONTENT_LINE, 640, H - 17, 16, "#cfefff", "center", 700);
}

function wrap(c, s, x, y, maxW, size, color) {
  c.font = `700 ${size}px Arial`; c.textAlign = "left"; c.textBaseline = "middle";
  const words = s.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (c.measureText(line + w).width > maxW && line) {
      c.fillStyle = color; c.fillText(line, x, yy); yy += size + 5; line = "";
    }
    line += w + " ";
  }
  c.fillStyle = color; c.fillText(line.trim(), x, yy);
}

function poster(c, s, won) {
  c.fillStyle = "rgba(6,10,30,.62)"; c.fillRect(0, 0, W, H);
  panel(c, 290, 120, 700, 430, "rgba(10,18,44,.94)");
  avatar(c, 640, 232, 62);
  text(c, won ? "SKY STOLEN — YOU WIN" : "MIRA KEEPS THE SKY", 640, 348, 52,
    won ? "#37e08b" : "#ff7d95", "center");
  text(c, `FINAL  YOU ${s.you} — ${s.mira} MIRA`, 640, 404, 40, "#fff", "center");
  wrap(c, `“${won ? RIVAL.lines.lose : RIVAL.lines.win}” — ${RIVAL.name}`,
    390, 452, 500, 24, "#ffd9a0");
  text(c, `Best combo ×${s.bestCombo} · Hull ${Math.round(s.hull)}% · ` +
    (s.landed ? "Landed clean" : "No landing"), 640, 502, 22, "#cfefff", "center");
  rr(c, 490, 524, 300, 0, 0);
  text(c, "PRESS R TO FLY AGAIN", 640, 528, 26, "#ffd23f", "center");
}

function cover(c, s) {
  c.fillStyle = "rgba(6,10,30,.34)"; c.fillRect(0, 0, W, H);
  text(c, TITLE, 640, 128, 104, "#ffffff", "center", 900);
  text(c, SLOGAN, 640, 196, 38, "#ffd23f", "center", 900);
  text(c, "Dive through thermals to bank GUST — spend it to thread rings Mira is about to steal.",
    640, 240, 25, "#eaf6ff", "center", 700);
  // start + difficulty big buttons
  rr(c, 470, 560, 340, 72, 16); c.fillStyle = "#37e08b"; c.fill();
  text(c, "▶  TAKE OFF", 640, 597, 40, "#0a2417", "center", 900);
  DIFFS.forEach((d, i) => {
    const x = 380 + i * 190;
    rr(c, x, 646, 170, 40, 10);
    c.fillStyle = i === s.diffIdx ? "#ffd23f" : "rgba(20,40,80,.9)"; c.fill();
    text(c, `${d.key} ${d.name}`, x + 85, 667, 22,
      i === s.diffIdx ? "#16233f" : "#fff", "center");
  });
}

export function draw(c, s) {
  c.save();
  if (s.shake > 0) c.translate((Math.sin(s.t * 61) * s.shake), Math.cos(s.t * 53) * s.shake);
  sky(c, s); terrain(c, s);
  const items = [];
  s.course.thermals.forEach(t => items.push([t.z, () => thermal(c, s, t)]));
  s.course.storms.forEach(st => items.push([st.z, () => storm(c, s, st)]));
  s.course.rings.forEach((r, i) => items.push([r.z, () => ring(c, s, r, i === s.ringIdx)]));
  items.sort((a, b) => b[0] - a[0]).forEach(([, fn]) => fn());
  runway(c, s);
  if (s.hint && s.mode === "play") {
    const r = s.course.rings[s.ringIdx];
    if (r) { const p = project(s, r.x, r.y, r.z);
      if (p) { c.strokeStyle = "rgba(255,210,63,.85)"; c.lineWidth = 4;
        c.setLineDash([14, 12]); c.beginPath();
        c.moveTo(640, 500); c.lineTo(p.x, p.y); c.stroke(); c.setLineDash([]); } }
  }
  plane(c, s);
  c.restore();
  if (s.mode === "title") { cover(c, s); c.fillStyle="rgba(5,10,26,.88)"; c.fillRect(0,H-34,W,34); text(c, CONTENT_LINE, 640, H-17, 18, "#cfefff", "center", 700); }
  else if (s.mode === "win" || s.mode === "lose") { hud(c, s); poster(c, s, s.mode === "win"); }
  else hud(c, s);
}
export { KEYS };

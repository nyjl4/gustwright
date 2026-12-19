// GUSTWRIGHT — original flight duel. Core device, one sentence:
// Dive through rising thermals to BANK GUST, then spend that gust to
// thread the ring your rival pilot is about to steal.
export const W = 1280, H = 720;
export const TITLE = "GUSTWRIGHT";
export const SLOGAN = "BANK THE WIND. STEAL THE RING.";
export const RIVAL = {
  name: "MIRA VANE", callsign: "KESTREL-9", color: "#ff5470",
  lines: {
    start: "Twelve rings, one sky. Try to keep up, Gustwright.",
    steal: "That ring had your name on it. Had.",
    behind: "Cute. Now watch a real line through the thermals.",
    ahead: "You're banking gust like you mean it. Noted.",
    win: "Sky's mine today. Land safe — rematch at dawn.",
    lose: "You stole my sky fair and square. Dawn. Rematch.",
    storm: "Storm cell ahead. Your move, hero.",
  },
};
export const DIFFS = [
  { key: "1", name: "BREEZE", rivalRate: 0.010, wind: 0.4, rings: 10 },
  { key: "2", name: "GALE", rivalRate: 0.016, wind: 0.8, rings: 12 },
  { key: "3", name: "TEMPEST", rivalRate: 0.023, wind: 1.3, rings: 14 },
];
export const KEYS = [
  ["← → / A D / Mouse", "bank & turn"], ["↑ ↓ / W S", "climb / dive"],
  ["Shift / Ctrl", "throttle up / down"], ["SPACE", "spend GUST burst"],
  ["H", "hint line"], ["Z", "undo (rewind 3s)"], ["M", "sound on/off"],
  ["P", "pause"], ["R", "restart"], ["1 2 3", "difficulty"],
];
export const CONTENT_LINE =
  "12 RINGS · 3 COURSES · 9 THERMALS · 4 STORM CELLS · 1 RIVAL PILOT · 3 DIFFICULTIES · LANDING FINALE";

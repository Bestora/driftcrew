import { skyFrame } from "./space.js";
const ink = "#070f26",
  steel = "#3e5073",
  white = "#fffae5",
  ice = "#9db9ca",
  orange = "#fa6c3e",
  rust = "#a73547",
  yellow = "#ffc661",
  blue = "#6bf5ff";
export function draw(s, t) {
  skyFrame(s, t);
  const el = document.querySelector("#ship");
  if (!el) return;
  const model = s.run?.ship ?? Number(localStorage.ship || 0);
  const orange = ["#fa6c3e", "#ff556f", "#54dfd6", "#ffbc49", "#b69aff"][model];
  const c = el.getContext("2d");
  c.clearRect(0, 0, 320, 154);
  c.save();
  c.translate(173, 78 + Math.round(Math.sin(t / 650) * 3));
  function box(x, y, w, h, k) {
    c.fillStyle = k;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function plate(x, y, w, h, k, r = 4) {
    for (let j = 0; j < h; j++) {
      const d = Math.max(0, r - Math.min(j, h - 1 - j));
      box(x + d, y + j, w - 2 * d, 1, k);
    }
  }
  function hull(x, y, w, h, k, shade, r = 5) {
    plate(x, y, w, h, ink, r);
    plate(x + 2, y + 2, w - 4, h - 4, shade, r - 1);
    plate(x + 2, y + 2, w - 4, h - 8, k, r - 1);
    box(x + r + 1, y + 2, w - 2 * r - 2, 2, "#ffffff6b");
  }
  function flames(x, y, size) {
    const g = c.createRadialGradient(x, y, 0, x, y, 40);
    g.addColorStop(0, "#52dfffad");
    g.addColorStop(1, "#4966ff00");
    box(x - 40, y - 40, 80, 80, g);
    for (let i = -size; i <= size; i++) {
      const l = Math.round(
        (size + 1 - Math.abs(i)) * (5 + 0.5 * Math.sin(t / 65 + i)) +
          4 * Math.sin(i * 12 + t / 54) +
          5,
      );
      box(x - l, y + i, l, 1, "#3662ed");
      box(x - l * 0.72, y + i, Math.ceil(l * 0.75), 1, "#0ebbe9");
      if (Math.abs(i) < size - 1)
        box(x - l * 0.54, y + i, Math.floor(l * 0.6), 1, blue);
      if (Math.abs(i) < size - 3)
        box(x - l * 0.4, y + i, Math.floor(l * 0.5), 1, "#ffffee");
    }
    for (let i = 0; i < 12; i++)
      box(x - ((t / 9 + i * 23) % 74), y + ((i * 13) % 19) - 9, 4, 1, blue);
  }
  for (let j of [-1, 1]) {
    c.save();
    c.scale(1, j);
    for (let n = 0; n < 34; n++) {
      const x = Math.floor(n * 1.05);
      box(-29 - x, 18 + n, 68 - n * 1.65, 1, ink);
      if (n < 31)
        box(
          -26 - x,
          18 + n,
          61 - n * 1.6,
          1,
          n > 23 ? orange : n > 17 ? white : ice,
        );
    }
    box(-59, 40, 9, 5, orange);
    box(-49, 40, 3, 7, rust);
    c.restore();
  }
  for (let y of [-30, 30]) {
    flames(-82, y, 8);
    hull(-83, y - 10, 23, 21, steel, "#1c2946");
    box(-81, y - 6, 3, 13, blue);
    hull(-75, y - 14, 58, 29, orange, rust, 7);
    box(-65, y - 11, 6, 19, white);
    box(-56, y - 11, 2, 19, yellow);
    for (let i = 0; i < 4; i++) {
      box(-49 + i * 6, y - 5, 4, 9, ink);
      box(-49 + i * 6, y - 5, 4, 2, steel);
    }
    box(-30, y + 7, 7, 2, yellow);
  }
  flames(-76, 0, 10);
  hull(-78, -15, 28, 30, steel, ink);
  box(-75, -11, 4, 21, blue);
  hull(-67, -24, 133, 50, ice, steel, 10);
  hull(-60, -26, 112, 46, white, ice, 9);
  hull(-67, -18, 20, 37, orange, rust);
  for (let y = -10; y < 13; y += 6) box(-63, y, 9, 3, ink);
  hull(-40, -39, 70, 20, white, steel, 7);
  box(-32, -32, 45, 5, ink);
  box(-30, -31, 39, 2, blue);
  box(6, -51, 2, 14, ice);
  box(5, -53, 4, 4, Math.sin(t / 200) > 0 ? yellow : orange);
  box(-15, -45, 15, 7, steel);
  box(-13, -45, 11, 3, white);
  for (let x of [-44, -18, 8]) {
    hull(x, -16, 25, 29, steel, ink, 5);
    plate(x + 3, -12, 19, 17, ink, 3);
    plate(x + 5, -10, 15, 12, "#18759c", 2);
    box(x + 6, -10, 13, 4, blue);
    box(x + 8, -10, 4, 7, "#deffff");
    box(x + 5, 6, 3, 2, yellow);
    box(x + 10, 6, 8, 2, ice);
  }
  for (let j = 0; j < 12; j++) {
    const top = -22 + j * 2;
    box(36 + j * 4, top, 9, 46 - j * 3, ink);
    box(36 + j * 4, top + 2, 7, 41 - j * 3, j < 9 ? white : orange);
    box(36 + j * 4, 15 - j, 7, 5, ice);
  }
  for (let j = 0; j < 8; j++) {
    box(37 + j * 4, -16 + j * 2, 5, 20 - j * 2, ink);
    box(
      39 + j * 4,
      -13 + j * 2,
      4,
      14 - j * 2,
      j === 2 ? "#e7fcff" : j > 4 ? "#3eaace" : blue,
    );
  }
  box(37, 6, 35, 5, orange);
  box(40, 11, 14, 2, rust);
  hull(-28, 18, 51, 17, orange, rust);
  for (let j = 0; j < 5; j++) box(-19 + 7 * j, 22, 4, 5, ink);
  if (model === 1)
    for (const y of [-31, 28]) {
      hull(-8, y - 5, 85, 11, steel, ink);
      box(76, y - 3, 6, 6, orange);
    }
  if (model === 2) {
    box(0, -50, 3, 28, ice);
    plate(-12, -54, 28, 10, orange);
    box(0, -59, 3, 5, yellow);
  }
  if (model === 3)
    for (const y of [-49, 25])
      for (const x of [-55, -25, 5]) hull(x, y, 30, 25, orange, rust);
  if (model === 4)
    for (let i = 0; i < 32; i++)
      box(
        100 * Math.sin(i + t / 3500),
        58 * Math.cos(i + t / 3500),
        3,
        3,
        orange,
      );
  for (const m of s.mods) {
    const x = ((m.slot % 5) - 2) * 32,
      y = (Math.floor(m.slot / 5) - 1) * 39;
    hull(x - 14, y - 14, 28, 28, white, steel);
    plate(x - 10, y - 10, 20, 19, ink);
    c.fillStyle = [yellow, orange, blue, "#a98aff"][m.type % 4];
    c.font = "bold 14px monospace";
    c.fillText(
      [
        "»",
        "+",
        "X",
        "O",
        "⚛",
        "✚",
        "◈",
        "♧",
        "⇄",
        "♻",
        "⚗",
        "☾",
        "▣",
        "◌",
        "✹",
        "⇥",
      ][m.type],
      x - 5,
      y + 5,
    );
  }
  for (const i of s.broken) {
    let x = ((i % 5) - 2) * 32,
      y = (Math.floor(i / 5) - 1) * 39;
    for (let j = 0; j < 9; j++)
      box(
        x + Math.sin(j + t / 120) * 7,
        y - ((t / 31 + j * 4) % 30),
        5,
        6,
        j % 2 ? orange : yellow,
      );
  }
  c.restore();
}

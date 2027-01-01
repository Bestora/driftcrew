import { rooms, at, center } from "./walk.js";
const palette = [
  "#ff995d",
  "#56f2ce",
  "#c3a3ff",
  "#ffdb71",
  "#ff889e",
  "#8fc4ff",
  "#dcfb8b",
  "#ee80ed",
];
const white = "#e5f4fb",
  navy = "#0a1023",
  metal = "#536582",
  dark = "#202b45",
  ice = "#99afc9";
const views = new Map();
export function deck(canvas, s, id, name, t) {
  const c = canvas.getContext("2d"),
    all = rooms(s);
  const left = Math.min(...all.map((i) => center(i).x)) - 108,
    right = Math.max(...all.map((i) => center(i).x)) + 108;
  const w = right - left;
  if (canvas.width !== w * 2) canvas.width = w * 2;
  canvas.height = 808;
  canvas.onclick = (e) => {
    const b = canvas.getBoundingClientRect();
    const slot = at(s, {
      x: ((e.clientX - b.left) * w) / b.width + left,
      y: ((e.clientY - b.top) * 404) / b.height - 202,
    });
    if (slot >= 0)
      canvas.dispatchEvent(
        new CustomEvent("travel", { bubbles: true, detail: slot }),
      );
  };
  c.scale(2, 2);
  c.translate(-left, 202);
  function box(x, y, w, h, k) {
    c.fillStyle = k;
    c.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function panel(x, y, w, h, k, r = 5) {
    box(x + r, y, w - 2 * r, h, k);
    box(x, y + r, w, h - 2 * r, k);
    for (let z = 1; z < r; z++)
      box(x + r - z, y + z, w - 2 * (r - z), h - 2 * z, k);
  }
  function text(str, x, y, size, color) {
    c.textAlign = "center";
    c.font = "bold " + size + "px body, sans-serif";
    c.lineWidth = 3;
    c.strokeStyle = navy;
    c.strokeText(str, x, y);
    c.fillStyle = color;
    c.fillText(str, x, y);
  }
  function glow(x, y, r, col) {
    const g = c.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, col + "88");
    g.addColorStop(1, col + "00");
    box(x - r, y - r, r * 2, r * 2, g);
  }
  for (const i of all) {
    const { x, y } = center(i);
    c.save();
    c.translate(x, y);
    if (i === 6 && !all.includes(5))
      for (const j of [-28, 22]) {
        panel(-82, j - 8, 20, 20, metal);
        for (let a = -6; a < 7; a++) {
          const len =
            23 - Math.abs(a) * 2 + Math.round(Math.sin(t / 50 + a) * 3);
          box(-82 - len, j + a + 1, len, 1, "#379bfe");
          box(
            -83 - Math.floor(len * 0.6),
            j + a + 1,
            Math.floor(len * 0.6),
            1,
            "#94fff5",
          );
        }
      }
    if (i === 8 && !all.includes(9)) {
      panel(55, -33, 28, 66, metal, 12);
      panel(56, -29, 24, 58, "#6be8f9", 10);
      for (let j of [-15, 10]) box(67, j, 15, 4, navy);
    }
    const alarm = s.broken.includes(i);
    const col = alarm
      ? "#ff634a"
      : {
          2: "#ffac54",
          6: "#ff777e",
          7: "#a996ff",
          8: "#64e5ff",
          12: "#51edb2",
        }[i] || "#ebce7d";
    panel(-73, -58, 146, 119, navy, 14);
    panel(-70, -56, 140, 113, metal, 13);
    panel(-70, -56, 140, 106, ice, 13);
    panel(-66, -52, 132, 101, dark, 11);
    panel(-63, -40, 126, 86, navy, 9);
    panel(-60, -37, 120, 80, "#364661", 7);
    for (let a = -4; a < 4; a++)
      for (let b = -2; b < 3; b++) {
        box(a * 14, b * 14 - 4, 13, 13, (a + b) % 2 ? "#405270" : "#3e4e6a");
        box(a * 14, b * 14 - 4, 12, 1, "#51617c");
      }
    for (let j of [-1, 1]) {
      box(j * 43 - 11, -49, 22, 6, navy);
      box(j * 43 - 9, -48, 18, 3, col);
      box(j * 37 - 10, 46, 20, 3, col);
      for (let a = 0; a < 4; a++) box(j * 65 - 2, -14 + a * 8, 5, 4, metal);
    }
    box(-28, -53, 56, 13, navy);
    if (!all.includes(i - 5)) text(name(i).toUpperCase(), 0, -43, 8, col);
    box(-44, 32, 88, 2, col + "77");
    for (let a of [-1, 1]) {
      panel(a * 45 - 10, -36, 20, 18, navy, 3);
      panel(a * 45 - 8, -34, 16, 13, metal, 2);
      box(a * 45 - 6, -32, 12, 7, "#10213b");
      for (let j = 0; j < 4; j++)
        box(
          a * 45 - 5 + j * 3,
          -30,
          2,
          Math.round(2 + 2 * Math.sin(t / 150 + j)),
          col,
        );
      box(a * 45 - 6, -23, 8, 1, white);
    }
    if (i === 2) {
      for (let j of [-16, 0, 16]) {
        panel(j - 7, -39, 14, 24, navy, 3);
        box(j - 4, -35, 8, 15, "#974d39");
        box(j - 4, -30, 8, 10, col);
        box(j - 2, -32, 3, 10, white);
      }
    } else if (i === 12) {
      panel(-21, -37, 42, 19, white);
      box(-4, -37, 8, 18, "#299773");
      box(-10, -31, 20, 6, "#299773");
      for (let j of [-1, 1]) {
        box(j * 46 - 9, 18, 18, 12, ice);
        box(j * 46 - 8, 20, 16, 7, white);
      }
    } else if (i === 6) {
      for (let j of [-1, 1]) {
        panel(j * 16 - 7, -37, 14, 20, navy, 3);
        for (let z = 0; z < 3; z++) box(j * 16 - 5, -34 + z * 5, 10, 3, col);
      }
      box(-5, -33, 10, 12, metal);
    } else {
      panel(-23, -38, 46, 21, navy);
      panel(-20, -35, 40, 13, "#12506b");
      for (let a = -16; a < 17; a++)
        box(a, -29 + Math.sin(t / 240 + a / 3) * 3, 1, 2, col);
    }
    glow(0, -29, 26, col);
    if (i === 7) {
      for (let j of [-1, 1]) {
        panel(j * 41 - 10, 16, 20, 15, navy);
        box(j * 41 - 6, 19, 12, 6, col);
      }
    }
    if (alarm) {
      glow(0, 0, 64, "#ff4321");
      text("⚠", 35, 18, 20, col);
      for (let j = 0; j < 10; j++)
        box(
          25 + Math.sin(j * 31 + t / 160) * 12,
          -22 - ((t / 30 + j * 4) % 28),
          4,
          5,
          j % 2 ? "#ffd66b" : col,
        );
    }
    if (at(s, s.crew[id]) === i) {
      box(-19, 51, 38, 3, "#fff9b0");
    }
    c.restore();
  }
  for (const i of all) {
    const { x, y } = center(i);
    for (let dir of [1, 5]) {
      if (!all.includes(i + dir) || (dir === 1 && i % 5 === 4)) continue;
      c.save();
      c.translate(x, y);
      if (dir === 5) c.rotate(Math.PI / 2);
      const a = dir === 5 ? 34 : 51,
        len = dir === 5 ? 58 : 62;
      for (let [n, color] of [
        [24, navy],
        [21, ice],
        [18, dark],
        [15, metal],
      ])
        box(a, -n, len, 2 * n, color);
      for (let j = 2; j < len; j += 7) box(a + j, -15, 2, 30, "#354159");
      for (let j of [-1, 1]) box(a + 3, j * 16, len - 6, 2, "#88f5fd");
      c.restore();
    }
  }
  for (const i of all) {
    const { x, y } = center(i);
    if (all.includes(i - 5))
      text(name(i).toUpperCase(), x - 43, y - 43, 7, white);
  }
  for (const [j, end] of s.rocks.entries()) {
    const x = right - 35 - (7 - end + s.time) * 15,
      y = -160 + (7 - end + s.time) * 17 - (j % 2) * 37;
    glow(x, y, 28, "#ff5537");
    for (let a = 0; a < 6; a++)
      box(
        x + 2 + a * 3,
        y - 6 - a * 3,
        9 - a,
        8 - a,
        a < 3 ? "#ff8b38" : "#dc443e",
      );
    panel(x - 11, y - 10, 22, 22, "#ffb866", 6);
    panel(x - 11, y - 8, 20, 20, "#a24c54", 5);
    panel(x - 9, y - 4, 9, 10, "#4e324d", 3);
    box(x + 2, y, 4, 4, "#613344");
  }
  if (s.hit > s.time) box(left, -202, w, 404, "#ff55352a");
  if (s.flash?.k === 1 && s.flash.end > s.time) {
    c.strokeStyle = "#ff9473";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-168, -58);
    c.lineTo(right - 76, -123);
    c.stroke();
  }
  for (const [k, p] of Object.entries(s.crew)) {
    if (!Number.isFinite(p.x)) continue;
    const col = palette[Object.keys(s.crew).indexOf(k) % 8];
    const v = views.get(k) || { x: p.x, y: p.y };
    v.x += (p.x - v.x) * 0.32;
    v.y += (p.y - v.y) * 0.32;
    views.set(k, v);
    c.save();
    c.translate(Math.round(v.x), Math.round(v.y));
    sprite(c, p, col, k === id, t, box, panel, text);
    c.restore();
  }
}

function sprite(c, p, col, mine, t, box, panel, text) {
  const stride = p.walking ? Math.round(Math.sin(t / 72) * 3) : 0;
  panel(-12, 6, 24, 6, "#0b112799", 2);
  if (mine) {
    box(-4, -33, 9, 2, "#ffeb82");
    box(-2, -31, 5, 2, "#ffeb82");
    box(0, -29, 1, 1, "#ffeb82");
  }
  if (p.name)
    text(p.name.slice(0, 12), 0, mine ? -36 : -30, 9, mine ? "#ffeb82" : white);
  c.scale(p.face || 1, 1);
  for (let j of [-1, 1]) {
    box(5 * j - 3, 3 + j * stride, 7, 7, navy);
    box(5 * j - 2, 4 + j * stride, 5, 3, col);
  }
  c.translate(0, (-Math.abs(stride) / 2) | 0);
  panel(-9, -7, 18, 13, navy, 3);
  box(-7, -6, 14, 10, col);
  box(-5, 0, 10, 3, dark);
  if (p.gear === 5)
    for (let a of [-1, 1]) {
      box(a * 13 - 4, -9, 8, 7, white);
      box(a * 12 - 3, -3, 6, 5, ice);
    }
  for (let a of [-1, 1]) {
    box(a * 9 - 2, -5 - a * stride, 5, 8, navy);
    box(a * 9 - 1, -4 - a * stride, 3, 5, col);
    if (p.skin === 1) {
      box(a * 6 - 3, -26, 6, 13, navy);
      box(a * 6 - 2, -25, 4, 11, col);
    }
    if (p.skin === 2) {
      panel(a * 6 - 4, -21, 8, 8, "#9fef76", 2);
      box(a * 6 - 1, -20, 3, 4, navy);
    }
    if (p.skin === 3) {
      box(-10, -19, 20, 6, metal);
      box(-5, -21, 10, 3, col);
    }
    if (!p.skin || p.skin === 4) {
      box(a * 7 - 3, -20, 6, 9, navy);
      box(a * 7 - 2, -18, 4, 6, col);
    }
  }
  panel(-11, -17, 22, 14, navy, 3);
  panel(-9, -15, 18, 10, col, 2);
  panel(-6, -13, 15, 8, navy, 2);
  box(-3, -11, 2, 4, "#a5fff2");
  box(5, -11, 2, 4, "#a5fff2");
  box(-7, -3, 14, 2, "#ffe9a3");
  box(-12, -2, 7, 3, "#ff7352");

  if (p.skin === 4) {
    box(-8, -8, 4, 4, white);
    box(6, -8, 4, 4, white);
    box(-12, 0, 6, 5, white);
  }
  if (p.gear === 1) {
    box(-8, -19, 16, 5, "#ffb444");
    for (const j of [-7, -1, 5]) box(j, -23, 3, 6, "#ffe273");
  }
  if (p.gear === 2) {
    box(-9, -19, 18, 3, white);
    for (const j of [-12, 9]) box(j, -14, 5, 9, "#b388ff");
  }
  if (p.gear === 3) {
    box(-7, -27, 14, 10, navy);
    box(-10, -18, 20, 3, navy);
    box(-7, -21, 14, 3, "#ec5463");
  }
  if (p.gear === 4) {
    box(2, -24, 2, 9, ice);
    box(1, -26, 5, 5, "#ff4767");
  }
}
export function avatar(canvas, p, t) {
  const c = canvas.getContext("2d");
  canvas.width = 48;
  canvas.height = 48;
  c.translate(24, 31);
  function box(x, y, w, h, k) {
    c.fillStyle = k;
    c.fillRect(x, y, w, h);
  }
  sprite(c, p, palette[0], false, t, box, box);
}

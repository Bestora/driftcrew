const sky = document.querySelector("#sky"),
  c = sky.getContext("2d");
let seed = 39;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function rect(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}
function background() {
  seed = 75;
  let w = (sky.width = Math.ceil(innerWidth / 2)),
    h = (sky.height = Math.ceil(innerHeight / 2));
  const g = c.createLinearGradient(0, 0, w * 0.5, h);
  ["#191432", "#161632", "#10152e", "#090e22", "#070b19"].forEach((v, i) =>
    g.addColorStop(i / 4, v),
  );
  rect(0, 0, w, h, g);
  for (let i = 0; i < 4500; i++) {
    let x = rand() * w,
      y = h * 0.76 - x * 0.48 + (rand() + rand() + rand() - 1.5) * h * 0.38;
    rect(x, y, (rand() * 26) | 0, (rand() * 7) | 0, "#7050ce09");
  }
  for (let i = 0; i < (w * h) / 240; i++) {
    let x = rand() * w,
      y = rand() * h;
    if (i % 57 === 0) {
      rect(x - 2, y, 5, 1, "#82caffaa");
      rect(x, y - 2, 1, 5, "#91ceffcc");
    }
    rect(
      x,
      y,
      1,
      1,
      ["#ffffff", "#928fb7", "#6a659d", "#fda974", "#464675"][i % 5],
    );
  }
  function planet(x, y, r) {
    for (let j = -r; j <= r; j++) {
      let edge = Math.sqrt(r * r - j * j);
      for (let i = -edge | 0; i <= edge; i++) {
        let t =
          j / r +
          (0.21 * i) / r +
          0.14 * Math.sqrt(Math.max(0, 1 - (i * i + j * j) / r / r));
        let band = Math.sin(t * 21) + 0.4 * Math.cos(t * 63) + rand() * 0.25;
        let light =
          Math.sqrt(Math.max(0, 1 - (i * i + j * j) / r / r)) * 0.43 -
          (0.76 * j) / r +
          (0.43 * i) / r +
          band * 0.065;
        rect(
          x + i,
          y + j,
          1,
          1,
          [
            "#201b43",
            "#352257",
            "#522961",
            "#863461",
            "#c24b60",
            "#f47057",
            "#ffa85d",
            "#ffdc91",
          ][Math.max(0, Math.min(7, Math.floor(light * 6 + 1)))],
        );
      }
    }
    for (let i = -2 * r; i < 2 * r; i += 0.4) {
      let j =
        -i * 0.29 + r * 0.24 * Math.sqrt(Math.max(0, 1 - (i / 2 / r) ** 2));
      if (i * i + j * j > r * r)
        rect(x + i, y - i * 0.58 - j, 1, 1, "#f3a59688");
      rect(x + i, y + j, 1, 2, "#ffb485");
      rect(x + i, y + j + 3, 1, 1, "#da7382");
      rect(x + i, y + j + 6, 1, 1, "#a3517788");
    }
  }
  planet(w * 0.03, h * 0.79, Math.round(Math.min(w * 0.16, h * 0.24)));
  for (let i = 0; i < 16; i++)
    rock(rand() * w, h * (0.91 + rand() * 0.22), rand() * 19 + 4, i);
}
function rock(x, y, r, n) {
  c.save();
  c.translate(x, y);
  c.rotate(n);
  for (const [a, b, color] of [
    [1, 0, "#826487"],
    [0.95, 1, "#49395e"],
    [0.79, 3, "#211d3c"],
    [0.55, 4, "#14152c"],
  ]) {
    c.beginPath();
    for (let j = 0; j < 10; j++) {
      let t = j * 0.628,
        d = r * a * (1 + 0.14 * Math.sin(j * 23 + n));
      c.lineTo(d * Math.cos(t), d * Math.sin(t) + b);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  c.restore();
}
background();
addEventListener("resize", background);
const ink = "#101329",
  steel = "#536183",
  light = "#e8f4ec",
  ice = "#9ab4cb",
  orange = "#ff723e",
  gold = "#ffc35a",
  blue = "#51edff";
export function draw(s, t) {
  const el = document.querySelector("#ship");
  if (!el) return;
  const ctx = el.getContext("2d");
  ctx.clearRect(0, 0, 320, 154);
  const flight = s.phase === "flight";
  ctx.save();
  ctx.translate(flight ? 117 : 165, 77 + Math.round(3 * Math.sin(t / 620)));
  if (flight) ctx.scale(0.74, 0.74);
  function box(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  }
  function plate(x, y, w, h, col, shade) {
    for (const [a, b, k] of [
      [0, 0, ink],
      [2, 2, shade],
      [2, 2, col],
    ]) {
      let z = k === col ? Math.floor(h * 0.22) : 0;
      box(x + a + 3, y + b, w - 2 * a - 6, h - 2 * b - z, k);
      box(x + a, y + b + 3, w - 2 * a, h - 2 * b - 6 - z, k);
    }
  }
  for (let d of [-1, 1]) {
    ctx.save();
    ctx.scale(1, d);
    for (let i = 0; i < 6; i++)
      box(-58 + i * 4, 11 + i * 5, 42 - i * 4, 8, ink);
    for (let i = 0; i < 5; i++)
      box(-55 + i * 4, 12 + i * 5, 37 - i * 4, 6, i < 3 ? steel : orange);
    box(-33, 28, 12, 3, gold);
    ctx.restore();
  }
  for (let y of [-23, 21]) {
    let f = Math.round(4 * Math.sin(t / 67));
    for (let i = -6; i <= 6; i++) {
      let len = 10 + (7 - Math.abs(i)) * (flight ? 8 : 5) + f + (i % 3) * 3;
      box(-67 - len, y + i, len, 1, "#3774f1");
      box((-67 - len * 0.72) | 0, y + i, len * 0.74, 1, blue);
      if (Math.abs(i) < 4) box(-89 + f, y + i, 24, 1, "#e3ffff");
    }
    plate(-71, y - 10, 23, 20, steel, "#323958");
    box(-68, y - 6, 3, 12, blue);
    plate(-59, y - 12, 44, 24, orange, "#aa3640");
    box(-54, y - 9, 28, 3, gold);
    box(-49, y - 9, 5, 17, light);
    for (let i = 0; i < 3; i++) box(-38 + i * 5, y - 3, 3, 7, ink);
  }
  box(9, -36, 3, 20, steel);
  box(8, -38, 5, 5, orange);
  box(3, -27, 15, 9, ice);
  plate(-55, -19, 115, 40, ice, steel);
  plate(-49, -21, 92, 34, light, ice);
  plate(-60, -14, 23, 29, steel, ink);
  box(-55, -9, 4, 16, blue);
  for (let x of [-40, -12, 16]) {
    plate(x, -14, 26, 26, steel, "#303852");
    box(x + 4, -10, 18, 16, ink);
    box(x + 6, -8, 14, 10, "#227999");
    box(x + 6, -8, 14, 4, blue);
    box(x + 8, -7, 4, 7, "#caffff");
    box(x + 17, 8, 5, 2, gold);
    box(x + 1, 15, 20, 3, steel);
  }
  for (let j = 0; j < 7; j++) {
    box(38 + j * 5, -18 + j * 3, 9, 37 - j * 5, ink);
    box(38 + j * 5, -16 + j * 3, 7, 32 - j * 5, j < 5 ? light : orange);
  }
  for (let j = 0; j < 5; j++) {
    box(40 + j * 4, -12 + j * 3, 5, 15 - j * 2, ink);
    box(42 + j * 4, -9 + j * 3, 4, 10 - j * 2, j === 1 ? "#e4ffff" : blue);
  }
  box(40, 8, 23, 5, orange);
  box(42, 13, 16, 3, steel);
  for (const m of s.mods) {
    let x = ((m.slot % 5) - 2) * 32,
      y = (Math.floor(m.slot / 5) - 1) * 36;
    plate(x - 16, y - 16, 32, 32, light, steel);
    plate(x - 12, y - 12, 24, 24, ink, ink);
    ctx.fillStyle = [gold, orange, blue, "#a98aff"][m.type];
    ctx.font = "bold 16px monospace";
    ctx.fillText(["»", "+", "X", "O"][m.type], x - 5, y + 5);
  }
  for (let slot of s.broken) {
    let x = ((slot % 5) - 2) * 32,
      y = (Math.floor(slot / 5) - 1) * 36;
    box(x - 12, y - 12, 24, 24, "#7c182d");
    for (let i = -8; i < 8; i++) {
      box(x + i, y + i, 3, 3, "#ffb485");
      box(x - i, y + i, 3, 3, "#ffb485");
    }
    for (let i = 0; i < 5; i++)
      box(
        x + Math.round(6 * Math.sin(i + t / 170)),
        y - 12 - ((t / 40 + i * 5) % 24),
        4,
        4,
        i % 2 ? orange : gold,
      );
  }
  if (flight && s.shield > 0) {
    ctx.strokeStyle = "#65edff77";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 100, 64, 0, 0, 7);
    ctx.stroke();
  }
  if (flight && s.flash?.k === 1 && s.flash.end > s.time)
    box(70, 0, 220, 2, orange);
  ctx.restore();
  if (flight)
    for (let end of s.rocks) {
      let x = 170 + 20 * (end - s.time);
      ctx.save();
      ctx.translate(x, 75 + 28 * Math.sin(end));
      ctx.rotate(t / 650);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(1.05);
        box(-10, -8, 20, 16, "#da633e");
        box(-9, -7, 16, 14, "#713855");
        box(-6, -5, 9, 9, "#3a2644");
      }
      ctx.restore();
    }
}

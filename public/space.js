const canvas = document.querySelector("#sky"),
  c = canvas.getContext("2d");
let region = -1,
  seed,
  level = 1,
  w,
  h,
  cache,
  lights = [];
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function rect(x, y, a, b, k) {
  c.fillStyle = k;
  c.fillRect(Math.round(x), Math.round(y), a, b);
}
function glow(x, y, r, col) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + "00");
  rect(x - r, y - r, r * 2, r * 2, g);
}
const themes = [
  ["#ff804a", "#8e3c9f", "#285bba"],
  ["#9befff", "#274bc5", "#167f83"],
  ["#addcff", "#5859ad", "#305bc4"],
  ["#ff70a9", "#a83167", "#652ecb"],
  ["#ffdf79", "#af3629", "#6e2d94"],
  ["#75ffd6", "#11627a", "#3568bc"],
  ["#efafff", "#653080", "#383684"],
  ["#ffc09c", "#ad4522", "#2b5486"],
  ["#bddbff", "#2b4791", "#372148"],
  ["#ffedab", "#b32254", "#80279b"],
];
function planet(x, y, r, accent, rings) {
  glow(x, y, r * 1.6, accent + "ad");
  c.save();
  c.translate(Math.round(x), Math.round(y));
  const belt = (front) => {
    if (!rings) return;
    for (let b = 0; b < 27; b++) {
      if ([3, 5, 6, 9, 21, 22].includes(b)) continue;
      const R = r * (1.34 + 0.032 * b);
      for (let i = -Math.floor(R); i <= R; i++) {
        const j = (front ? 1 : -1) * 0.19 * Math.sqrt(R * R - i * i) - i * 0.33;
        if (!front && i * i + j * j < r * r) continue;
        rect(
          i,
          j,
          1,
          1,
          b > 14
            ? accent + (random() < 0.65 ? "8f" : "45")
            : b < 8
              ? "#f8cbff77"
              : "#ffe6b899",
        );
      }
    }
  };
  belt(false);
  for (let j = -r; j <= r; j++) {
    const edge = Math.floor(Math.sqrt(r * r - j * j));
    for (let i = -edge; i <= edge; i++) {
      const X = i / r,
        Y = j / r,
        Z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y));
      const k = Y + 0.24 * X + 0.18 * Z + 0.009 * Math.sin(X * 30 + Y * 11);
      const stripe =
        Math.sin(k * 47) +
        Math.sin(k * 82) * 0.6 +
        Math.sin(k * 124) * 0.3 +
        Math.sin(k * 19);
      let v = 0.38 * X - 0.81 * Y + 0.22 * Z + stripe * 0.057 + random() * 0.06;
      if (Z < 0.11) v += 0.18;
      const pal = [
        "#131633",
        "#221e46",
        "#382454",
        "#652958",
        "#ae425b",
        accent,
        "#ffb867",
        "#ffe9b0",
      ];
      if (level === 2 || level === 3)
        pal.splice(3, 5, "#384377", "#547fbc", "#77ceed", accent, "#e1fbff");
      if (region >= 0) {
        const terrain =
          Math.sin(X * 9 + Z * 5) +
          Math.cos(Y * 12 - X * 6) +
          Math.sin(X * 24 + Y * 15 + Z * 9) * 0.35;
        switch (region % 5) {
          case 0:
            if (Math.abs(terrain) < 0.12 && Z > 0.15) {
              rect(i, j, 1, 1, "#ffb347");
              continue;
            }
            v += terrain * 0.09;
            break;
          case 1:
            pal.splice(
              3,
              5,
              "#2b307b",
              "#5564b1",
              "#68aefc",
              "#adf1fc",
              "#e8fffe",
            );
            v += Math.sin(k * 17 + terrain) * 0.15;
            break;
          case 2:
            pal.splice(
              2,
              6,
              ...(terrain > 0.12
                ? [
                    "#164553",
                    "#2a6963",
                    "#4cb389",
                    "#bee38f",
                    "#ecf7b7",
                    "#fffde1",
                  ]
                : [
                    "#122953",
                    "#173887",
                    "#246cb5",
                    "#5fbbee",
                    "#adeaff",
                    "#ffffff",
                  ]),
            );
            if (Math.abs(Y) > 0.8) v += 0.5;
            break;
          case 3:
            pal.splice(
              3,
              5,
              "#58335f",
              "#953878",
              "#db5294",
              "#ffaacc",
              "#fffaff",
            );
            v += Math.cos(terrain * 4) * 0.14;
            break;
          case 4:
            if (Z > 0.24) v = -1;
            else v += 0.56;
            break;
        }
      }
      rect(
        i,
        j,
        1,
        1,
        pal[Math.max(0, Math.min(7, Math.floor(v * 6.3 + 1.6)))],
      );
    }
  }
  belt(true);
  c.restore();
}
function space() {
  seed = 193 + level + region * 13;
  w = canvas.width = Math.ceil(innerWidth / 2);
  h = canvas.height = Math.ceil(innerHeight / 2);
  const [sun, purple, blue] = themes[level - 1] || themes[0];
  rect(0, 0, w, h, "#070d26");
  glow(0.23 * w, 0.66 * h, 0.5 * w, blue + "77");
  glow(0.78 * w, 0.05 * h, 0.5 * w, purple + "61");
  // Multi-scale glowing dust lanes. Rasterize only on resize or sector change.
  for (let i = 0; i < 4700; i++) {
    const x = w * random(),
      q = x / w;
    const radius = (0.012 + random() * 0.105) * h;
    const y =
      h *
        (0.82 - 0.86 * q + 0.12 * Math.sin(q * 7) + 0.035 * Math.sin(q * 24)) +
      (random() + random() - 1) * h * 0.38;
    if (i < 1100)
      glow(x, y, radius * (0.5 + random()), (i % 3 ? purple : blue) + "12");
    else
      rect(
        x,
        y,
        1 + Math.floor(random() * 18),
        1 + Math.floor(random() * 3),
        i % 4 ? "#b9bfff08" : "#df80ee0c",
      );
  }
  for (let i = 0; i < (w * h) / 140; i++) {
    const x = w * random(),
      y = h * random();
    if (i % 103 === 0) glow(x, y, 5, "#77caff55");
    rect(
      x,
      y,
      1,
      1,
      ["#979fd6", "#fff5dc", "#ff9874", "#4e618d", "#6d79a2"][i % 5],
    );
  }
  planet(
    0.021 * w,
    0.855 * h,
    Math.round(Math.min(w * 0.16, h * 0.235)),
    sun,
    region < 0 || [1, 4, 7, 9].includes(region),
  );
  planet(
    0.915 * w,
    0.32 * h,
    Math.round(Math.min(w * 0.043, h * 0.082)),
    blue,
    false,
  );
  for (let i = 0; i < 15; i++) {
    const x = random() * w,
      y = h * (1.01 - 0.115 * random()),
      r = random() * 16 + 4;
    for (let j = -Math.floor(r); j <= r; j++) {
      const a = Math.round(
        Math.sqrt(r * r - j * j) * (0.91 + 0.1 * Math.sin(j / 4)),
      );
      rect(x - a, y + j, 2 * a, 1, j < -0.5 * r ? "#825477" : "#37244f");
      rect(
        x - a,
        y + j,
        Math.floor(a * (1.45 + 0.23 * Math.cos(j / 4))),
        1,
        "#141733",
      );
    }
  }
  lights = Array.from({ length: 44 }, () => [
    w * random(),
    h * random(),
    random() * 7,
  ]);
  cache = document.createElement("canvas");
  cache.width = w;
  cache.height = h;
  cache.getContext("2d").drawImage(canvas, 0, 0);
}
let last = 0;
export function skyFrame(s, t) {
  if (t - last < 45) return;
  last = t;
  if (!cache || level !== (s?.level || 1) || region !== (s?.run?.zone ?? -1)) {
    region = s?.run?.zone ?? -1;
    level = s?.level || 1;
    space();
  }
  c.drawImage(cache, 0, 0);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const [x, y, a] of lights) {
    const f = Math.sin(t / 630 + a);
    if (f > 0.4) {
      const len = f > 0.93 ? 2 : 1;
      rect(x - len, y, len * 2 + 1, 1, "#99c9ff9c");
      rect(x, y - len, 1, len * 2 + 1, "#86d6ff9c");
      rect(x, y, 1, 1, "white");
    }
  }
  for (let i = 0; i < 36; i++) {
    const speed = ((i % 5) + 1) * (s?.boost > s?.time ? 2.7 : 1);
    const x = w - ((t * 0.014 * speed + i * 991) % (w + 15));
    rect(x, (i * 67 + 25) % h, Math.ceil(speed * 0.8), 1, "#aad4ff77");
  }
  const f = (t % 7800) / 1750;
  if (f < 1)
    for (let i = 0; i < 38; i++)
      rect(
        w * (0.92 - f * 0.54) + i,
        h * (0.05 + f * 0.42) - i * 0.42,
        1,
        1,
        "rgba(182,238,255," + (1 - i / 38) * Math.sin(f * Math.PI) + ")",
      );
}
addEventListener("resize", () => (cache = null));

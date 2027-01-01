export const stations = [8, 6, 7, 2, 12];
export const center = (i) => ({
  x: ((i % 5) - 2) * 164,
  y: (Math.floor(i / 5) - 1) * 126,
});
export const rooms = (s) => [
  ...stations,
  ...s.mods.flatMap((m) => [m.slot, ...(m.extra || [])]),
];
export function at(s, p) {
  if (!p) return -1;
  return (
    rooms(s).find(
      (i) =>
        Math.abs(center(i).x - p.x) <= 57 && Math.abs(center(i).y - p.y) <= 38,
    ) ?? -1
  );
}
export function fits(s, x, y) {
  const all = rooms(s);
  return all.some((i) => {
    const dx = Math.abs(x - center(i).x),
      dy = Math.abs(y - center(i).y);
    const open = (j) =>
      all.includes(j) && !s.run?.doors.includes(i) && !s.run?.doors.includes(j);
    return (
      (dx <= 57 && dy <= 38) ||
      (dy <= 14 && dx <= 83 && open(i + Math.sign(x - center(i).x))) ||
      (dx <= 16 && dy <= 64 && open(i + 5 * Math.sign(y - center(i).y)))
    );
  });
}
export function route(s, start, end) {
  const q = [[start]],
    seen = new Set([start]);
  for (const path of q) {
    const i = path.at(-1);
    if (i === end) return path;
    for (const j of rooms(s)) {
      if (
        s.run?.doors.includes(i) ||
        s.run?.doors.includes(j) ||
        seen.has(j) ||
        Math.abs((i % 5) - (j % 5)) +
          Math.abs(Math.floor(i / 5) - Math.floor(j / 5)) !==
          1
      )
        continue;
      seen.add(j);
      q.push([...path, j]);
    }
  }
  return [];
}
export function input(s, p, a) {
  if (!p || s.phase !== "flight" || a.turn !== s.turn) return;
  if (a.type !== "walk" && a.type !== "go") return;
  if (a.moveId != null) {
    const field = a.owner ? "padMoveId" : "moveId";
    if (!Number.isSafeInteger(a.moveId) || a.moveId <= (p[field] || 0)) return;
    p[field] = a.moveId;
    if (!a.owner) p.moveTime = s.time;
  }
  if (
    a.type === "walk" &&
    [-1, 0, 1].includes(a.dx) &&
    [-1, 0, 1].includes(a.dy)
  ) {
    Object.assign(p, { dx: a.dx, dy: a.dy, until: s.time + 0.45, path: [] });
  }
  if (a.type === "go" && rooms(s).includes(a.slot)) {
    const start = rooms(s).sort(
      (a, b) =>
        Math.hypot(center(a).x - p.x, center(a).y - p.y) -
        Math.hypot(center(b).x - p.x, center(b).y - p.y),
    )[0];
    Object.assign(p, { dx: 0, dy: 0, glide: 0, path: route(s, start, a.slot) });
  }
}
export function move(s, p, index, dt) {
  if (!Number.isFinite(p.x) || !fits(s, p.x, p.y))
    Object.assign(p, {
      x: (((index + 1) % 3) - 1) * 32,
      y: Math.floor(index / 3) * 22 - 6,
    });
  if (s.phase !== "flight") {
    p.path = [];
    p.dx = p.dy = 0;
    p.walking = false;
    return;
  }
  if (s.run && p.life === 0) {
    p.walking = false;
    p.path = [];
    return;
  }
  let dx = p.until > s.time ? p.dx : 0,
    dy = p.until > s.time ? p.dy : 0;
  if (p.path?.length) {
    const a = center(p.path[0]);
    dx = a.x - p.x;
    dy = a.y - p.y;
    if (Math.hypot(dx, dy) < 0.1) {
      p.path.shift();
      dx = dy = 0;
    }
  }
  let speed = 1;
  if (s.run) {
    const r = s.run,
      i = at(s, p),
      c = center(i);
    speed =
      (p.role === 1 ? 0.82 : 1) *
      (p.perks?.includes(0) ? 1.3 : 1) *
      (p.fast > s.time || r.feast > s.time ? 1.55 : 1) *
      (p.battery === 0 ? 0.35 : 1);
    if (!p.path?.length) {
      const h = r.haz.find((h) => h.i === i);
      // Suction affects manual movement only. Never push an idle operator out of a room.
      if (h?.k === 1 && (dx || dy)) {
        dx += c.x <= 0 ? -0.65 : 0.65;
      }
      if (h?.k === 3 || r.zone === 5) {
        if (dx || dy) {
          p.glide = s.time + (r.zone === 5 ? 0.45 : 0.23);
          p.gx = dx;
          p.gy = dy;
        } else if (p.glide > s.time) {
          dx = p.gx;
          dy = p.gy;
        }
      }
    }
  }
  const len = Math.hypot(dx, dy);
  p.walking = len > 0;
  if (!len) return;
  if (dx) p.face = Math.sign(dx);
  let distance = Math.min(p.path?.length ? len : Infinity, dt * 148 * speed);
  while (distance > 0) {
    const step = Math.min(distance, 3);
    const x = p.x + (step * dx) / len,
      y = p.y + (step * dy) / len;
    if (fits(s, x, p.y)) p.x = x;
    if (fits(s, p.x, y)) p.y = y;
    distance -= step;
  }
}
export function allowed(s, p, a) {
  if (!["solve", "bonus", "repair", "event", "maintain"].includes(a.type))
    return true;
  const room = at(s, p);
  return (
    room !== -1 &&
    (["repair", "maintain"].includes(a.type)
      ? room === a.slot
      : room === stations[a.station])
  );
}

import { rooms, stations } from "./walk.js";

export function adjacent(a, b) {
  return (
    Math.abs((a % 5) - (b % 5)) +
      Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) ===
    1
  );
}
export function slots(s) {
  const used = rooms(s);
  return Array.from({ length: 15 }, (_, i) => i).filter(
    (i) => !used.includes(i) && used.some((j) => adjacent(i, j)),
  );
}

// Each intact connection pays out once on departure. Count module pairs only once.
export function links(s, slot) {
  return rooms(s).filter((i) => adjacent(slot, i) && !s.broken.includes(i));
}
export const affinity = [2, 12, 6, 8];
export function supply(s, slot, type) {
  const result = { thrust: 0, ammo: 0, boost: 0, spares: 0, shield: 0 };
  for (const i of links(s, slot)) {
    const factor = affinity[type] === i ? 2 : 1;
    if (i === 8) result.thrust += 15 * factor;
    if (i === 6) result.ammo += factor;
    if (i === 2) result.boost += 6 * factor;
    if (i === 12) result.spares += 15 * factor;
    if (!stations.includes(i)) result.shield += 6;
  }
  return result;
}
export function departure(s) {
  const total = {
    thrust: s.cell || 0,
    ammo: s.ammo || 0,
    boost: Math.max(0, s.boost - s.time),
    spares: s.spares || 0,
    shield: s.shield,
  };
  for (const m of s.mods) {
    if (s.broken.includes(m.slot)) continue;
    const gains = supply(s, m.slot, m.type);
    for (const k of Object.keys(total))
      total[k] += gains[k] / (k === "shield" ? 2 : 1);
  }
  const limits = { thrust: 100, ammo: 4, boost: 30, spares: 60, shield: 60 };
  for (const k of Object.keys(total)) total[k] = Math.min(limits[k], total[k]);
  return total;
}

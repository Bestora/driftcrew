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
  return rooms(s).filter((i) => adjacent(slot, i) && !offline(s, i));
}
export const affinity = [2, 12, 6, 8, 2, 12, 6, 12, 8, 12, 8, 12, 2, 8, 2, 6];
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
    if (offline(s, m.slot)) continue;
    const gains = supply(s, m.slot, m.type);
    for (const k of Object.keys(total))
      total[k] += gains[k] / (k === "shield" ? 2 : 1);
  }
  const limits = { thrust: 100, ammo: 4, boost: 30, spares: 60, shield: 60 };
  for (const k of Object.keys(total)) total[k] = Math.min(limits[k], total[k]);
  return total;
}

// A single service clock for the whole ship. Pausing and docking freeze it.
export const upkeepGames = [
  ["gears", "valve", "fuel", "tune"],
  ["wires", "patch", "locks", "magnets"],
  ["clean", "aim", "laser", "sweep"],
  ["balance", "fuse", "relay", "lights"],
];
export const offline = (s, slot) =>
  s.broken.includes(slot) ||
  (s.service?.slot === slot && s.time >= s.service.until);
export const power = (s, type) =>
  s.mods.filter(
    (m) =>
      m.type === type &&
      !offline(s, m.slot) &&
      !m.extra?.some((i) => offline(s, i)),
  ).length;
export const hullLimit = (s) => 100 + 25 * power(s, 1);
export function clearService(s) {
  s.lastService = s.service.slot;
  s.service = null;
  s.serviceAt = s.time + 45;
}
export function serviceTick(s) {
  if (!s.mods.length) return;
  if (s.service) {
    const { slot, failAt } = s.service;
    if (s.broken.includes(slot)) clearService(s);
    else if (s.time >= failAt) {
      s.broken.push(slot);
      clearService(s);
    }
  } else {
    s.serviceAt ??= s.time + 15;
    if (s.time >= s.serviceAt && !s.event && !s.broken.length) {
      const choices = s.mods.filter(
        (m) => m.slot !== s.lastService || s.mods.length === 1,
      );
      const m = choices[Math.floor(Math.random() * choices.length)];
      const games = upkeepGames[m.type % 4];
      s.service = {
        slot: m.slot,
        seq: s.time,
        kind: games[Math.floor(Math.random() * games.length)],
        until: s.time + 25,
        failAt: s.time + 45,
      };
    }
  }
  s.hp = Math.min(s.hp, hullLimit(s));
}

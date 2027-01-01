import { sectors } from "./routes.js";
export const goods = [
  ["Reparatur +35", "Repairs +35", 25],
  ["Schild auffüllen", "Refill shield", 18],
  ["Schubzelle +20 %", "Thrust cell +20%", 32],
  ["Laser +1", "Laser +1", 55],
];
export const roles = [
  ["Pilot", "Pilot"],
  ["Technik", "Engineer"],
  ["Schütze", "Gunner"],
  ["Energie", "Energy"],
];
export const skins = [
  ["Katze", "Cat"],
  ["Hase", "Rabbit"],
  ["Frosch", "Frog"],
  ["Roboter", "Robot"],
  ["Fuchs", "Fox"],
];
export const gear = [
  ["Ohne", "None"],
  ["Krone", "Crown"],
  ["Kopfhörer", "Headphones"],
  ["Zylinder", "Top hat"],
  ["Antenne", "Antenna"],
  ["Flügel", "Wings"],
];
export const rank = (p) => Math.min(5, 1 + Math.floor((p?.xp || 0) / 4));
export function economy() {
  const markets = Array.from({ length: sectors }, () => {
    const hub = Math.floor(Math.random() * 3);
    return [0, 1, 2].map((i) => (i === hub ? 2 : Math.random() < 0.42 ? 1 : 0));
  });
  return {
    credits: 30,
    markets,
    stock: [],
    cell: 0,
    laser: 0,
    quest: contract(),
  };
}
export const market = (s) => s.markets[s.level][s.path.at(-1)];
export function contract(s) {
  const options = [0];
  if (!s?.ammo) options.push(1);
  if (!s || s.shield < 60) options.push(2);
  const k = options[Math.floor(Math.random() * options.length)];
  return { k, n: 0, goal: k === 0 && !s ? 2 : 1 };
}
export function buy(s, i) {
  if (!s.stock.includes(i) || goods[i][2] > s.credits) return;
  if (i === 0) {
    const cap =
      100 +
      25 *
        s.mods.filter((m) => m.type === 1 && !s.broken.includes(m.slot)).length;
    if (s.hp >= cap) return;
    s.hp = Math.min(cap, s.hp + 35);
  }
  if (i === 1) {
    if (s.shield >= 60) return;
    s.shield = 60;
  }
  if (i === 2) s.cell = 20;
  if (i === 3) s.laser++;
  s.credits -= goods[i][2];
  s.stock = s.stock.filter((x) => x !== i);
}
export function reward(s, p, k) {
  if (p) p.xp = (p.xp || 0) + 1;
  if (k === s.quest.k && s.quest.n < s.quest.goal) {
    if (++s.quest.n === s.quest.goal) s.credits += 30;
  }
}

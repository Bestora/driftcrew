import { chapter, consequence, exchange, duty } from "./frontier.js";
import { encounter, syncRelay } from "./encounter.js";
import { at, rooms, stations, center, route } from "./walk.js";
import {
  adjacent,
  power,
  offline,
  hullLimit,
  clearService,
  slots,
} from "./ship.js";
import { reward } from "./trade.js";

import { board, interact, awayTick } from "./away.js";
import { modes, stories } from "./catalog.js";
const crew = (s) => Object.values(s.crew);
const role = (s, k) => crew(s).some((p) => p.role === k);
const has = (s, k) => s.run.relic.includes(k);
// The UTC daily seed controls routes, zones, loot and combat rolls.
const rand = (r) =>
  (r.rng = (Math.imul(r.rng, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (r, items) => items[Math.floor(rand(r) * items.length)];
const list = (n) => Array.from({ length: n }, (_, i) => i);
function draw(r, n, count, exclude = []) {
  const bag = list(n).filter((i) => !exclude.includes(i)),
    out = [];
  while (bag.length && out.length < count)
    out.push(bag.splice(Math.floor(rand(r) * bag.length), 1)[0]);
  return out;
}
export function chartRun(s) {
  const r = s.run;
  for (let i = 0; i < 10; i++) {
    s.map[i] = draw(r, 6, 3);
    s.markets[i] = draw(r, 3, 3);
  }
  r.zones = s.map.map(() => draw(r, 12, 3));
  r.zones[0][1] = pick(r, [1, 3, 5, 7, 8]);
  if (r.unlocked) {
    r.zones[4][0] = 12;
    r.zones[4][2] = 12;
  }
  s.path = [1];
}
export const total = (s) => s.run.leg * 10 + s.level;
export function startRun(s, a) {
  const mode = modes[a.mode] ? Number(a.mode) : 1;
  const seed =
    mode === 5
      ? Math.floor(Date.now() / 86400000)
      : Math.floor(Math.random() * 4294967296);
  const r = (s.run = {
    mode,
    seed,
    rng: seed,
    ship: [0, 1, 2, 3, 4].includes(a.ship) ? a.ship : 0,
    depth: [0, 1, 2].includes(a.depth) ? a.depth : 0,
    length: Number(modes[mode][2]) || 0,
    leg: 0,
    grid: [3, 3, 2, 1, 1],
    relic: [],
    food: 6,
    scrap: 3,
    goods: 0,
    rep: 0,
    log: [],
    kills: 0,
    completed: 0,
    unlocked: !!a.unlocked,
    queue: [],
    doors: [],
    haz: [],
    lane: 2,
    aim: 2,
    heat: 0,
    oxygen: 100,
    beat: 0,
  });
  for (const p of crew(s)) delete p.duty;
  if (mode !== 5) {
    if (a.kit === 1) r.scrap += 2;
    if (a.kit === 2) r.food += 3;
    if (a.kit === 3) r.escort = true;
  }
  chartRun(s);
  if (s.crew.host) Object.assign(s.crew.host, center(8));
  if (r.ship === 0) {
    s.credits = 90;
    s.broken = [2];
  }
  if (r.ship === 1) s.laser = 1;
  if (r.ship === 2) {
    s.mods = [{ type: 10, slot: 3 }];
    r.grid[4]++;
  }
  if (r.ship === 3) {
    s.mods = [{ type: 12, slot: 11 }];
    s.credits = 160;
    s.shield = 0;
  }
  if (r.ship === 4) r.relic = draw(r, r.unlocked ? 10 : 9, 2);
  enter(s);
}
export function capacity(s) {
  return (
    (10 +
      4 * power(s, 4) +
      5 * power(s, 14) +
      Number(role(s, 3)) +
      Number(s.run.ship === 2)) *
    (has(s, 2) ? 2 : 1)
  );
}
export const cargo = (s) =>
  1 + 3 * power(s, 12) - s.run.goods - Number(!!s.run.egg);

export function fitsModule(s, slot, type) {
  if (
    !slots(s).includes(slot) ||
    !Number.isInteger(type) ||
    type < 0 ||
    type > 15
  )
    return false;
  if (type === 2 && slot > 4 && slot < 10 && slot !== 5 && slot !== 9)
    return false;
  if (s.run.ship === 1 && rooms(s).length + (type === 4 ? 3 : 1) > 11)
    return false;
  if (type !== 4) return true;
  return !!reactorCells(s, slot);
}
function reactorCells(s, slot) {
  for (const i of [0, 3, 5, 8]) {
    const block = [i, i + 1, i + 5, i + 6];
    if (
      block.includes(slot) &&
      block.every((j) => stations.includes(j) || !rooms(s).includes(j))
    )
      return block.filter((j) => !stations.includes(j) && j !== slot);
  }
}
export function install(s, slot, type) {
  const extra = type === 4 ? reactorCells(s, slot) : undefined;
  s.mods.push({ type, slot, extra });
}
function refit(s, index, to) {
  const r = s.run,
    m = s.mods[index];
  if (!m || !Number.isInteger(index)) return;
  const cut = { ...s, mods: s.mods.filter((x) => x !== m) };
  if (to >= 0) {
    if (!fitsModule(cut, to, m.type) || to === m.slot) return;
    install(cut, to, m.type);
  }
  if (!rooms(cut).every((i) => route({ ...cut, run: null }, 7, i).length))
    return;
  if (to >= 0) {
    const fee = r.ship === 0 ? 0 : 8;
    if (s.credits < fee) return;
    s.credits -= fee;
  } else if (s.phase === "dock") s.credits += offline(s, m.slot) ? 5 : 20;
  else {
    r.haz = r.haz.filter((h) => h.i !== m.slot);
    s.shield = Math.min(60, s.shield + 12);
  }
  const gone = [m.slot, ...(m.extra || [])];
  r.haz = r.haz.filter((h) => !gone.includes(h.i));
  s.broken = s.broken.filter((i) => i === m.slot || !gone.includes(i));
  for (const p of crew(s)) p.path = [];
  if (s.service?.slot === m.slot) clearService(s);
  if (s.broken.includes(m.slot)) {
    s.broken = s.broken.filter((i) => i !== m.slot);
    if (to >= 0) s.broken.push(to);
  }
  s.mods = cut.mods;
  r.doors = r.doors.filter((i) => rooms(s).includes(i));
  r.goods = Math.max(
    0,
    Math.min(r.goods, 1 + 3 * power(s, 12) - Number(!!r.egg)),
  );
  if (r.freight) {
    let left = r.goods;
    r.freight = r.freight.map((q) => {
      const keep = Math.min(left, q);
      left -= keep;
      return keep;
    });
  }
  s.hp = Math.min(s.hp, hullLimit(s));
}
export function enter(s) {
  const r = s.run,
    n = total(s);
  history.delete(s);
  Object.assign(r, {
    zone: r.zones[s.level - 1][s.path.at(-1)],
    targets: [],
    boss: null,
    spawn: s.time + 4,
    hazard: s.time + (r.mode === 6 ? 6 : 23),
    haz: [],
    doors: [],
    lane: 2,
    aim: 2,
    skip: false,
    paid: false,
    swallowed: false,
  });
  s.rocks = [];
  chapter(s, n);
  if (n > 1) s.boost += Math.min(20, s.thrust * 0.4);
  s.thrust = 100;
  s.due = s.time + 32;
  s.secondDone = true;
  s.next = s.time + 5;
  s.quest = { k: pick(r, [0, 1, 2]), goal: 2, n: 0 };
  if (role(s, 8)) r.food++;
  if (r.egg && n >= r.egg) {
    r.egg = 0;
    const fate = r.research ? 0 : pick(r, [0, 1, 2]);
    if (!fate) {
      r.pet = true;
      log(r, 0);
    }
    if (fate === 1) {
      r.eater = true;
      log(r, 1);
    }
    if (fate === 2) r.queue.push(8);
  }
  if (n === (r.mode === 0 ? 1 : 2)) r.queue.push(0);
  if (n === 3) r.queue.push(1);
  if (r.zone === 12) {
    s.credits += 40;
    r.queue.push(9);
  }
  const story = { 0: 2, 2: 3, 4: 4, 6: 5, 9: 6, 10: 7 }[r.zone];
  if (story != null && !(story === 7 && n === r.length)) r.queue.push(story);
  if (
    r.length === 20
      ? [3, 6, 9, 12, 16, 20].includes(n)
      : n === r.length || (n % 3 === 0 && (!r.length || r.length - n >= 3))
  ) {
    const kind =
      r.pass && r.research && n === r.length
        ? 5
        : (Math.floor((n - 1) / 3) + r.seed) % 5;
    const max =
      16 +
      Math.min(50, n * 2) +
      (kind === 4 ? power(s, 1) * 10 : 0) +
      r.depth * 6;
    r.boss = { kind, hp: max, max, lane: pick(r, list(5)), next: s.time + 12 };
  }
  if (r.zone === 5) r.drift = s.time + 10;
  if (r.eater) hazard(s, 2, 2);
  if (r.zone === 8) hazard(s, 2);
  if (r.zone === 7) hazard(s, 3);
  if (r.zone === 11) r.hazard = s.time + 8;
  nextChoice(s);
}
function log(r, i) {
  r.log = [i, ...r.log].slice(0, 8);
}
export function tickMission(s, dt) {
  if (awayTick(s, dt)) nextChoice(s);
}
function nextChoice(s) {
  const r = s.run;
  r.choice = null;
  while (r.queue.length) {
    const key = r.queue.shift();
    const options =
      key === 9
        ? draw(r, r.unlocked ? 10 : 9, 3, r.relic)
        : list((stories[key].length - 2) / 2);
    if (!options.length) continue;
    r.choice = { key, options, votes: {}, left: 30 };
    s.phase = "decision";
    s.turn++;
    return;
  }
  s.phase = r.after || "flight";
  r.after = null;
  s.turn++;
}
export function valid(s, i) {
  const r = s.run,
    c = r.choice;
  if (!c?.options.includes(i)) return false;
  switch (c.key) {
    case 0:
      return i !== 0 || cargo(s) > 0;
    case 2:
      return i !== 1 || s.credits >= 20;
    case 3:
      return i !== 0 || r.food >= 2;
    case 5:
      return i !== 0 || s.credits >= 20;
    default:
      return true;
  }
}
export function decision(s, dt) {
  const r = s.run,
    c = r.choice;
  c.left -= dt;
  const votes = Object.keys(s.crew)
    .filter((k) => !s.crew[k].bot)
    .map((k) => c.votes[k]);
  const count = (i) => votes.filter((x) => x === i).length;
  const i = c.options
    .filter((i) => valid(s, i))
    .sort((a, b) => count(b) - count(a))[0];
  if (
    c.left > 0 &&
    count(i) <= votes.length / 2 &&
    (!votes.length || votes.includes(undefined))
  )
    return;
  consequence(s, c.key, i, rand);
  const relic = () => r.queue.push(9);
  if ((c.key === 2 && i === 2) || (c.key === 4 && i === 0)) {
    log(r, 10 + c.key * 10 + i);
    board(s, c.key === 2);
    return;
  }
  switch (c.key) {
    case 0:
      if (!i) r.egg = total(s) + 3;
      else if (i === 1) s.credits += 80;
      else r.scrap += 2;
      break;
    case 1:
      r.rep = i ? -1 : 1;
      if (i) s.credits += 150;
      else r.pass = true;
      break;
    case 2:
      if (i === 1) {
        s.credits -= 20;
        r.paid = true;
      } else hazard(s, 2);
      break;
    case 3:
      if (!i) {
        r.food -= 2;
        relic();
      }
      if (i === 2) r.scrap += 4;
      break;
    case 4:
      s.credits += 30;
      break;
    case 5:
      s.credits += i ? 0 : rand(r) < 0.5 ? 20 : -20;
      break;
    case 6:
      s.credits = Math.max(
        0,
        s.credits +
          (i
            ? rand(r) < (role(s, 4) ? 0.35 : 0.6)
              ? 50
              : -50
            : r.pass || role(s, 4)
              ? -20
              : 15),
      );
      break;
    case 7:
      r.skip = !i;
      break;
    case 8:
      if (!i) relic();
      else {
        r.pet = true;
        hazard(s, 2);
      }
      break;
    case 9:
      r.relic.push(i);
      break;
  }
  log(r, 10 + c.key * 10 + i);
  nextChoice(s);
}
export function finish(s) {
  const r = s.run;
  r.completed = total(s);
  r.haz = [];
  r.doors = [];
  r.targets = [];
  if (r.boss || r.zone === 11 || r.completed % 4 === 0) r.queue.push(9);
  r.boss = null;
  s.credits += 25;
  s.offers = draw(r, 16, 3);
  if (r.completed === r.length) r.after = "win";
  else {
    if (s.level === 10) {
      r.leg++;
      chartRun(s);
      s.level = 1;
      enter(s);
      return;
    }
    if (r.pass && s.level % 4 === 3) r.zones[s.level] = [12, 12, 12];
    r.zones[s.level].forEach((z, i) => {
      if (z === 12) s.markets[s.level][i] = 2;
    });
    r.after = "map";
  }
  nextChoice(s);
}
function hazard(s, k, slot = pick(s.run, rooms(s))) {
  const r = s.run;
  if (r.haz.length >= 6 || r.haz.some((h) => h.i === slot)) return;
  r.haz.push({ k, i: slot, age: 0 });
}
function injure(p, v) {
  p.life = Math.max(0, (p.life ?? 100) - v * (p.perks?.includes(1) ? 0.5 : 1));
}
function repair(s, i) {
  s.broken = s.broken.filter((x) => x !== i);
  if (s.service?.slot === i) clearService(s);
  s.hp = Math.min(hullLimit(s), s.hp + 10);
}
export const perkOptions = (p) =>
  list(6)
    .map((i) => (i + (p.role || 0) + 2 * (p.perks?.length || 0)) % 6)
    .filter((i) => !p.perks?.includes(i))
    .slice(0, 3);
// Keep rewind history out of network packets and saved games.
const history = new WeakMap();
function rewind(s) {
  const past = history.get(s)?.[0];
  if (past)
    (Object.assign(s, structuredClone(past.ship)),
      Object.assign(s.run, structuredClone(past.run)));
}
function shoot(s, p, lane, damage) {
  const r = s.run,
    b = r.boss;
  r.beam = { lane, end: s.time + 0.38 };
  const i = r.targets.findIndex((t) => t.lane === lane);
  if (i >= 0) {
    const t = r.targets[i];
    if ((t.hp -= damage) <= 0) {
      r.burst = { x: t.x, lane, end: s.time + 0.45 };
      r.targets.splice(i, 1);
      r.scrap += has(s, 0) ? 3 : 1;
      s.credits += 2;
      r.kills++;
      if (p) reward(s, p, 1);
    }
  } else if (b?.hp > 0 && b.lane === lane) {
    b.hp -= b.relays
      ? Math.ceil(damage / 3)
      : b.exposed > s.time
        ? damage * 2
        : damage;
    if (p && b.hp <= 0) reward(s, p, 1);
  }
}
export function order(s, id, a) {
  const r = s.run,
    p = s.crew[id],
    k = a.op,
    v = a.v;
  if (!p || !Number.isInteger(v)) return;
  if (s.phase === "away") {
    if (!r.away.paused) interact(s, id, a);
    return;
  }
  if (s.phase === "decision" && k === "vote" && valid(s, v)) {
    r.choice.votes[id] = v;
    decision(s, 0);
    return;
  }
  if (s.phase === "dock") {
    if (k === "salvage" && r.visited !== total(s)) {
      r.visited = total(s);
      board(s, false, true);
      return;
    }
    if (k === "sell" || (k === "move" && Number.isInteger(a.to) && a.to >= 0))
      refit(s, v, k === "sell" ? -1 : a.to);
    if (k === "load" || k === "unload") exchange(s, v, k === "load", cargo(s));
    return;
  }
  if (s.phase !== "flight") return;
  const i = at(s, p),
    now = s.time,
    m = s.mods.find((x) => x.slot === i)?.type;
  if (
    k === "perk" &&
    (p.perks?.length || 0) < 4 &&
    p.xp >= 4 * ((p.perks?.length || 0) + 1) &&
    perkOptions(p).includes(v)
  )
    (p.perks ??= []).push(v);
  if (k === "grid" && v >= 0 && v < 5) {
    const delta = a.delta;
    if (
      (delta === -1 && r.grid[v] > 0) ||
      (delta === 1 &&
        r.grid[v] < 6 &&
        r.grid.reduce((a, b) => a + b) < capacity(s))
    )
      r.grid[v] += delta;
    return;
  }
  if (k === "door" && rooms(s).includes(v)) {
    r.doors = r.doors.includes(v)
      ? r.doors.filter((j) => j !== v)
      : [...r.doors, v];
    for (const q of crew(s)) q.path = [];
    return;
  }
  if (!p.life && p.life !== undefined) return;
  if (k === "eject" && s.mods[v]?.slot === i) refit(s, v, -1);
  if (
    k === "rewind" &&
    has(s, 6) &&
    !(r.rewind > now) &&
    history.get(s)?.length >= 5
  ) {
    rewind(s);
    r.rewind = now + 90;
  }
  if (k === "vent" && power(s, 15) && rooms(s).includes(v) && !(r.vent > now)) {
    if (r.haz.some((h) => h.i === v && h.k === 2)) r.eater = false;
    r.haz = r.haz.filter((h) => h.i !== v || ![0, 2].includes(h.k));
    crew(s)
      .filter((q) => at(s, q) === v)
      .forEach((q) => injure(q, 55));
    r.oxygen = Math.max(0, r.oxygen - 12);
    r.vent = now + 8;
  }
  if (
    k === "beam" &&
    rooms(s).includes(v) &&
    (p.role === 6 || (m === 8 && !offline(s, i))) &&
    !(p.warp > now)
  ) {
    Object.assign(p, center(v), { path: [], warp: now + 8 });
  }
  if (k === "aid" && i >= 0) {
    const q = crew(s).find((q) => q.life === 0 && at(s, q) === i && !q.carrier);
    if (q && q !== p) {
      q.carrier = id;
      return;
    }
  }
  if (k === "fix" && i >= 0) {
    // Guided actions specify the precise hazard. Ignore a stale tap if it moved.
    const targeted = Number.isInteger(a.to);
    if (targeted && a.to !== i) return;
    const h = r.haz.find((h) => h.i === i && (!targeted || h.k === v));
    if (targeted && !h && v !== 5) return;
    if (!h && !s.broken.includes(i)) return;
    if ((h?.k === 1 || !h) && !p.part) return;
    if (h?.k === 1 || !h) {
      p.part = !!p.double;
      p.double = false;
    }
    if (h) {
      r.haz.splice(r.haz.indexOf(h), 1);
      if (h.k === 2) r.eater = false;
    } else repair(s, i);
    if (targeted) p.fixed = { kind: v, turn: s.turn, until: now + 2 };
    reward(s, p, -1);
    return;
  }
  if (k === "ability" && !(p.cool > now)) {
    switch (p.role) {
      case 0:
        r.dodge = now + 8;
        break;
      case 1:
        if (!s.broken.length && !s.service) return;
        repair(s, s.broken[0] ?? s.service.slot);
        break;
      case 2:
        for (const lane of list(5)) shoot(s, p, lane, 5);
        break;
      case 3:
        r.heat = 0;
        r.oxygen = 100;
        break;
      case 4:
        s.credits += 12;
        break;
      case 5:
        p.life = 100;
        p.battery = 100;
        break;
      case 6:
        return;
      case 7:
        r.scan = now + 18;
        r.research = !!r.egg || r.research;
        break;
      case 8:
        if (!r.food) return;
        r.food--;
        r.feast = now + 18;
        crew(s).forEach((q) => (q.life = 100));
        break;
      case 9:
        r.targets = r.targets.filter((t) => t.kind !== 2);
        r.scan = now + 20;
        break;
    }
    p.cool = now + (p.perks?.includes(3) ? 20 : 40);
  }
  if (p.path?.length || i < 0 || offline(s, i)) return;
  if (k === "duty") duty(s, p, i, v);
  if (k === "support" && !(p.support > s.time)) {
    const allies = crew(s).filter(
      (q) => q !== p && q.life !== 0 && at(s, q) === i,
    );
    if (allies.length) {
      for (const q of allies) {
        q.life = Math.min(100, (q.life ?? 100) + 25);
        q.cool = Math.max(now, (q.cool || 0) - 10);
      }
      p.support = now + 35;
    }
  }
  if (k === "relay") syncRelay(s, i);
  if (
    k === "lane" &&
    i === 8 &&
    v >= 0 &&
    v <= 4 &&
    v !== r.lane &&
    r.grid[0] &&
    !(r.steer > now)
  ) {
    r.lane = v;
    r.steer = now + (p.role === 0 ? 0.12 : 0.35);
    if (!(p.nav > now)) {
      reward(s, p, 0);
      p.nav = now + 8;
    }
  }
  if (
    k === "fire" &&
    i === 6 &&
    v >= 0 &&
    v <= 4 &&
    r.grid[2] &&
    !(r.shot > now)
  ) {
    r.aim = v;
    r.shot = now + (r.overdrive > now ? 0.75 : 1.5) / r.grid[2];
    shoot(
      s,
      p,
      v,
      (2 + s.laser + power(s, 2) + (p.role === 2 ? 2 : 0)) *
        (p.perks?.includes(2) ? 2 : 1) *
        ([0, 9].includes(p.role) ? 0.5 : 1),
    );
  }
  if (k === "part" && i === 12 && !p.part) {
    p.part = true;
    p.double = p.perks?.includes(4) || p.role === 1;
  }
  if (k === "pizza" && has(s, 7) && i === 12 && r.food && !(p.fast > now)) {
    r.food--;
    p.fast = now + 30;
  }
  if (k === "station" && !(p.use > now)) {
    if (i === 7 && r.grid[1]) {
      s.shield = Math.min(60, s.shield + r.grid[1] * 6);
      reward(s, p, 2);
    } else if (i === 2) {
      s.boost = now + 10;
      r.heat += 12;
    } else if (i === 12 && r.scrap && s.hp < hullLimit(s)) {
      r.scrap--;
      repair(s, -1);
    } else if (m === 4 || m === 14) r.heat = Math.max(0, r.heat - 40);
    else if (m === 5 || m === 11) p.life = 100;
    else if (m === 6) r.targets.shift();
    else if (m === 7) r.food += 2;
    else if (m === 8) {
      if (r.boss) r.boss.hp -= 6;
      else r.targets.shift();
      injure(p, 10);
    } else if (m === 9 && r.scrap) {
      r.scrap--;
      s.credits += 8;
      repair(s, -1);
    } else if (m === 10) {
      if (r.egg) r.research = true;
      else if (r.scrap) {
        r.scrap--;
        s.credits += 10;
      } else return;
    } else if (m === 13) r.dodge = now + 7;
    else return;
    p.use = now + 14;
  }
}
function damage(s, d) {
  const r = s.run;
  if (r.dodge > s.time || (r.paid && r.zone === 0 && !r.boss)) return;
  if (has(s, 3) && r.boss) r.boss.hp -= 2;
  d *= 1 + r.depth * 0.25 + (r.mode === 4 ? 0.5 : 0);
  s.hp = Math.max(0, s.hp - Math.max(0, d - s.shield));
  s.shield = Math.max(0, s.shield - d);
  s.hit = s.time + 0.45;
  if (!s.shield && s.broken.length < 3 && rand(r) < 0.28) breakRoom(s);
}
function breakRoom(
  s,
  i = pick(
    s.run,
    rooms(s).filter((x) => !s.broken.includes(x)),
  ),
) {
  if (i == null || s.broken.includes(i)) return;
  s.broken.push(i);
  if (has(s, 5)) s.credits += 15;
}
function bossMove(s, b) {
  const r = s.run;
  const phase = b.hp <= b.max / 2;
  b.lane = (b.lane + 1 + pick(r, [0, 1, 2])) % 5;
  b.next = s.time + (phase ? 7 : 12);
  if (b.kind === 0 && s.mods.length && r.stolen == null) {
    r.stolen = pick(r, s.mods).slot;
    breakRoom(s, r.stolen);
  }
  if (b.kind === 1) hazard(s, 2);
  if (b.kind === 2) {
    rewind(s);
    b.hp = Math.min(b.max, b.hp + 2);
  }
  if (b.kind === 3) {
    r.swallowed = true;
    hazard(s, 1);
  }
  if (b.kind === 4) damage(s, 5 + s.laser + power(s, 2));
  if (b.kind === 5) r.grid[pick(r, list(5))] = 0;
  if (phase) hazard(s, pick(r, [0, 2, 3]));
}
function beat(s) {
  const r = s.run,
    t = s.time,
    b = r.boss;
  const past = history.get(s) || [];
  past.push(
    structuredClone({
      ship: { hp: s.hp, shield: s.shield, broken: s.broken, dist: s.dist },
      run: { targets: r.targets, haz: r.haz, lane: r.lane },
    }),
  );
  if (past.length > 6) past.shift();
  history.set(s, past);
  r.beat++;
  const [eng, shield, guns, air] = r.grid;
  if (!offline(s, 7))
    s.shield = Math.min(60, s.shield + shield * 0.29 + power(s, 3) * 0.35);
  r.oxygen = Math.max(
    0,
    Math.min(
      100,
      r.oxygen +
        (air + power(s, 7) ? 2 : -3) -
        r.haz.filter((h) => h.k === 1).length * 3,
    ),
  );
  r.heat = Math.max(
    0,
    r.heat +
      power(s, 4) * 2 +
      Math.max(0, eng - 3) +
      Math.max(0, guns - 3) -
      (air ? 1 : 0),
  );
  if (r.heat >= 100) {
    hazard(s, 0);
    r.heat = 35;
    breakRoom(s);
  }
  if (r.zone === 5 && t >= r.drift) {
    r.lane = (r.lane + 1) % 5;
    r.drift = t + 10;
  }
  if (r.beat % 20 === 0) {
    if (r.ship === 4) s.hp -= 3;
    if (has(s, 1)) {
      if (rand(r) < 0.5) s.credits += 8;
      else s.shield = Math.min(60, s.shield + 15);
    }
    if (has(s, 2)) hazard(s, 4);
    if (has(s, 4) && r.food) {
      r.food--;
      s.hp = Math.min(hullLimit(s), s.hp + 12);
    }
    if (power(s, 14) && rand(r) < 0.6) hazard(s, 1);
    if (power(s, 7)) r.food++;
    if (has(s, 9))
      s.credits = Math.max(
        0,
        s.credits - crew(s).filter((p) => p.bot).length * 3,
      );
    if (power(s, 6) && s.broken.length) repair(s, s.broken[0]);
  }
  if (r.eater && r.beat % 10 === 0) r.grid[0] = Math.max(0, eng - 1);
  if (r.swallowed) {
    if (eng >= 4 || b?.hp <= 0) r.swallowed = false;
    else s.hp -= 1;
  }
  if (b?.hp > 0 && t >= b.next) bossMove(s, b);
  for (const h of [...r.haz]) {
    h.age++;
    if (h.k === 0) {
      s.hp -= 0.35;
      if (h.age % 13 === 0 && !r.doors.includes(h.i)) {
        const next = rooms(s).filter(
          (j) => adjacent(h.i, j) && !r.doors.includes(j),
        );
        if (next.length) hazard(s, 0, pick(r, next));
      }
    }
    if (h.k === 2 && h.age % 4 === 0) {
      const paths = crew(s)
        .map((q) => route(s, h.i, at(s, q)))
        .filter((x) => x.length)
        .sort((a, b) => a.length - b.length);
      if (paths[0]?.[1] != null) h.i = paths[0][1];
    }
    if (h.k === 4 && h.age % 6 === 0) r.grid[pick(r, [1, 2, 4])] = 0;
  }
  for (const p of crew(s)) {
    const i = at(s, p);
    p.life ??= p.role === 7 ? 70 : 100;
    if (p.life === 0) {
      p.down = (p.down || 0) + 1;
      if (
        s.mods.some((m) => m.slot === i && m.type === 5 && !offline(s, i)) ||
        (p.down >= 22 && r.mode !== 4)
      ) {
        p.life = 60;
        p.down = 0;
        delete p.carrier;
      }
      continue;
    }
    if (!r.oxygen && p.role !== 5) injure(p, 5);
    if (p.role === 5)
      p.battery = Math.max(
        0,
        Math.min(100, (p.battery ?? 100) + (i === 2 ? 8 : -1)),
      );
    if (p.role === 3 && r.heat > 70) injure(p, 2);
    if (r.zone === 3 && !stations.includes(i) && i >= 0) injure(p, 2);
    if (r.zone === 7 && eng < 3) injure(p, 1);
    for (const h of r.haz)
      if (h.i === i) injure(p, [4, 2, 5, p.role === 6 ? 6 : 1, 1][h.k]);
    if (
      p.life &&
      (crew(s).some((q) => q.life && q.perks?.includes(5) && at(s, q) === i) ||
        power(s, 11) ||
        s.mods.some((m) => m.type === 5 && m.slot === i && !offline(s, i)))
    )
      p.life = Math.min(
        p.role === 7 ? 70 : 100,
        p.life + (p.role === 2 ? 1 : 3),
      );
  }
  if (
    r.mode === 4 &&
    crew(s).some((p) => !p.bot) &&
    crew(s)
      .filter((p) => !p.bot)
      .every((p) => p.life === 0)
  )
    s.hp = 0;
  const drones = power(s, 6) + Number(!!r.pet) + Number(!!r.escort);
  if (drones && r.beat % 3 === 0)
    shoot(s, null, r.targets[0]?.lane ?? b?.lane ?? 0, drones * 2);
  if (
    guns &&
    !offline(s, 6) &&
    r.beat % 4 === 0 &&
    (s.ammo || r.beat % 12 === 0)
  ) {
    const target = r.targets[0]?.lane ?? b?.lane;
    if (target != null) {
      if (s.ammo) s.ammo--;
      shoot(s, null, target, 1 + s.laser + power(s, 2));
    }
  }
  if (r.beat % 8 === 0 && s.spares > 0 && s.hp < hullLimit(s)) {
    const v = Math.min(s.spares, 5);
    s.spares -= v;
    s.hp = Math.min(hullLimit(s), s.hp + v);
  }
}
export function stepRun(s, dt) {
  const r = s.run,
    t = s.time,
    b = r.boss;
  while (r.grid.reduce((a, b) => a + b) > capacity(s))
    r.grid[r.grid.indexOf(Math.max(...r.grid))]--;
  for (const p of crew(s)) {
    if (p.carrier) {
      const q = s.crew[p.carrier];
      if (q?.life) Object.assign(p, { x: q.x, y: q.y });
      else delete p.carrier;
    }
  }
  if (t >= s.next) {
    s.next = t + 1;
    beat(s);
  }
  if (t >= r.hazard) {
    hazard(s, pick(r, [0, 1, 2, 3, 4]));
    r.hazard = t + (r.mode === 6 ? 10 : r.zone === 8 ? 18 : 42);
  }
  if (t >= r.spawn && r.targets.length < 7) {
    const kind =
      b?.hp > 0 || [0, 11].includes(r.zone) ? 1 : pick(r, [0, 0, 1, 2]);
    r.targets.push({
      lane: pick(r, list(5)),
      x: 1,
      kind,
      hp: r.zone === 11 ? 5 : kind === 1 ? 3 : 2,
    });
    r.spawn = t + (r.mode === 6 ? 2 : b?.hp > 0 ? 3 : 5.5);
  }
  encounter(s, damage);
  for (const target of r.targets) {
    // Fighters lock on once. The tracer stays on its original lane.
    if (target.kind === 1 && target.x < 0.72 && !target.fired) {
      target.lock ??= r.lane;
      if (target.x < 0.48) {
        target.fired = true;
        if (target.lock === r.lane) damage(s, 6);
        target.lane = (target.lane + 1) % 5;
        target.flash = t + 0.24;
      }
    }
    target.x -= dt / (target.kind === 1 ? 6 : 8);
    if (target.x <= 0 && target.lane === r.lane)
      damage(s, target.kind === 2 ? 32 : 22);
  }
  r.targets = r.targets.filter((x) => x.x > 0);
  for (const due of s.rocks)
    r.targets.push({
      lane: pick(r, list(5)),
      x: Math.min(1, (due - t) / 8),
      kind: 0,
      hp: 2,
    });
  s.rocks = [];
  if (b && b.hp <= 0 && r.stolen != null) {
    repair(s, r.stolen);
    delete r.stolen;
  }
  if (s.hp <= 0) {
    if (has(s, 8) && r.mode !== 4) {
      r.relic = r.relic.filter((i) => i !== 8);
      s.hp = 35;
      hazard(s, 0, 2);
    } else {
      s.hp = 0;
      s.phase = "lost";
      s.turn++;
      return;
    }
  }
  if (r.stolen != null && b?.hp > 0 && !s.broken.includes(r.stolen))
    s.broken.push(r.stolen);
  const duration = [130, 165, 180, 145, 145, 145, 145][r.mode];
  const speed =
    (offline(s, 2) ? 0.48 : 1) *
    (r.ship === 1 ? 1.3 : 1) *
    (1 + power(s, 0) * 0.2) *
    (s.boost > t ? 1.6 : 1);
  s.dist = Math.min(
    b?.hp > 0 || r.swallowed ? 99 : 100,
    s.dist + (r.skip ? 100 : (dt * 100 * speed * r.grid[0]) / 3 / duration),
  );
  s.thrust = 100 - s.dist;
  if (s.dist >= 100) {
    s.event = null;
    finish(s);
  }
}

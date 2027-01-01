import { slots, departure, power, serviceTick, clearService } from "./ship.js";
export { slots, power };
import { ready } from "./charge.js";
import { helpers, resizeTeam } from "./crew.js";
import { prepare, deal } from "./pool.js";
import { economy, buy, market, contract, reward, rank } from "./trade.js";
import {
  sectors,
  distance,
  chart,
  reachable,
  shuffle,
  incident,
  resolve,
  scenarios,
} from "./routes.js";
import { stations, at, move as walk } from "./walk.js";
import {
  tickMission,
  startRun,
  order,
  decision,
  stepRun,
  enter,
  fitsModule,
  install,
} from "./expedition.js";
import { modules } from "./catalog.js";
export const parts = ["Turbine", "Panzerung", "Doppellaser", "Kondensator"];
export const bonus = [
  "+15 Kurspunkte pro Steueraufgabe",
  "+25 maximale Hülle, sofort +55 Hülle",
  "+1 Ziel pro Salve und +1 Salve pro Ladung",
  "+10 Schild pro Ladung, +5 alle 10 s",
];
parts.push(...modules.map((m) => m[0]));
bonus.push(...modules.map((m) => m[2]));
export const fresh = () => ({
  run: null,
  ...chart(),
  ...economy(),
  phase: "lobby",
  bags: null,
  boost: 0,
  gunner: 0,
  ammo: 0,
  spares: 0,
  crew: {},
  level: 1,
  thrust: 0,
  dist: 0,
  hp: 100,
  shield: 20,
  broken: [],
  mods: [],
  service: null,
  serviceAt: null,
  lastService: null,
  time: 0,
  rechargeAt: 10,
  next: 8,
  rocks: [],
  tasks: [0, 0, 0, 0, 0],
  turn: 0,
});
export function extendVoyage(s) {
  if (s.run) return;
  if (s.map.length >= sectors || ["win", "lost"].includes(s.phase)) return;
  s.map.push(...chart().map.slice(s.map.length));
  s.markets.push(...economy().markets.slice(s.markets.length));
}
export function act(s, id, a) {
  if (!a) return;
  extendVoyage(s);
  prepare(s);
  if (id === "host") {
    if (a.type === "team") {
      resizeTeam(s, a.delta);
      return;
    }
    if (a.type === "reset") {
      const crew = s.crew;
      for (const p of Object.values(crew))
        Object.assign(p, {
          xp: 0,
          support: 0,
          duty: null,
          perks: [],
          life: undefined,
          part: false,
          cool: 0,
          warp: 0,
          nav: 0,
          fast: 0,
          use: 0,
          battery: 100,
          carrier: null,
          down: 0,
          x: undefined,
          y: undefined,
          job: null,
          target: null,
          progress: 0,
          started: null,
        });
      Object.assign(s, fresh(), { crew, turn: s.turn + 1 });
      return;
    }
    if (s.phase === "away" && a.turn === s.turn) {
      if (a.type === "pause") s.run.away.paused = !s.run.away.paused;
      if (a.type === "recall" && !s.run.away.paused) s.run.away.duration = 0;
    }
    if (a.type === "pause" && ["flight", "pause"].includes(s.phase)) {
      s.phase = s.phase === "pause" ? "flight" : "pause";
      return;
    }
    if (a.type === "start" && s.phase === "lobby") {
      // Existing in-flight saves have no run object and retain their original rules.
      if (a.expedition) {
        startRun(s, a);
        return;
      }
      s.phase = "flight";
      s.turn++;
      return;
    }
  }
  if (a.turn !== s.turn) return;
  const player = s.crew[id];
  if (s.run && a.type === "op") {
    order(s, id, a);
    return;
  }
  if (s.run && (player?.life === 0 || (a.type === "solve" && !player?.bot)))
    return;
  if (a.type === "maintain") {
    if (
      s.phase === "flight" &&
      s.service &&
      s.service.slot === a.slot &&
      a.seq === s.service.seq &&
      at(s, player) === a.slot &&
      !player.path?.length &&
      !s.broken.includes(a.slot)
    ) {
      clearService(s);
      reward(s, player, -1);
    }
    return;
  }
  const skill = (k) => (player?.role === k ? rank(player) : 0);
  if (s.phase === "dock" && a.type === "buy") {
    buy(s, a.item);
    return;
  }
  if (s.phase === "map" && a.type === "route" && reachable(s, a.col)) {
    s.path.push(a.col);
    s.stock =
      market(s) === 2
        ? [0, 1, 2, 3]
        : market(s) === 1
          ? shuffle([0, 1, 2, 3]).slice(0, 2)
          : [];
    s.phase = "dock";
    s.turn++;
    return;
  }
  if (
    s.phase === "flight" &&
    s.event &&
    a.type === "event" &&
    a.station === scenarios[s.event.type][4] &&
    !s.broken.includes(stations[a.station])
  ) {
    const jump = s.event.type === 4;
    resolve(s, true);
    if (jump && s.run) s.dist = Math.min(99, s.dist + 35);
    reward(s, player, -1);
    s.credits += 15;
    return;
  }
  if (
    s.phase === "dock" &&
    ((s.run && a.type === "skip") ||
      (a.type === "build" &&
        slots(s).includes(a.slot) &&
        s.offers.includes(a.part) &&
        (!s.run || fitsModule(s, a.slot, a.part))))
  ) {
    if (a.type === "build") {
      install(s, a.slot, a.part);
      if (a.part === 1) s.hp = Math.min(100 + power(s, 1) * 25, s.hp + 55);
    }
    const start = departure(s);
    Object.assign(s, {
      ...start,
      boost: s.time + start.boost,
      phase: "flight",
      turn: s.turn + 1,
      level: s.level + 1,
      rechargeAt: s.time + 10,
      cell: 0,
      quest: contract(start),
      dist: 0,
      next: s.time + 6,
      due: s.time + 10,
      secondDone: false,
      event: null,
      outcome: null,
      rocks: [],
    });
    if (s.run) {
      if (a.part === 11 && a.type === "build") resizeTeam(s, 1);
      enter(s);
    }
    return;
  }
  if (
    s.phase === "flight" &&
    a.type === "repair" &&
    s.broken.includes(a.slot)
  ) {
    deal(s, 5);
    s.broken = s.broken.filter((x) => x !== a.slot);
    s.hp = Math.min(100 + power(s, 1) * 25, s.hp + 10 + 3 * skill(1));
    reward(s, player, -1);
    return;
  }
  const k = a.station;
  if (s.run && a.type === "bonus") {
    if (
      s.phase !== "flight" ||
      !player ||
      player.bot ||
      player.path?.length ||
      !Number.isInteger(k) ||
      k < 0 ||
      k >= stations.length ||
      s.tasks[k] !== a.seq ||
      at(s, player) !== stations[k] ||
      s.broken.includes(stations[k]) ||
      (s.event && scenarios[s.event.type][4] === k)
    )
      return;
    if (k === 0) s.dist = Math.max(s.dist, Math.min(99, s.dist + 5));
    if (k === 1) s.ammo = Math.min(4, s.ammo + 2);
    if (k === 2) s.shield = Math.min(60, s.shield + 20);
    if (k === 3)
      s.boost = Math.max(
        s.boost,
        Math.min(s.time + 30, Math.max(s.time, s.boost) + 12),
      );
    if (k === 4) s.spares = Math.min(60, s.spares + 20);
    s.credits += 5;
    reward(s, player, k);
    deal(s, k);
    s.tasks[k]++;
    s.flash = { id, k, end: s.time + 0.8 };
    return;
  }
  if (
    s.phase !== "flight" ||
    a.type !== "solve" ||
    ![0, 1, 2, 3, 4].includes(k) ||
    a.seq !== s.tasks[k]
  )
    return;
  if (s.broken.includes(stations[k])) return;
  if (ready(s, k)) return;
  if (k === 0)
    s.thrust = Math.min(
      100 - s.dist,
      s.thrust + 35 + skill(0) + 15 * power(s, 0),
    );
  if (k === 1) {
    s.ammo = Math.min(4, (s.ammo || 0) + 2 + power(s, 2));
    s.gunner = skill(2);
    fire(s);
  }
  if (k === 2)
    s.shield = Math.min(60, s.shield + 30 + 2 * skill(3) + 10 * power(s, 3));
  if (k === 3) s.boost = Math.max(s.time, s.boost) + 15;
  if (k === 4) {
    s.spares = Math.min(60, (s.spares || 0) + 30 + skill(1) * 3);
    mend(s);
  }
  reward(s, player, k);
  deal(s, k);
  s.tasks[k]++;
  s.flash = { id, k, end: s.time + 0.8 };
}
function fire(s) {
  if (!s.ammo || !s.rocks.length || s.broken.includes(6)) return;
  s.ammo--;
  s.rocks.splice(0, 1 + power(s, 2) + s.laser);
  s.credits += 2 + (s.gunner || 0);
  s.flash = { k: 1, end: s.time + 0.8 };
}
function mend(s) {
  if (!s.spares || s.broken.includes(12)) return;
  const amount = Math.max(0, Math.min(s.spares, 100 + 25 * power(s, 1) - s.hp));
  s.hp += amount;
  s.spares -= amount;
}
export function tick(s, dt) {
  extendVoyage(s);
  prepare(s);
  if (s.phase === "away") {
    tickMission(s, dt);
    return;
  }
  Object.values(s.crew).forEach((p, i) => walk(s, p, i, dt));
  if (s.phase === "decision") {
    decision(s, dt);
    return;
  }
  if (s.phase !== "flight") return;
  s.time += dt;
  if (s.run) {
    incident(s);
    if (s.phase === "lost" && s.run.relic.includes(8) && s.run.mode !== 4)
      s.phase = "flight";
    if (s.phase !== "flight") return;
    serviceTick(s);
    helpers(s, act);
    stepRun(s, dt);
    return;
  }
  s.rechargeAt ??= s.time + 10;
  if (s.time >= s.rechargeAt) {
    s.rechargeAt = s.time + 10;
    if (!s.broken.includes(7))
      s.shield = Math.min(60, s.shield + 5 * power(s, 3));
  }
  incident(s);
  if (s.phase === "flight") serviceTick(s);
  if (s.phase === "flight") helpers(s, act);
  if (s.phase !== "flight") return;
  if (s.boost > s.time && !s.thrust) s.boost += dt;
  const move = Math.min(
    s.thrust,
    (dt * (s.boost > s.time ? 5 : 3) * 100) / distance(s.level),
  );
  s.dist += move;
  s.thrust -= move;
  if (s.dist >= 99.999) {
    s.dist = 100;
    s.phase = s.level === s.map.length ? "win" : "map";
    s.credits += 15;
    s.offers = shuffle([0, 1, 2, 3]).slice(0, 3);
    s.event = null;
    s.turn++;
    return;
  }
  if (s.time >= s.next) {
    // Later sectors introduce paired targets and a final three-rock barrage.
    const count = s.level === 10 ? 3 : s.level >= 6 ? 2 : 1;
    for (let i = 0; i < count; i++) s.rocks.push(s.time + 7 + i * 1.25);
    s.rocks.sort((a, b) => a - b);
    s.next =
      s.time +
      Math.max(
        3.8,
        9 -
          s.level * 0.45 -
          0.5 * Object.values(s.crew).filter((p) => !p.bot).length,
      );
  }
  fire(s);
  mend(s);
  if (s.time >= s.rocks[0]) {
    s.rocks.shift();
    if (s.shield < 25) {
      const options = [...stations, ...s.mods.map((m) => m.slot)].filter(
        (x) => !s.broken.includes(x),
      );
      if (options.length)
        s.broken.push(options[Math.floor(Math.random() * options.length)]);
      if (s.service && s.broken.includes(s.service.slot)) clearService(s);
      s.hp = Math.min(s.hp, 100 + 25 * power(s, 1));
    }
    s.hp = Math.max(0, s.hp - Math.max(0, 25 - s.shield));
    s.shield = Math.max(0, s.shield - 25);
    s.hit = s.time + 0.45;
    if (!s.hp) {
      s.phase = "lost";
      s.turn++;
    }
  }
}

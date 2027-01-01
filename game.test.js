import { test } from "node:test";
import assert from "node:assert/strict";
import { act, tick, fresh, power, slots } from "./public/game.js";
function launch() {
  const s = fresh();
  act(s, "host", { type: "start" });
  return s;
}
const solve = (s, station) =>
  act(s, "pilot", {
    type: "solve",
    turn: s.turn,
    station,
    seq: s.tasks[station],
  });
test("Treffer, blockierte Station und Reparatur", () => {
  const s = launch();
  s.rocks = [0.1];
  tick(s, 0.2);
  assert.equal(s.hp, 95);
  const slot = s.broken[0],
    k = [8, 6, 7, 2, 12].indexOf(slot);
  solve(s, k);
  assert.equal(s.tasks[k], 0);
  act(s, "pilot", { type: "repair", turn: s.turn, slot });
  assert.deepEqual(s.broken, []);
  assert.equal(s.hp, 100);
});
test("Doppelte Nachrichten, Pause und Rechte", () => {
  const s = launch();
  solve(s, 0);
  act(s, "pilot", { type: "solve", station: 0, turn: s.turn, seq: 0 });
  assert.equal(s.thrust, 35);
  act(s, "pilot", { type: "pause" });
  tick(s, 1);
  assert.equal(s.dist, 3);
  act(s, "host", { type: "pause" });
  tick(s, 1);
  assert.equal(s.dist, 3);
});
test("Zehn Sektoren, neun Anbauten und Sieg", () => {
  const s = launch();
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 3; j++) solve(s, 0);
    for (let t = 0; t < 850 && s.phase === "flight"; t++) {
      tick(s, 0.1);
      if (s.event)
        act(s, "pilot", {
          type: "event",
          station: scenarios[s.event.type][4],
          turn: s.turn,
        });
      if (s.service && s.phase === "flight") {
        const { slot, seq } = s.service;
        s.crew.pilot = { ...s.crew.pilot, ...center(slot) };
        act(s, "pilot", { type: "maintain", turn: s.turn, slot, seq });
      }
      solve(s, 1);
    }
    if (i === 9) break;
    assert.equal(s.phase, "map");
    act(s, "pilot", {
      type: "route",
      col: [0, 1, 2].find((i) => reachable(s, i)),
      turn: s.turn,
    });
    assert.equal(s.phase, "dock");
    const part = i % 4;
    s.offers = [part];
    act(s, "pilot", { type: "build", turn: s.turn, slot: 7, part });
    assert.equal(s.mods.length, i);
    act(s, "pilot", {
      type: "build",
      turn: s.turn,
      slot: slots(s)[0],
      part,
    });
    assert.equal(power(s, part), Math.floor(i / 4) + 1);
  }
  assert.equal(s.phase, "win");
});
test("Schild verhindert Defekte und Laser räumt Asteroiden ab", () => {
  const s = launch();
  solve(s, 2);
  s.rocks = [0, 2];
  tick(s, 0.1);
  assert.equal(s.shield, 25);
  assert.equal(s.hp, 100);
  assert.equal(s.broken.length, 0);
  solve(s, 1);
  assert.deepEqual(s.rocks, []);
});
import { center, move, input, at, allowed } from "./public/walk.js";
import { scenarios, routeGraph, reachable, future } from "./public/routes.js";
test("Wege um Ecken und Bedienung vor Ort", () => {
  const s = launch(),
    p = {};
  move(s, p, 0, 0.1);
  for (const slot of [6, 12, 8, 2]) {
    input(s, p, { type: "go", slot, turn: s.turn });
    for (let i = 0; i < 30; i++) move(s, p, 0, 0.1);
    assert.equal(at(s, p), slot);
    assert.equal(allowed(s, p, { type: "solve", station: 0 }), slot === 8);
  }
});
test("Ereignis, Auftrag und Level", () => {
  const s = launch();
  s.crew.a = { role: 0 };
  s.quest = { k: 0, n: 0, goal: 2 };
  s.map[0][1] = 0; // Kein zufälliger Schubbonus vor dem Levelaufstieg.
  s.due = 0;
  tick(s, 0.1);
  act(s, "a", {
    type: "event",
    turn: s.turn,
    station: scenarios[s.event.type][4],
  });
  assert.equal(s.event, null);
  for (let i = 0; i < 5; i++)
    act(s, "a", { type: "solve", station: 0, seq: i, turn: s.turn });
  assert.equal(s.crew.a.xp, 4);
  assert.equal(s.credits, 75);
});
test("Route und einmaliger Kauf", () => {
  const s = launch();
  s.phase = "map";
  s.level = 2;
  s.path = [1, 1];
  s.markets[2][1] = 2;
  act(s, "host", { type: "route", col: 2, turn: s.turn });
  assert.equal(s.phase, "map");
  act(s, "host", { type: "route", col: 1, turn: s.turn });
  for (let i = 0; i < 2; i++)
    act(s, "host", { type: "buy", item: 1, turn: s.turn });
  assert.equal(s.credits, 12);
  assert.equal(s.shield, 60);
});
test("Unbehandelter Druckabfall blockiert ein System bis zur Reparatur", () => {
  const s = launch();
  s.map[0][1] = 5;
  s.next = 100;
  tick(s, 12);
  tick(s, 18);
  assert.equal(s.broken.length, 1);
  const slot = s.broken[0];
  act(s, "pilot", { type: "repair", turn: s.turn, slot });
  assert.deepEqual(s.broken, []);
});
import { catalog, pools, prepare, deal } from "./public/pool.js";
test("Alle 54 Minispiele sind erreichbar, kein Doppel beim Nachziehen", () => {
  assert.equal(catalog.length, 54);
  const s = launch();
  prepare(s);
  pools.forEach((pool, k) => {
    let last;
    for (let n = 0; n < 10; n++) {
      const drawn = new Set();
      for (let j = 0; j < pool.length; j++) {
        const game = s.bags[k][0];
        assert.notEqual(game, last);
        drawn.add(game);
        last = game;
        deal(s, k);
      }
      assert.deepEqual(drawn, new Set(pool));
    }
  });
});
test("Stationen ziehen nur bei erfolgreicher Aktion eine neue Aufgabe", () => {
  const s = launch();
  const first = structuredClone(s.bags);
  solve(s, 9);
  assert.deepEqual(s.bags, first);
  solve(s, 0);
  assert.deepEqual(s.bags[0], first[0].slice(1));
  s.broken = [6];
  act(s, "pilot", { type: "repair", slot: 6, turn: s.turn });
  assert.deepEqual(s.bags[5], first[5].slice(1));
});
import { bots } from "./public/crew.js";
test("NPCs sind nur vom Host steuerbar und belegen höchstens vier Plätze", () => {
  const s = launch();
  act(s, "pilot", { type: "team", delta: 1 });
  assert.equal(bots(s).length, 0);
  for (let i = 0; i < 6; i++) act(s, "host", { type: "team", delta: 1 });
  assert.equal(bots(s).length, 4);
  act(s, "host", { type: "team", delta: -1 });
  assert.equal(bots(s).length, 3);
});
test("Helfer laufen zum Steuer, geben Menschen Vorrang und stoppen in der Pause", () => {
  const s = launch();
  s.crew.host = { name: "Host", x: 164, y: 0 };
  act(s, "host", { type: "team", delta: 1 });
  for (let i = 0; i < 50; i++) tick(s, 0.1);
  assert.equal(s.thrust, 0);
  s.crew.host.x = 0;
  s.next = 100;
  s.due = null;
  for (let i = 0; i < 10; i++) tick(s, 0.1);
  assert.equal(s.thrust, 0);
  act(s, "host", { type: "pause" });
  for (let i = 0; i < 80; i++) tick(s, 0.1);
  assert.equal(s.thrust, 0);
  act(s, "host", { type: "pause" });
  for (let i = 0; i < 50; i++) tick(s, 0.1);
  assert.ok(s.dist > 0);
  assert.equal(s.tasks[0], 1);
  assert.notEqual(s.crew.npc0.target, 8);
});
test("NPC repariert vor Ort und kauft nichts in der Werft", () => {
  const s = launch();
  s.broken = [8];
  act(s, "host", { type: "team", delta: 1 });
  for (let i = 0; i < 55; i++) tick(s, 0.1);
  assert.deepEqual(s.broken, []);
  s.phase = "dock";
  const credits = s.credits;
  for (let i = 0; i < 100; i++) tick(s, 0.1);
  assert.equal(s.credits, credits);
  assert.equal(s.phase, "dock");
  assert.equal(s.mods.length, 0);
});
import { expansion } from "./public/expansion.js";
test("Jede neue Aufgabe hat einen deutschen und englischen Namen und ist an Bord spielbar", () => {
  assert.equal(new Set(catalog).size, catalog.length);
  assert.deepEqual(new Set(catalog), new Set(pools.flat()));
  for (const [id, [stations, ...strings]] of Object.entries(expansion)) {
    assert.equal(strings.length, 4);
    assert.ok(
      strings.every((value) => typeof value === "string" && value.trim()),
    );
    assert.ok(stations.length);
    for (const k of stations) assert.ok(pools[k].includes(id));
  }
  assert.ok(pools[0].includes("swipe"));
  assert.ok(pools[1].includes("asteroids"));
});
test("Live-Update ergänzt den alten Aufgabenvorrat genau einmal und behält die aktive Aufgabe", () => {
  const s = launch();
  s.bags = Object.fromEntries(
    pools.map((bag, k) => [k, bag.filter((id) => !expansion[id]).slice(0, 3)]),
  );
  delete s.catalogSize;
  const previous = structuredClone(s.bags);
  prepare(s);
  const once = structuredClone(s.bags);
  prepare(s);
  assert.deepEqual(s.bags, once);
  for (const [k, bag] of Object.entries(s.bags)) {
    assert.equal(bag[0], previous[k][0]);
    assert.deepEqual(
      new Set(bag),
      new Set([...previous[k], ...pools[k].filter((id) => expansion[id])]),
    );
  }
});

import { playback } from "./public/motion.js";
test("Späte Bewegungen überschreiben weder Stopp noch neues Handyziel", () => {
  const s = launch(),
    p = { x: 0, y: 0 };
  const walk = { type: "walk", turn: s.turn, dx: 1, dy: 0, moveId: 1 };
  input(s, p, { ...walk, dx: 0, moveId: 2 });
  input(s, p, walk);
  assert.equal(p.dx, 0);
  const go = { type: "go", turn: s.turn, owner: "host", slot: 2, moveId: 2 };
  input(s, p, go);
  input(s, p, { ...go, moveId: 1, slot: 6 });
  assert.equal(p.path.at(-1), 2);
});
test("Gast läuft sofort, ignoriert alte Position und gleicht mit dem Host ab", () => {
  const s = launch(),
    player = { x: 0, y: 0 };
  s.stamp = 1000;
  s.crew = { me: player };
  const view = playback("me", 95);
  view.receive(s, 0);
  view.command(s, { turn: s.turn, type: "walk", dx: 1, dy: 0, moveId: 1 }, 0);
  view.receive({ ...s, stamp: 1060 }, 60);
  assert.ok(Math.abs(view.view(s, 100).crew.me.x - 14.8) < 1e-6);
  assert.deepEqual(player, { x: 0, y: 0 });
  view.command(s, { turn: s.turn, type: "walk", dx: 0, dy: 0, moveId: 2 }, 100);
  const ack = {
    ...s,
    stamp: 1250,
    crew: { me: { x: 13, y: 0, moveId: 2, moveTime: 0 } },
  };
  view.receive(ack, 250);
  assert.equal(view.view(ack, 260).crew.me.x, 13);
});
test("Andere Figuren bewegen sich zwischen Paketen, auch bei schwankender Laufzeit", () => {
  const s = launch(),
    view = playback("me", 100);
  s.crew = { other: { x: 0, y: 0 } };
  s.stamp = 1000;
  view.receive(s, 0);
  const next = { ...s, crew: { other: { x: 14, y: 0 } }, stamp: 1100 };
  view.receive(next, 120);
  assert.equal(view.view(next, 150).crew.other.x, 7);
  assert.equal(view.view(next, 200).crew.other.x, 14);
});
import { charge, ready } from "./public/charge.js";
import { needs } from "./public/crew.js";
test("Vorräte laden, abriegeln und automatisch nutzen", () => {
  const s = launch();
  for (const k of [0, 1, 2, 3, 4]) {
    for (let i = 0; i < 5; i++) solve(s, k);
    assert.ok(ready(s, k));
  }
  assert.deepEqual(s.tasks, [3, 2, 2, 2, 2]);
  assert.equal(s.thrust, 100);
  assert.equal(s.ammo, 4);
  assert.equal(s.spares, 60);
  s.hp = 74;
  s.rocks = [1, 3];
  tick(s, 0.1);
  assert.equal(s.hp, 100);
  assert.equal(s.spares, 34);
  assert.equal(s.ammo, 3);
  assert.deepEqual(s.rocks, [3]);
  assert.ok(!needs(s).some((j) => j.slot === 6));
  tick(s, 0.1);
  assert.equal(charge(s, 1), 0.5);
  assert.equal(s.rocks.length, 0);
  assert.deepEqual(s.tasks, [3, 2, 2, 2, 2]);
});
test("Defekte sperren die Automatik, Reparatur reaktiviert sie", () => {
  const s = launch();
  solve(s, 1);
  solve(s, 4);
  s.hp = 80;
  s.rocks = [5];
  s.broken = [6, 12];
  tick(s, 0.1);
  assert.equal(s.hp, 80);
  assert.equal(s.rocks.length, 1);
  assert.equal(needs(s).find((j) => j.slot === 6).type, "repair");
  act(s, "pilot", { type: "repair", turn: s.turn, slot: 6 });
  tick(s, 0.1);
  assert.equal(s.rocks.length, 0);
  assert.equal(s.ammo, 1);
});

import { taskKey, reportTask, workingAt } from "./public/activity.js";
test("Nur offene Aufgaben zählen, PC und Handy melden unabhängig", () => {
  const s = launch(),
    p = { x: 0, y: 0 };
  s.stamp = 1000;
  assert.equal(workingAt(s, p), -1);
  reportTask(s, p, taskKey(s, 6), false, s.stamp);
  assert.equal(workingAt(s, p), -1);
  for (const phone of [false, true])
    reportTask(s, p, taskKey(s, 7), phone, s.stamp);
  reportTask(s, p, null, false, s.stamp);
  assert.equal(workingAt(s, p), 7);
  s.tasks[2]++;
  assert.equal(workingAt(s, p), -1);
  reportTask(s, p, taskKey(s, 7), true, s.stamp);
  s.stamp += 6100;
  assert.equal(workingAt(s, p), -1);
});
test("Reparatur, Aufbruch und NPC-Wege haben eigene Belegungszustände", () => {
  const s = launch(),
    p = { x: 0, y: 0 };
  s.stamp = 1000;
  reportTask(s, p, taskKey(s, 7), false, s.stamp);
  s.broken = [7];
  assert.equal(workingAt(s, p), -1);
  reportTask(s, p, taskKey(s, 7), false, s.stamp);
  assert.equal(workingAt(s, p), 7);
  p.path = [7, 8];
  assert.equal(workingAt(s, p), -1);
  const bot = { bot: true, job: "repair", target: 7, x: 0, y: 0 };
  assert.equal(workingAt(s, bot), -1);
  bot.started = 0;
  assert.equal(workingAt(s, bot), 7);
});
import { departure, supply, links } from "./public/ship.js";
import { extendVoyage } from "./public/game.js";
test("Kanten, passende Module und Defekte bestimmen die Startwerte", () => {
  const s = launch();
  assert.deepEqual(links(s, 1).sort(), [2, 6]);
  assert.equal(supply(s, 1, 0).boost, 12);
  assert.equal(supply(s, 1, 2).ammo, 2);
  assert.equal(supply(s, 3, 3).thrust, 30);
  assert.equal(supply(s, 13, 1).spares, 30);
  s.mods = [
    { slot: 1, type: 0 },
    { slot: 0, type: 2 },
  ];
  assert.deepEqual(departure(s), {
    boost: 12,
    ammo: 1,
    thrust: 0,
    shield: 26,
    spares: 0,
  });
  s.broken = [1];
  assert.deepEqual(departure(s), {
    boost: 0,
    ammo: 0,
    thrust: 0,
    shield: 20,
    spares: 0,
  });
  s.mods = [{ slot: 5, type: 2 }];
  s.broken = [6];
  assert.equal(departure(s).ammo, 0);
});
test("Vorschau trifft Startwerte, Vorräte bleiben gedeckelt", () => {
  const s = launch();
  s.phase = "dock";
  s.time = 18;
  s.offers = [3];
  s.cell = 20;
  s.boost = 47;
  s.ammo = 4;
  const next = departure({ ...s, mods: [{ type: 3, slot: 3 }] });
  act(s, "pilot", { type: "build", part: 3, slot: 3, turn: s.turn });
  assert.equal(s.thrust, next.thrust);
  assert.equal(s.thrust, 50);
  assert.equal(s.boost - s.time, next.boost);
  assert.equal(next.boost, 30);
  tick(s, 10);
  assert.equal(s.shield, 25);
});
test("Laufende kurze Reise einmalig erweitern, alte Routen behalten", () => {
  const s = launch();
  s.map.length = s.markets.length = 5;
  const old = structuredClone(s.map);
  extendVoyage(s);
  extendVoyage(s);
  assert.equal(s.map.length, 10);
  assert.equal(s.markets.length, 10);
  assert.deepEqual(s.map.slice(0, 5), old);
});
test("Zweite Reisehälfte hat längere Wege und einen zweiten Zwischenfall", () => {
  const s = launch();
  s.level = 6;
  s.due = null;
  s.thrust = 100;
  s.next = 200;
  tick(s, 1);
  assert.equal(s.dist, 1.5);
  s.dist = 50;
  tick(s, 0.1);
  assert.equal(s.event.type, s.map[5][2]);
  act(s, "pilot", {
    type: "event",
    station: scenarios[s.event.type][4],
    turn: s.turn,
  });
  tick(s, 0.1);
  assert.equal(s.event, null);
});

import { upkeepGames, hullLimit } from "./public/ship.js";
function maintenance(type = 0) {
  const s = launch();
  s.next = 1000;
  s.due = null;
  s.mods = [{ type, slot: 1 }];
  s.serviceAt = 0;
  tick(s, 0.1);
  return s;
}
test("Für jeden Anbau gibt es vier passende Wartungsspiele", () => {
  for (let i = 0; i < 4; i++) {
    const s = maintenance(i);
    assert.equal(new Set(upkeepGames[i]).size, 4);
    for (const kind of upkeepGames[i]) assert.ok(catalog.includes(kind));
    assert.ok(upkeepGames[i].includes(s.service.kind));
    assert.equal(needs(s).find((j) => j.slot === 1).type, "maintain");
  }
});
test("Bonus pausiert nach 25 Sekunden, nach 45 Sekunden ist Reparatur nötig", () => {
  const s = maintenance(1);
  s.hp = 125;
  tick(s, 24);
  assert.equal(power(s, 1), 1);
  act(s, "host", { type: "pause" });
  tick(s, 100);
  assert.equal(power(s, 1), 1);
  act(s, "host", { type: "pause" });
  tick(s, 1.1);
  assert.equal(s.hp, 100);
  assert.equal(hullLimit(s), 100);
  assert.equal(power(s, 1), 0);
  assert.equal(departure(s).ammo, 0);
  assert.deepEqual(s.broken, []);
  tick(s, 20);
  assert.equal(s.service, null);
  assert.deepEqual(s.broken, [1]);
  assert.equal(needs(s).find((j) => j.slot === 1).type, "repair");
  act(s, "pilot", { type: "repair", turn: s.turn, slot: 1 });
  assert.equal(power(s, 1), 1);
  assert.equal(departure(s).ammo, 1);
});
test("Nur Wartung vor Ort mit gültiger Aufgabe stellt den Bonus einmalig wieder her", () => {
  const s = maintenance();
  s.crew.a = center(7);
  const action = {
    type: "maintain",
    slot: 1,
    turn: s.turn,
    seq: s.service.seq,
  };
  tick(s, 26);
  assert.equal(power(s, 0), 0);
  assert.ok(!allowed(s, s.crew.a, action));
  act(s, "a", action);
  assert.ok(s.service);
  s.crew.a = center(1);
  act(s, "a", { ...action, seq: 7 });
  assert.ok(s.service);
  act(s, "a", action);
  act(s, "a", action);
  assert.equal(s.crew.a.xp, 1);
  assert.equal(power(s, 0), 1);
  assert.equal(s.service, null);
  s.mods.push({ slot: 3, type: 2 });
  tick(s, 44);
  assert.equal(s.service, null);
  tick(s, 2);
  assert.equal(s.service.slot, 3);
});
test("NPC übernimmt eine unbesetzte Wartungsaufgabe", () => {
  const s = maintenance(2);
  s.shield = 60;
  s.thrust = 50;
  act(s, "host", { type: "team", delta: 1 });
  for (let i = 0; i < 75; i++) tick(s, 0.1);
  assert.equal(s.service, null);
  assert.equal(s.lastService, 1);
});

test("Getrennte Pfade bleiben bis zur nächsten Verbindung gesperrt", () => {
  const s = launch();
  s.phase = "map";
  s.level = 2;
  s.path = [1, 0];
  const graph = routeGraph(s);
  assert.deepEqual([...future(graph, 1, 0)[2]], [0]);
  for (const col of [1, 2, -1, "0", null]) {
    act(s, "pilot", { type: "route", col, turn: s.turn });
    assert.equal(s.phase, "map");
    assert.deepEqual(s.path, [1, 0]);
  }
  act(s, "pilot", { type: "route", col: 0, turn: s.turn });
  assert.equal(s.phase, "dock");
  assert.deepEqual(s.path, [1, 0, 0]);
});
test("Alle Verzweigungen führen bis Sektor 10 und jede sichtbare Kante ist spielbar", () => {
  for (let mask = 0; mask < 8; mask++) {
    const s = launch();
    [2, 3, 6].forEach((row, i) => (s.map[row][0] = (mask >> i) & 1));
    const graph = routeGraph(s),
      seen = future(graph, 0, 1);
    assert.equal(seen.length, 10);
    assert.equal(seen[9].size, 3);
    function check(path, forks) {
      s.path = path;
      s.level = path.length;
      if (path.length === 10) {
        assert.ok(forks >= 3);
        return;
      }
      const exits = graph[path.length - 1][path.at(-1)];
      assert.ok(exits.length);
      assert.deepEqual(
        [0, 1, 2].filter((col) => reachable(s, col)),
        exits,
      );
      for (const col of exits)
        check([...path, col], forks + Number(exits.length > 1));
    }
    check([1], 0);
  }
});
test("Laufende Reisen behalten vor dem Update gewählte Verbindungen", () => {
  const s = launch();
  s.path = [1, 0, 1, 2, 1];
  s.level = s.path.length;
  const graph = routeGraph(s);
  for (let i = 1; i < s.path.length; i++)
    assert.ok(graph[i - 1][s.path[i - 1]].includes(s.path[i]));
  assert.ok(reachable(s, 1));
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, act, tick, slots } from "./public/game.js";
import {
  capacity,
  enter,
  fitsModule,
  install,
  valid,
} from "./public/expedition.js";
import { center, rooms, route, input, move, at } from "./public/walk.js";
import { reachable } from "./public/routes.js";
const send = (s, type, data = {}, id = "host") =>
  act(s, id, { type, turn: s.turn, ...data });
const op = (s, op, v = 0, delta = 0, id = "host") =>
  send(s, "op", { op, v, delta }, id);
function launch(mode = 1, ship = 1) {
  const s = fresh();
  s.crew.host = { name: "Pilot", role: 0 };
  send(s, "start", { expedition: true, mode, ship });
  return s;
}
test("Shared grid, physical stations and aiming", () => {
  const s = launch(),
    r = s.run;
  op(s, "grid", 2, 1);
  assert.equal(r.grid[2], 2);
  op(s, "grid", 1, -1);
  op(s, "grid", 2, 1);
  assert.equal(r.grid[2], 3);
  op(s, "lane", 4);
  assert.equal(r.lane, 4);
  r.targets = [{ lane: 4, x: 0.8, hp: 1 }];
  op(s, "fire", 4);
  assert.equal(r.targets.length, 1);
  Object.assign(s.crew.host, center(6));
  op(s, "fire", 4);
  assert.equal(r.kills, 1);
  op(s, "door", 7);
  assert.equal(route(s, 8, 6).length, 0);
  op(s, "door", 7);
  assert.equal(route(s, 8, 6).length, 3);
});
test("Reactor occupies corner, one disabled cell cuts power, sell clears footprint", () => {
  const s = launch(1, 0);
  assert(fitsModule(s, 1, 4));
  install(s, 1, 4);
  assert.equal(rooms(s).length, 8);
  assert.equal(capacity(s), 14);
  s.broken.push(5);
  assert.equal(capacity(s), 10);
  s.phase = "dock";
  op(s, "sell", 0);
  assert.equal(rooms(s).length, 5);
  assert(!s.broken.includes(5));
});
test("Parts, leaks, venting and injuries", () => {
  const s = launch(),
    p = s.crew.host;
  s.run.haz = [{ i: 8, k: 1, age: 0 }];
  op(s, "fix");
  assert.equal(s.run.haz.length, 1);
  Object.assign(p, center(12));
  op(s, "part");
  Object.assign(p, center(8));
  op(s, "fix");
  assert.equal(s.run.haz.length, 0);
  install(s, 9, 15);
  s.run.haz.push({ i: 8, k: 0, age: 0 });
  op(s, "vent", 8);
  assert.equal(p.life, 45);
  assert.equal(s.run.haz.length, 0);
});
test("Story votes are per owner, tied votes resolve, egg hatches after three jumps", () => {
  const s = launch(),
    r = s.run;
  s.crew.other = { role: 3 };
  s.level = 2;
  s.path = [1, 0];
  r.zones[1][0] = 1;
  enter(s);
  op(s, "vote", 0);
  op(s, "vote", 0);
  assert.equal(s.phase, "decision");
  op(s, "vote", 1, 0, "other");
  assert.equal(r.egg, 5);
  r.research = true;
  s.level = 5;
  r.zones[4][0] = 1;
  enter(s);
  assert.equal(r.pet, true);
  assert.equal(r.egg, 0);
});
test("Daily chart repeats, cooldown and perk selection are host authoritative", () => {
  const s = launch(5),
    other = launch(5);
  assert.deepEqual(s.run.zones, other.run.zones);
  assert.deepEqual(s.map, other.map);
  const p = s.crew.host;
  op(s, "perk", 0);
  assert(!p.perks);
  p.xp = 4;
  op(s, "perk", 0);
  op(s, "perk", 1);
  assert.deepEqual(p.perks, [0]);
  op(s, "ability");
  s.time = 3;
  op(s, "ability");
  assert.equal(p.cool, 40);
});
test("Rewind restores combat once, backup reactor fails in hardcore", () => {
  const s = launch();
  s.run.relic = [6, 8];
  for (let i = 0; i < 22; i++) tick(s, 0.5);
  s.hp = 10;
  op(s, "rewind");
  assert.equal(s.hp, 100);
  s.hp = 0;
  tick(s, 0.1);
  assert.equal(s.hp, 35);
  const h = launch(4);
  h.run.relic = [8];
  h.hp = 0;
  tick(h, 0.1);
  assert.equal(h.phase, "lost");
});
test("All voyage lengths, boss gates, choice queues and reachable forks survive serialisation", () => {
  for (let mode = 0; mode < 7; mode++) {
    let s = launch(mode),
      loops = 0;
    const length = s.run.length || 24;
    while (++loops < 300 && s.phase !== "win" && s.run.completed < length) {
      const r = s.run;
      if (s.phase === "decision")
        op(
          s,
          "vote",
          r.choice.options.find((i) => valid(s, i)),
        );
      else if (s.phase === "away") tick(s, 91);
      else if (s.phase === "flight") {
        if (r.boss) {
          s.dist = 99.99;
          tick(s, 0.5);
          assert.equal(s.phase, "flight");
          Object.assign(s.crew.host, center(6));
          r.boss.hp = 1;
          op(s, "fire", r.boss.lane);
          assert(r.boss.hp <= 0);
        }
        s.dist = 99.99;
        tick(s, 0.5);
      } else if (s.phase === "map")
        send(s, "route", { col: [0, 1, 2].find((i) => reachable(s, i)) });
      else if (s.phase === "dock") {
        const part = s.offers[0],
          slot = slots(s).find((i) => fitsModule(s, i, part));
        if (slot == null) send(s, "skip");
        else send(s, "build", { part, slot });
      } else assert.fail(s.phase);
      s = JSON.parse(JSON.stringify(s));
    }
    assert.equal(s.run.completed, length);
    if (mode !== 3) {
      while (s.phase === "decision") tick(s, 31);
      assert.equal(s.phase, "win");
    } else assert.notEqual(s.phase, "win");
  }
});
test("NPCs sustain a sector while real time advances", () => {
  const s = launch(1, 0);
  for (let i = 0; i < 3; i++) send(s, "team", { delta: 1 });
  for (let i = 0; i < 2500 && s.phase === "flight"; i++) tick(s, 0.1);
  assert.equal(s.phase, "map");
  assert(s.hp > 0);
});
test("A full crew, maximum footprint and active threats stay within the relay packet budget", () => {
  const s = launch(1, 0);
  for (let i = 0; i < 7; i++)
    s.crew["a".repeat(35) + i] = {
      name: "宇".repeat(16),
      role: 4,
      life: 100,
      perks: [1, 2, 3, 4],
      moveId: 12345678,
      phoneTask: { key: "12:1234:repair", until: Date.now() },
      seen: Date.now(),
      phone: Date.now(),
    };
  for (let i = 0; i < 10; i++) install(s, slots(s)[0], 5 + (i % 8));
  for (let i = 0; i < 50; i++) tick(s, 0.1);
  s.run.targets = Array.from({ length: 7 }, (_, lane) => ({
    lane,
    x: 0.45,
    kind: 1,
    hp: 3,
  }));
  assert(Buffer.byteLength(JSON.stringify({ state: s })) < 16384);
});
test("All boss abilities activate, the secret encounter requires both story flags", () => {
  for (let kind = 0; kind <= 5; kind++) {
    const s = launch(),
      r = s.run;
    s.level = 10;
    r.pass = r.research = true;
    r.zones[9][1] = 1;
    enter(s);
    assert.equal(r.boss.kind, 5);
    while (s.phase === "decision")
      op(
        s,
        "vote",
        r.choice.options.find((i) => valid(s, i)),
      );
    r.boss.kind = kind;
    r.boss.next = 0;
    r.boss.hp = r.boss.max / 2;
    install(s, 1, 7);
    for (let i = 0; i < 12; i++) tick(s, 0.5);
    assert(r.boss.next > 5);
    assert(s.hp > 0);
    if (kind === 0) assert.equal(r.stolen, 1);
    if (kind === 3) assert(r.swallowed);
    if (kind === 5) assert(r.grid.includes(0));
  }
});

function visit(s, i, id = "host") {
  op(s, "visit", i, 0, id);
  for (let n = 0; n < 100 && s.run.away.team[id].path.length; n++)
    tick(s, 0.06);
  op(s, "useAway", i, 0, id);
}
test("Station recovery requires bringing the cell, collecting the capsule and returning", () => {
  const s = launch();
  s.phase = "dock";
  const before = s.run.scrap;
  op(s, "salvage");
  op(s, "useAway", 12);
  assert(!s.run.away.cell);
  visit(s, 12);
  assert.equal(s.run.away.cell, "host");
  visit(s, 2);
  visit(s, 3);
  visit(s, 8);
  assert.equal(s.run.away.carrier, "host");
  visit(s, 6);
  tick(s, 0.1);
  assert.equal(s.phase, "dock");
  assert.equal(s.run.scrap, before + 4);
  assert.equal(s.run.awayResult.credits, 25);
  op(s, "salvage");
  assert.equal(s.phase, "dock");
});
test("Boarding relay lock expires, pause freezes the clock and success removes pirate fire", () => {
  const s = launch();
  s.phase = "decision";
  s.run.choice = { key: 2, left: 30, options: [0, 1, 2], votes: {} };
  op(s, "vote", 2);
  visit(s, 1);
  tick(s, 15);
  visit(s, 11);
  assert(!s.run.away.open);
  send(s, "pause");
  const time = s.run.away.time;
  tick(s, 85);
  assert.equal(s.run.away.time, time);
  send(s, "pause");
  visit(s, 1);
  visit(s, 8);
  visit(s, 6);
  tick(s, 0.1);
  assert.equal(s.phase, "flight");
  assert(s.run.paid);
  assert.equal(s.run.awayResult.credits, 40);
});
test("Lost carriers release objectives, recall cannot grant rewards", () => {
  const s = launch();
  s.phase = "dock";
  s.crew.second = { name: "Ada" };
  op(s, "salvage");
  visit(s, 12, "second");
  delete s.crew.second;
  tick(s, 0.1);
  assert(!s.run.away.cell);
  visit(s, 12);
  assert.equal(s.run.away.cell, "host");
  send(s, "recall");
  tick(s, 0.1);
  assert.equal(s.phase, "dock");
  assert(!s.run.awayResult.success);
});
test("Optional station games award one bonus even at full charge, without bypassing movement or emergencies", () => {
  const s = launch(),
    p = s.crew.host;
  tick(s, 0.1);
  const credits = s.credits;
  for (const [station, slot] of [8, 6, 7, 2, 12].entries()) {
    const a = { station, seq: s.tasks[station] };
    const previous = s.bags[station][0];
    Object.assign(p, center(slot), { path: [slot] });
    send(s, "bonus", a);
    assert.equal(s.tasks[station], 0);
    p.path = [];
    send(s, "bonus", a);
    send(s, "bonus", a);
    assert.equal(s.tasks[station], 1);
    assert.notEqual(s.bags[station][0], previous);
  }
  assert.equal(p.xp, 5);
  assert(
    s.dist >= 5 &&
      s.ammo === 2 &&
      s.shield >= 40 &&
      s.boost > 10 &&
      s.spares === 20,
  );
  assert(s.credits >= credits + 25);
  s.event = { type: 3, until: 20 };
  send(s, "bonus", { station: 4, seq: 1 });
  assert.equal(s.tasks[4], 1);
  s.event = null;
  send(s, "bonus", { station: 1, seq: 1 });
  assert.equal(s.tasks[1], 1);
});
test("A breach cannot pull a stationary player out of the shield room or interrupt a console", () => {
  const s = launch();
  s.run.zone = 5;
  for (const slot of rooms(s)) {
    s.run.haz = [{ i: slot, k: 1 }];
    for (const start of rooms(s)) {
      const p = { ...center(start), glide: s.time + 10, gx: -1, gy: 0 };
      input(s, p, { type: "go", slot, turn: s.turn });
      for (let j = 0; j < 125; j++) {
        move(s, p, 0, 0.06);
        s.time += 0.06;
      }
      assert.equal(at(s, p), slot);
      assert.equal(p.walking, false);
      assert.equal(p.path.length, 0);
    }
  }
});
import { objectives } from "./public/objectives.js";
const guideFor = (s) => objectives(s, s.crew.host, (i) => "Room " + i);
test("Guidance follows a leak from workshop pickup to the breach, respecting closed doors", () => {
  const s = launch(),
    r = s.run,
    p = s.crew.host;
  r.haz = [{ i: 7, k: 1, age: 0 }];
  r.doors = [7];
  assert.equal(guideFor(s)[0].action, "op.door.7");
  r.doors = [];
  assert.equal(guideFor(s)[0].action, "go12");
  Object.assign(p, center(12));
  assert.equal(guideFor(s)[0].action, "op.part.0");
  op(s, "part");
  assert.equal(guideFor(s)[0].action, "go7");
  Object.assign(p, center(7));
  assert.equal(guideFor(s)[0].action, "op.fix.1.7");
  send(s, "op", { op: "fix", v: 1, to: 7 });
  assert(!r.haz.length);
  assert(!p.part);
});
test("An alien moving between tap and receipt cannot cause the wrong fix", () => {
  const s = launch(),
    r = s.run;
  r.haz = [
    { i: 8, k: 0, age: 0 },
    { i: 8, k: 2, age: 0 },
  ];
  assert.equal(guideFor(s)[0].action, "op.fix.2.8");
  r.haz[1].i = 7;
  send(s, "op", { op: "fix", v: 2, to: 8 });
  assert.equal(r.haz.length, 2);
  assert.equal(guideFor(s)[0].label, "Feuer löschen");
  Object.assign(s.crew.host, center(7));
  send(s, "op", { op: "fix", v: 2, to: 7 });
  assert.equal(r.haz[0].k, 0);
  assert.equal(r.haz.length, 1);
});
test("Guidance honours a teammate's repair, then removes it when fixed", () => {
  const s = launch();
  s.run.haz = [];
  s.run.zone = 2;
  s.broken = [6, 2];
  s.crew.npc = {
    bot: true,
    job: "repair",
    target: 6,
    started: 1,
    name: "Nova",
    ...center(6),
  };
  assert.equal(guideFor(s)[0].slot, 2);
  assert(guideFor(s).some((j) => j.detail.includes("Nova")));
  s.broken = [2];
  assert(!guideFor(s).some((j) => j.id === "broken6"));
});
test("Relay sequence, timed volley and safe lane", () => {
  const s = launch(),
    r = s.run,
    p = s.crew.host;
  const b = (r.boss = { kind: 1, hp: 60, max: 100, lane: 1, next: 200 });
  r.spawn = 200;
  tick(s, 0.1);
  assert.deepEqual(b.relays, [2, 12]);
  op(s, "relay");
  assert.equal(b.relays.length, 2);
  for (const slot of [2, 12]) {
    Object.assign(p, center(slot));
    op(s, "relay");
  }
  assert.ok(b.exposed > s.time);
  b.hp = 28;
  tick(s, 0.1);
  assert.ok(b.lanes.includes(r.lane));
  Object.assign(p, center(8));
  op(s, "lane", (r.lane + 1) % 5);
  assert.ok(!b.lanes.includes(r.lane));
  b.strike = 0;
  const hit = s.hit;
  tick(s, 0.1);
  assert.equal(s.hit, hit);
  b.volley = 0;
  tick(s, 0.1);
  b.strike = 0;
  tick(s, 0.1);
  assert.ok(s.hit > s.time);
});
import {
  assignment,
  chapter,
  consequence,
  quote,
  manifest,
} from "./public/frontier.js";
test("Trading preserves old cargo, limits capacity, and enforces customs", () => {
  const s = launch(1, 3),
    r = s.run;
  s.phase = "dock";
  s.credits = 500;
  r.goods = 1;
  r.completed = 1;
  const price = quote(r, 2);
  op(s, "load", 2);
  op(s, "load", -1);
  assert.deepEqual(manifest(r), [1, 0, 1]);
  assert.equal(s.credits, 500 - price);
  op(s, "unload", 2);
  assert.equal(s.credits, 498);
  for (let i = 0; i < 6; i++) op(s, "load", 2);
  assert.equal(r.goods, 4);
  consequence(s, 6, 0, () => 0);
  assert.equal(r.goods, 1);
  assert.deepEqual(manifest(r), [1, 0, 0]);
});
test("Distress signal follows partner and decisions, allies help on arrival", () => {
  for (let partner = 0; partner < 3; partner++) {
    const s = launch(2),
      r = s.run;
    r.queue = [];
    chapter(s, 4);
    assert.equal(r.queue.shift(), 10);
    consequence(s, 10, partner);
    chapter(s, 6);
    assert.equal(r.queue.shift(), 11 + partner);
    consequence(s, 11 + partner, 0);
    assert.equal(r.fame[partner], 2);
    const before = [(s.shield = 0), r.food, r.scrap];
    chapter(s, 8);
    assert.equal(r.queue.shift(), 14);
    assert.ok([s.shield, r.food, r.scrap][partner] > before[partner]);
    consequence(s, 14, 1);
    chapter(s, 10);
    assert.equal(r.queue.shift(), 17);
  }
});
test("Role dispatch requires both stations and pays once, support has cooldown", () => {
  const s = launch(),
    p = s.crew.host;
  s.run.haz = [];
  s.broken = [];
  const cr = s.credits;
  op(s, "duty", 1);
  assert.equal(assignment(s, p).step, 0);
  op(s, "duty", 0);
  const slot = assignment(s, p).slot;
  assert.notEqual(slot, 8);
  Object.assign(p, center(slot));
  op(s, "duty", 1);
  op(s, "duty", 1);
  assert.equal(s.credits, cr + 15);
  assert.equal(p.xp, 2);
  assert.equal(s.boost, s.time + 12);
  s.crew.friend = { ...center(slot), life: 30, cool: s.time + 20 };
  op(s, "support");
  op(s, "support");
  assert.equal(s.crew.friend.life, 55);
  assert.equal(s.crew.friend.cool, s.time + 10);
});
test("Older runs can pick up the distress call without skipping its choices", () => {
  const s = launch(2),
    r = s.run;
  r.queue = [];
  chapter(s, 7);
  assert.equal(r.queue.shift(), 10);
  consequence(s, 10, 2);
  chapter(s, 8);
  assert.deepEqual(r.queue, [13]);
});
test("A route preview quotes the sale price after flying there", () => {
  const s = launch(),
    r = s.run;
  r.completed = 1;
  s.phase = "map";
  s.offers = [1, 2, 3];
  const col = [0, 1, 2].find((i) => reachable(s, i));
  const expected = quote(r, 1, r.zones[1][col], 2) - 2;
  send(s, "route", { col });
  send(s, "skip");
  assert.equal(s.level, 2);
  r.completed = 2;
  s.phase = "dock";
  r.goods = 1;
  r.freight = [0, 1, 0];
  const before = s.credits;
  op(s, "unload", 1);
  assert.equal(s.credits - before, expected);
});
test("Daily runs exclude starting kits", () => {
  for (const mode of [5, 1]) {
    const s = fresh();
    s.crew.host = { name: "Pilot", role: 0 };
    send(s, "start", { expedition: true, mode, ship: 1, kit: 3 });
    assert.equal(!!s.run.escort, mode !== 5);
  }
});

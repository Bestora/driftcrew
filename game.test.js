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
  assert.equal(s.thrust, 10);
  act(s, "pilot", { type: "pause" });
  tick(s, 1);
  assert.equal(s.dist, 3);
  act(s, "host", { type: "pause" });
  tick(s, 1);
  assert.equal(s.dist, 3);
});
test("Fünf Sektoren, vier Anbauten und Sieg", () => {
  const s = launch();
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 10; j++) solve(s, 0);
    for (let t = 0; t < 350; t++) {
      tick(s, 0.1);
      if (s.event)
        act(s, "pilot", {
          type: "event",
          station: scenarios[s.event.type][4],
          turn: s.turn,
        });
      solve(s, 1);
    }
    if (i === 4) break;
    assert.equal(s.phase, "map");
    act(s, "pilot", { type: "route", col: 1, turn: s.turn });
    assert.equal(s.phase, "dock");
    s.offers = [i];
    act(s, "pilot", { type: "build", turn: s.turn, slot: 7, part: i });
    assert.equal(s.mods.length, i);
    act(s, "pilot", {
      type: "build",
      turn: s.turn,
      slot: slots(s)[0],
      part: i,
    });
    assert.equal(power(s, i), 1);
  }
  assert.equal(s.phase, "win");
});
test("Schild verhindert Defekte und Laser räumt Asteroiden ab", () => {
  const s = launch();
  solve(s, 2);
  s.rocks = [0, 2];
  tick(s, 0.1);
  assert.equal(s.shield, 10);
  assert.equal(s.hp, 100);
  assert.equal(s.broken.length, 0);
  solve(s, 1);
  assert.deepEqual(s.rocks, []);
});
import { move, input, at, allowed } from "./public/walk.js";
import { scenarios } from "./public/routes.js";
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
  s.quest = { k: 0, n: 0, goal: 5 };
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
  assert.equal(s.crew.a.xp, 6);
  assert.equal(s.credits, 75);
});
test("Route und einmaliger Kauf", () => {
  const s = launch();
  s.phase = "map";
  s.path = [0];
  s.markets[1][1] = 2;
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

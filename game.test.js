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
    k = [8, 6, 7].indexOf(slot);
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
      solve(s, 1);
    }
    if (i === 4) break;
    assert.equal(s.phase, "dock");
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

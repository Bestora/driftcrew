export const parts = ["Turbine", "Panzerung", "Doppellaser", "Kondensator"];
export const bonus = [
  "+25 % Schub",
  "+25 Hülle & Reparatur",
  "+1 Treffer pro Salve",
  "+10 Schild pro Ladung",
];
export const fresh = () => ({
  phase: "lobby",
  crew: {},
  level: 1,
  thrust: 0,
  dist: 0,
  hp: 100,
  shield: 20,
  broken: [],
  mods: [],
  time: 0,
  next: 8,
  rocks: [],
  tasks: [0, 0, 0],
  turn: 0,
});
export const power = (s, type) =>
  s.mods.filter((m) => m.type === type && !s.broken.includes(m.slot)).length;
export const slots = (s) =>
  Array.from({ length: 15 }, (_, i) => i).filter(
    (i) =>
      ![6, 7, 8, ...s.mods.map((m) => m.slot)].includes(i) &&
      [6, 7, 8, ...s.mods.map((m) => m.slot)].some(
        (j) =>
          Math.abs((i % 5) - (j % 5)) +
            Math.abs(Math.floor(i / 5) - Math.floor(j / 5)) ===
          1,
      ),
  );
export function act(s, id, a) {
  if (!a) return;
  if (id === "host") {
    if (a.type === "reset") {
      const crew = s.crew;
      Object.assign(s, fresh(), { crew, turn: s.turn + 1 });
      return;
    }
    if (a.type === "pause" && ["flight", "pause"].includes(s.phase)) {
      s.phase = s.phase === "pause" ? "flight" : "pause";
      return;
    }
    if (a.type === "start" && s.phase === "lobby") {
      s.phase = "flight";
      s.turn++;
      return;
    }
  }
  if (a.turn !== s.turn) return;
  if (
    s.phase === "dock" &&
    a.type === "build" &&
    slots(s).includes(a.slot) &&
    [0, 1, 2, 3].includes(a.part)
  ) {
    s.mods.push({ type: a.part, slot: a.slot });
    if (a.part === 1) s.hp = Math.min(100 + power(s, 1) * 25, s.hp + 55);
    Object.assign(s, {
      phase: "flight",
      turn: s.turn + 1,
      level: s.level + 1,
      thrust: 0,
      dist: 0,
      next: s.time + 6,
      rocks: [],
    });
    return;
  }
  if (
    s.phase === "flight" &&
    a.type === "repair" &&
    s.broken.includes(a.slot)
  ) {
    s.broken = s.broken.filter((x) => x !== a.slot);
    s.hp = Math.min(100 + power(s, 1) * 25, s.hp + 10);
    return;
  }
  const k = a.station;
  if (
    s.phase !== "flight" ||
    a.type !== "solve" ||
    ![0, 1, 2].includes(k) ||
    a.seq !== s.tasks[k]
  )
    return;
  if (s.broken.includes([8, 6, 7][k])) return;
  if (k === 0)
    s.thrust = Math.min(100 - s.dist, s.thrust + 10 + 2.5 * power(s, 0));
  if (k === 1 && !s.rocks.length) return;
  if (k === 1) s.rocks.splice(0, 1 + power(s, 2));
  if (k === 2) s.shield = Math.min(60, s.shield + 15 + 10 * power(s, 3));
  s.tasks[k]++;
  s.flash = { id, k, end: s.time + 0.8 };
}
export function tick(s, dt) {
  if (s.phase !== "flight") return;
  s.time += dt;
  const move = Math.min(s.thrust, dt * 3);
  s.dist += move;
  s.thrust -= move;
  if (s.dist >= 99.999) {
    s.dist = 100;
    s.phase = s.level === 5 ? "win" : "dock";
    s.turn++;
    return;
  }
  if (s.time >= s.next) {
    s.rocks.push(s.time + 7);
    s.next =
      s.time + Math.max(1.6, 6 - s.level - 0.6 * Object.keys(s.crew).length);
  }
  if (s.time >= s.rocks[0]) {
    s.rocks.shift();
    if (s.shield < 25) {
      const options = [6, 7, 8, ...s.mods.map((m) => m.slot)].filter(
        (x) => !s.broken.includes(x),
      );
      if (options.length)
        s.broken.push(options[Math.floor(Math.random() * options.length)]);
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

import { hullLimit } from "./ship.js";
export const sectors = 10;
export const distance = (level) =>
  level === 10 ? 250 : level >= 6 ? 200 : level >= 4 ? 140 : 100;
export const secondEvent = (s, row, col) =>
  row >= 5 ? s.map[row][(col + 1) % 3] : null;
export const scenarios = [
  [
    "Kühlmittelleck",
    "Coolant leak",
    "Maschinenraum · Ventil schließen, sonst −20 Hülle",
    "Engine · Close the valve or lose 20 hull",
    3,
    "#ffb74e",
    "♨",
  ],
  [
    "Sonnensturm",
    "Solar storm",
    "Schild · Frequenz einstellen, sonst Schildverlust und −10 Hülle",
    "Shield · Tune frequencies or lose shield and 10 hull",
    2,
    "#b796ff",
    "☀",
  ],
  [
    "Meteoritenschauer",
    "Meteor shower",
    "Laser · Optik reinigen, sonst drei Asteroiden",
    "Laser · Clean optics or face three asteroids",
    1,
    "#ff8767",
    "☄",
  ],
  [
    "Rettungskapsel",
    "Escape pod",
    "Werkstatt · Kabel verbinden für +35 Hülle",
    "Workshop · Connect wires for +35 hull",
    4,
    "#67f0bc",
    "✚",
  ],
  [
    "Sprungfenster",
    "Jump window",
    "Steuer · Zündung ordnen für +35 % Kurs",
    "Helm · Sequence ignition for +35% course",
    0,
    "#61d6ff",
    "✧",
  ],
  [
    "Druckabfall",
    "Pressure drop",
    "Werkstatt · Druck aufbauen, sonst bricht ein Modul",
    "Workshop · Pump pressure or a system breaks",
    4,
    "#ff81b1",
    "↓",
  ],
];
export const jobs = ["valve", "tune", "clean", "wires", "order", "pump"];
export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function chart() {
  return {
    map: Array.from({ length: sectors }, () =>
      shuffle([0, 1, 2, 3, 4, 5]).slice(0, 3),
    ),
    path: [1],
    due: 12,
    event: null,
    outcome: null,
    offers: [],
  };
}
// Each row lists the exits from its left, middle and right nodes. Use the
// shared scenario rolls so every client (including old saves) gets the same graph.
export function routeGraph(s) {
  const split = (row) => s.map[row][0] % 2;
  const merge = (row) => [[0], [split(row) ? 0 : 2], [2]];
  const fork = () => [[0, 1], [], [1, 2]];
  const straight = () => [[0], [1], [2]];
  const graph = [
    [[], [0, 1, 2], []],
    straight(),
    split(2) ? [[0, 1], [1, 2], [2]] : [[0], [0, 1], [1, 2]],
    merge(3),
    fork(),
    straight(),
    merge(6),
    fork(),
    [[0], [0, 1, 2], [2]],
  ];
  // Keep the flown prefix of journeys that started before branching routes.
  for (let row = 0; row < s.path.length; row++) {
    const col = s.path[row],
      next = s.path[row + 1],
      exits = graph[row]?.[col];
    if (!exits) continue;
    if (next != null && !exits.includes(next)) exits.push(next);
    if (!exits.length) exits.push(1);
  }
  return graph;
}
export function future(graph, row, col) {
  const paths = graph.map(() => new Set());
  paths.push(new Set());
  paths[row].add(col);
  for (let i = row; i < graph.length; i++)
    for (const from of paths[i])
      for (const to of graph[i][from]) paths[i + 1].add(to);
  return paths;
}
export const reachable = (s, col) =>
  s.path.length === s.level &&
  !!routeGraph(s)[s.level - 1]?.[s.path.at(-1)]?.includes(col);
export function incident(s) {
  if (s.due != null && s.time >= s.due && !s.event) {
    s.due = null;
    s.event = { type: s.map[s.level - 1][s.path.at(-1)], until: s.time + 17 };
  }
  if (s.event && s.time >= s.event.until) resolve(s, false);
  if (
    s.phase === "flight" &&
    s.level >= 6 &&
    s.dist >= 50 &&
    !s.event &&
    !s.secondDone &&
    s.due == null
  ) {
    s.secondDone = true;
    s.event = {
      type: secondEvent(s, s.level - 1, s.path.at(-1)),
      until: s.time + 17,
    };
  }
}
export function resolve(s, success) {
  const i = s.event.type;
  if (success) {
    if (i === 3) s.hp = Math.min(hullLimit(s), s.hp + 35);
    if (i === 4) s.thrust = Math.min(100 - s.dist, s.thrust + 35);
  } else {
    if (i === 0) s.hp -= 20;
    if (i === 1) {
      s.shield = 0;
      s.hp -= 10;
    }
    if (i === 2) {
      s.rocks.push(s.time + 7, s.time + 9, s.time + 11);
      s.rocks.sort((a, b) => a - b);
    }
    if (i === 5) {
      const x = shuffle([6, 7, 8, 2, 12, ...s.mods.map((m) => m.slot)]).find(
        (x) => !s.broken.includes(x),
      );
      if (x != null) s.broken.push(x);
    }
    if (s.hp <= 0) {
      s.hp = 0;
      s.phase = "lost";
      s.turn++;
    }
  }
  s.outcome = { success, until: s.time + 3 };
  s.event = null;
}

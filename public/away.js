import { at, center, input, move } from "./walk.js";

// Local deck coordinates leave the crew and all ship timers untouched.
export const cells = [1, 2, 3, 6, 7, 8, 11, 12, 13];
export const floor = (a) => ({
  phase: "flight",
  turn: 0,
  time: a.time,
  mods: [1, 3, 11, 13].map((slot) => ({ slot })),
});
export function board(s, pirate, fromDock = false) {
  const r = s.run;
  r.away = {
    pirate,
    fromDock,
    time: 0,
    duration: pirate ? 75 : 90,
    team: {},
    switches: {},
    cache: false,
    open: false,
    shield: 100,
    alarm: 7,
    warning: pirate ? 1 : 12,
    step: 0,
  };
  r.choice = null;
  s.phase = "away";
  s.turn++;
  sync(s);
}
function sync(s) {
  const a = s.run.away;
  for (const id of Object.keys(a.team)) if (!s.crew[id]) delete a.team[id];
  for (const id of Object.keys(s.crew)) {
    a.team[id] ??= { ...center(6), path: [], face: 1 };
  }
  for (const key of ["carrier", "cell"])
    if (a[key] && !a.team[a[key]]) a[key] = null;
}
export function objective(a) {
  if (a.carrier) return [6];
  if (a.open) return [8];
  if (!a.pirate) return [a.cell ? 2 : 12];
  return [1, 11].filter((i) => !(a.switches[i] > a.time));
}
function runTo(a, p, slot) {
  input(floor(a), p, { type: "go", slot, turn: 0 });
}
function flip(a, i) {
  a.switches[i] = a.time + 14;
  if ([1, 11].every((n) => a.switches[n] > a.time)) a.open = true;
}
export function interact(s, id, cmd) {
  const a = s.run.away,
    p = a.team[id];
  if (!p || s.crew[id]?.bot) return;
  if (cmd.op === "stride") {
    input(floor(a), p, { turn: 0, type: "walk", dx: cmd.v, dy: cmd.delta });
    return;
  }
  if (cmd.op === "visit" && cells.includes(cmd.v)) {
    runTo(a, p, cmd.v);
    return;
  }
  if (cmd.op !== "useAway" || p.path?.length) return;
  const i = at(floor(a), p);
  if (i !== cmd.v) return;
  if (i === 6 && a.carrier === id) a.done = true;
  else if (i === 8 && a.open && !a.carrier) a.carrier = id;
  else if (i === 3 && !a.cache) a.cache = true;
  else if (i === 13 && !a.med) {
    a.med = true;
    a.shield = Math.min(100, a.shield + 35);
  } else if (i === 7 && !(a.jam > a.time)) {
    a.jam = a.time + 18;
    a.alarm += 5;
  } else if (!a.open) {
    if (a.pirate && [1, 11].includes(i)) flip(a, i);
    if (!a.pirate && i === 12 && !a.cell) a.cell = id;
    if (!a.pirate && i === 2 && a.cell === id) {
      a.cell = null;
      a.open = true;
    }
  }
}
export function awayTick(s, dt) {
  const r = s.run,
    a = r.away;
  sync(s);
  if (a.paused) return;
  a.time += dt;
  const map = floor(a);
  for (const [id, p] of Object.entries(a.team)) {
    if (s.crew[id].bot) {
      const goal = a.pirate && !a.open ? 1 : 7;
      if (!p.path.length && at(map, p) !== goal) runTo(a, p, goal);
      if (goal === 1 && at(map, p) === 1) flip(a, 1);
    }
    move(map, p, 0, dt);
  }
  if (a.time >= a.alarm) {
    const caught = Object.entries(a.team).filter(
      ([id, p]) => !s.crew[id].bot && at(map, p) === a.warning,
    );
    a.shield -= caught.length ? 25 : 5;
    a.flash = a.time + 0.5;
    const loop = a.pirate
      ? [1, 2, 7, 11, 12, 8, 3, 6]
      : [12, 7, 2, 3, 8, 13, 11, 6];
    a.warning = loop[++a.step % loop.length];
    a.alarm = a.time + (a.pirate ? 4 : 5);
  }
  if (!a.done && a.shield > 0 && a.time < a.duration) return;
  const success = !!a.done,
    credits = success ? (a.pirate ? 40 : 0) + (a.cache ? 25 : 0) : 0;
  if (success) {
    s.credits += credits;
    if (a.pirate) r.paid = true;
    else if (a.fromDock) {
      r.scrap += 4;
      r.food += 2;
    } else r.queue.push(9);
    for (const p of Object.values(s.crew)) if (!p.bot) p.xp = (p.xp || 0) + 2;
  } else if (!a.fromDock) {
    for (const p of Object.values(s.crew))
      if (!p.bot) p.life = Math.max(1, (p.life ?? 100) - 15);
  }
  r.awayResult = {
    success,
    credits,
    pirate: a.pirate,
    fromDock: a.fromDock,
    until: s.time + 10,
  };
  if (a.fromDock) r.after = "dock";
  delete r.away;
  return true;
}

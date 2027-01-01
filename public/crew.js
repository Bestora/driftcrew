import { hullLimit } from "./ship.js";
import { stations, at, input, allowed } from "./walk.js";
import { scenarios } from "./routes.js";

const team = [
  ["Pip", 1, 3, 4],
  ["Nova", 2, 1, 2],
  ["Miso", 0, 4, 3],
  ["Klee", 3, 2, 5],
  ["Orbit", 5, 3, 2],
];
export function bots(s) {
  return Object.entries(s.crew).filter(([, p]) => p.bot);
}
export function resizeTeam(s, delta) {
  const n = bots(s).length;
  if (delta === -1 && n) delete s.crew["npc" + (n - 1)];
  if (
    delta !== 1 ||
    n >=
      (s.mods.some((m) => m.type === 11 && !s.broken.includes(m.slot))
        ? 5
        : 4) ||
    Object.keys(s.crew).length >= 8
  )
    return;
  const [name, role, skin, gear] = team[n];
  s.crew["npc" + n] = { name, role, skin, gear, bot: true, xp: 0, station: 2 };
}
export function needs(s) {
  const jobs = [];
  function add(slot, type, urgency) {
    if (jobs.some((j) => j.slot === slot)) return;
    jobs.push({ slot, type, urgency, station: stations.indexOf(slot) });
  }
  const trouble = s.event ? stations[scenarios[s.event.type][4]] : -1;
  for (const slot of s.broken)
    add(
      slot,
      "repair",
      slot === trouble || slot === 8 ? 130 : slot === 6 ? 110 : 78,
    );
  if (s.service)
    add(s.service.slot, "maintain", s.time >= s.service.until ? 102 : 62);
  if (trouble >= 0)
    add(trouble, "event", s.event.until - s.time < 8 ? 125 : 89);
  if (s.run) {
    if (s.run.targets.length || s.run.boss?.hp > 0) add(6, "gun", 92);
    for (const h of s.run.haz) add(h.i, "clear", 100);
    if (s.shield < 20) add(7, "solve", 66);
    return jobs;
  }
  if (s.rocks.length && !s.ammo)
    add(6, "solve", s.rocks[0] - s.time < 5 ? 120 : 95);
  if (s.thrust + s.dist < 99.99 && s.thrust < 9)
    add(8, "solve", s.thrust < 3 ? 94 : 60);
  if (s.shield < 25) add(7, "solve", 85);
  const cap = hullLimit(s);
  if (s.hp < cap && !s.spares) add(12, "solve", s.hp < 38 ? 117 : 68);
  if (s.boost < s.time && s.thrust > 6) add(2, "solve", 35);
  return jobs;
}
export function helpers(s, act) {
  const team = bots(s);
  if (!team.length) return;
  // People have first dibs, including rooms they're walking towards.
  const taken = new Set();
  for (const p of Object.values(s.crew))
    if (!p.bot) {
      taken.add(at(s, p));
      if (p.path?.length) taken.add(p.path.at(-1));
    }
  const jobs = needs(s).filter((j) => !taken.has(j.slot));
  // Keep accepted jobs stable so urgent events cannot make two bots oscillate.
  for (const [id, p] of team) {
    const job = jobs.find((j) => j.slot === p.target && j.type === p.job);
    if (!job || p.jobTurn !== s.turn) {
      p.target = null;
      p.job = null;
      p.started = null;
      p.progress = 0;
      continue;
    }
    taken.add(job.slot);
  }
  for (const [id, p] of team) {
    if (p.life === 0) continue;
    if (p.target == null) {
      const score = (j) =>
        j.urgency +
        (j.slot === [8, 12, 6, 7][p.role] ? 9 : 0) +
        (j.slot === at(s, p) ? 6 : 0);
      const job = jobs
        .filter((j) => !taken.has(j.slot))
        .sort((a, b) => score(b) - score(a))[0];
      if (!job) continue;
      p.target = job.slot;
      p.job = job.type;
      p.jobTurn = s.turn;
      p.station = Math.max(0, job.station);
      taken.add(job.slot);
      input(s, p, { type: "go", slot: job.slot, turn: s.turn });
    }
    if (p.path?.length || at(s, p) !== p.target) continue;
    p.started ??= s.time;
    const duration =
      p.job === "repair"
        ? 2.8
        : p.job === "event"
          ? 3.2
          : p.station === 1
            ? 1.8
            : 2.55;
    p.progress = Math.min(
      1,
      ((s.time - p.started) / duration) *
        (s.run?.relic.includes(9) && s.credits ? 2 : 1),
    );
    if (p.progress < 1) continue;
    const a = {
      type: p.job,
      slot: p.target,
      station: p.station,
      turn: s.turn,
      seq: p.job === "maintain" ? s.service?.seq : s.tasks[p.station],
    };
    if (p.job === "clear") {
      p.part = true;
      Object.assign(a, { type: "op", op: "fix", v: 0 });
    }
    if (p.job === "gun")
      Object.assign(a, {
        type: "op",
        op: "fire",
        v: s.run.targets[0]?.lane ?? s.run.boss?.lane,
      });
    if (allowed(s, p, a)) act(s, id, a);
    p.target = null;
    p.job = null;
    p.started = null;
    p.progress = 0;
  }
}

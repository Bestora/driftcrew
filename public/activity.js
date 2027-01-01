import { at, stations } from "./walk.js";
import { scenarios } from "./routes.js";

export function taskKey(s, room) {
  const k = stations.indexOf(room);
  const job = s.broken.includes(room)
    ? "repair"
    : s.service?.slot === room
      ? "maintain" + s.service.seq
      : s.event && scenarios[s.event.type][4] === k
        ? "event" + s.event.type
        : s.tasks[k];
  return [room, s.turn, job].join(":");
}

// PC and paired phone renew separately. Use the host clock even for remote players.
export function reportTask(s, p, key, phone, now) {
  if (!p || key === undefined) return;
  const field = phone ? "phoneTask" : "pcTask";
  const room = at(s, p);
  if (
    s.phase === "flight" &&
    room >= 0 &&
    !p.path?.length &&
    key === taskKey(s, room)
  ) {
    p[field] = { key, until: now + 6000 };
  } else delete p[field];
}

export function workingAt(s, p) {
  if (s.phase !== "flight" || p.path?.length) return -1;
  const room = at(s, p);
  if (room < 0) return -1;
  if (p.bot) return p.job && p.target === room && p.started != null ? room : -1;
  const key = taskKey(s, room);
  return [p.pcTask, p.phoneTask].some(
    (t) => t?.until > s.stamp && t.key === key,
  )
    ? room
    : -1;
}

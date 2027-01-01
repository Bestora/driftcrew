// The host owns the phase clock. Relay failure costs time, never locks a run.
const pairs = [
  [12, 7],
  [2, 12],
  [8, 7],
  [7, 2],
  [8, 12],
  [2, 8],
];
const patterns = [
  [0, 1],
  [0, 2, 4],
  [0, 3],
  [0, 1, 4],
  [0, 2],
  [0, 1, 2, 3],
];
export function encounter(s, damage) {
  const { boss: b, lane } = s.run,
    t = s.time;
  if (!b || b.hp <= 0) return;
  if (!b.phase && b.hp <= b.max * 0.68) {
    b.phase = 2;
    b.relays = [...pairs[b.kind]];
    b.until = t + 18;
  }
  if (b.relays && t >= b.until) delete b.relays;
  if (b.hp <= b.max * 0.32 && b.phase === 2) {
    b.phase = 3;
    delete b.relays;
    b.volley = t;
  }
  if (b.phase !== 3) return;
  if (b.lanes && t >= b.strike) {
    if (b.lanes.includes(lane)) damage(s, 32);
    delete b.lanes;
    b.volley = t + 6;
  }
  if (!b.lanes && t >= b.volley) {
    b.lanes = patterns[b.kind].map((n) => (lane + n) % 5);
    b.strike = t + 5;
  }
}
export function syncRelay(s, slot) {
  const b = s.run.boss;
  if (!(b?.hp > 0 && b.until > s.time && b.relays?.includes(slot))) return;
  b.relays = b.relays.filter((x) => x !== slot);
  if (!b.relays.length) {
    delete b.relays;
    b.next = Math.max(b.next, s.time + 9);
    b.exposed = s.time + 9;
  }
}

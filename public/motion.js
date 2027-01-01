import { input, move } from "./walk.js";

// Advance a display copy only. Collisions and task permissions stay with the host.
function project(s, player, ms) {
  const p = { ...player, path: player.path?.slice() },
    clock = { ...s };
  for (let left = ms; left > 0; left -= 30) {
    const dt = Math.min(left, 30) / 1000;
    move(clock, p, 0, dt);
    clock.time += dt;
  }
  return p;
}

export function playback(id, delay) {
  let frames = [],
    local,
    cursor = 0;
  return {
    command(s, a, now) {
      if (!s.crew[id] || s.phase !== "flight") return;
      const player = local?.player || s.crew[id];
      // Repeated key heartbeats can arrive later than the next one was sent.
      const sent =
        local && a.type === "walk" && local.dx === a.dx && local.dy === a.dy
          ? local.sent
          : new Map();
      sent.set(a.moveId, now);
      if (sent.size > 16) sent.delete(sent.keys().next().value);
      const p = project(s, player, local ? Math.min(250, now - local.at) : 0);
      input(s, p, a);
      local = {
        player: p,
        at: now,
        sent,
        dx: a.dx,
        dy: a.dy,
        seq: a.moveId,
        expires: now + 1500,
        time: s.time,
        pad: player.padMoveId,
      };
    },
    receive(s, now) {
      const last = frames.at(-1)?.s;
      if (
        s.phase !== "flight" ||
        s.turn !== last?.turn ||
        last.phase !== s.phase
      ) {
        frames = [];
        local = null;
        cursor = 0;
      }
      frames.push({ s, now });
      while (frames.length > 2 && frames[0].s.stamp < s.stamp - 1500)
        frames.shift();
      if (!local) return;
      const p = s.crew[id];
      if (
        !p ||
        now > local.expires ||
        p.moveId > local.seq ||
        p.padMoveId !== local.pad
      ) {
        local = null;
        return;
      }
      const sent = local.sent.get(p.moveId);
      if (sent == null || !Number.isFinite(p.moveTime)) return;
      // The host applied this command at moveTime. Align that instant with its local send time.
      const ahead = Math.max(
        0,
        Math.min(500, now - sent - (s.time - p.moveTime) * 1000),
      );
      local.player = project(s, p, ahead);
      local.at = now;
      local.time = s.time + ahead / 1000;
      if (p.moveId !== local.seq) local.player.until = local.time + 0.45;
      if (p.path?.length) local.expires = now + 1500;
    },
    view(s, now) {
      if (!frames.length || s.phase !== "flight") return s;
      // Use the fastest recent delivery as a clock reference to absorb packet jitter.
      const offset = Math.min(...frames.map((f) => f.now - f.s.stamp));
      cursor = Math.max(cursor, now - offset - delay);
      const i = frames.findIndex((f) => f.s.stamp >= cursor);
      const from = frames[i < 0 ? frames.length - 1 : Math.max(0, i - 1)].s;
      const to = frames[i < 0 ? frames.length - 1 : i].s;
      const crew = { ...s.crew };
      for (const [key, p] of Object.entries(crew)) {
        if (key === id && local) {
          if (now > local.expires) {
            local = null;
          } else {
            const dt = Math.min(100, now - local.at);
            if (dt > 0) {
              local.player = project(
                { ...s, time: local.time },
                local.player,
                dt,
              );
              local.at = now;
              local.time += dt / 1000;
            }
            crew[key] = local.player;
            continue;
          }
        }
        const a = from.crew[key],
          b = to.crew[key];
        if (!Number.isFinite(a?.x) || !Number.isFinite(b?.x)) continue;
        if (from !== to) {
          const t = (cursor - from.stamp) / (to.stamp - from.stamp);
          crew[key] = {
            ...b,
            x: a.x + (b.x - a.x) * t,
            y: a.y + (b.y - a.y) * t,
          };
        } else if (cursor > to.stamp && b.walking)
          crew[key] = project(to, b, Math.min(160, cursor - to.stamp));
        else crew[key] = b;
      }
      return { ...s, crew };
    },
  };
}

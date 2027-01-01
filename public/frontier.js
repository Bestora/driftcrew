// Fixed quotes within a port. Previewing a route never advances the combat RNG.
export const factions = [
  ["Wacht", "Watch"],
  ["Bund", "Guild"],
  ["Freibeuter", "Corsairs"],
];
export const products = [
  ["Erz", "Ore"],
  ["Serum", "Serum"],
  ["Schwarzglas", "Blackglass"],
];
export const standing = (r) => r.fame ?? [0, 0, 0];
export const manifest = (r) => r.freight ?? [r.goods, 0, 0];
export function quote(r, k, zone = r.zone, n = r.completed) {
  const cycle = ((r.seed % 19) + n * 7 + zone * 11 + k * 5) % 19;
  const premium = [
    [4, 7, 11],
    [2, 3, 8],
    [0, 6, 12],
  ][k].includes(zone)
    ? [12, 18, 35][k]
    : 0;
  return [9, 16, 24][k] + cycle * (k === 2 ? 2 : 1) + premium;
}
export function exchange(s, k, buy, free) {
  const r = s.run;
  if (![0, 1, 2].includes(k)) return;
  const lots = (r.freight = manifest(r)),
    cr = quote(r, k);
  if (buy) {
    if (free <= 0 || s.credits < cr) return;
    s.credits -= cr;
    lots[k]++;
    r.goods++;
  } else if (lots[k]) {
    lots[k]--;
    r.goods--;
    s.credits += cr - 2;
  }
}
function favor(r, k, amount) {
  const f = (r.fame = standing(r));
  f[k] = Math.max(-3, Math.min(3, f[k] + amount));
}
export function chapter(s, n) {
  const r = s.run,
    [watch, guild, pirates] = standing(r);
  if (watch >= 2) s.shield = Math.min(60, s.shield + 12);
  if (guild >= 2) r.food++;
  if (pirates >= 2) r.scrap++;
  if (standing(r).includes(-2) || standing(r).includes(-3))
    r.targets.push({ kind: 1, lane: r.lane, x: 1, hp: 3 });
  // Existing saves may have passed the original distress call.
  if (n >= 4 && r.signal == null && n <= 19) r.queue.push(10);
  if (r.signal == null) return;
  if (n >= 6 && n <= 19 && r.open == null) {
    r.queue.push(11 + r.signal);
    return;
  }
  if (n >= 8 && n <= 19 && r.beacon == null) {
    r.queue.push(r.open ? 14 : 15);
    return;
  }
  if (n >= 10 && n <= 19 && r.pact == null) {
    r.queue.push(r.beacon ? 16 : 17);
    return;
  }
  if (n >= 13 && n <= 19 && r.rescue == null) {
    r.queue.push(r.pact ? 18 : 19);
    return;
  }
  if (n === 16) r.queue.push(r.rescue ? 20 : 21);
  if (n === 19) r.queue.push(22);
}
export function consequence(s, key, i, rand) {
  const r = s.run;
  if (key === 1) favor(r, i ? 0 : 2, 1);
  if (key === 2) favor(r, i === 1 ? 2 : 0, 1);
  if (key === 3 && i !== 1) favor(r, 1, i ? -1 : 1);
  if (key === 6) {
    const lots = manifest(r);
    if (lots[2]) {
      const smuggler = Object.values(s.crew).some((p) => p.role === 4);
      if (!i || rand(r) < (smuggler ? 0.2 : 0.5)) {
        r.goods -= lots[2];
        lots[2] = 0;
        favor(r, 0, i ? -1 : 1);
      } else favor(r, 2, 1);
    }
  }
  if (key < 10) return;
  if (key === 10) {
    r.signal = i;
    favor(r, i, 1);
    if (!i) s.shield = 60;
    else if (i === 1) r.food += 3;
    else s.credits += 45;
  } else if (key <= 13) {
    r.open = !i;
    favor(r, r.signal, i ? -1 : 1);
    if (i) s.credits += 80;
    else r.scrap += 3;
  } else if (key <= 15) {
    r.beacon = !i;
    if (!i) {
      favor(r, 1, 1);
      r.food += 3;
    } else {
      favor(r, 2, 1);
      s.credits += 65;
    }
  } else if (key <= 17) {
    r.pact = !i;
    if (!i) {
      favor(r, 0, 1);
      s.shield = 60;
    } else {
      favor(r, 2, 1);
      s.laser++;
    }
  } else if (key <= 19) {
    r.rescue = !i;
    if (!i) {
      favor(r, 1, 1);
      r.food += 4;
    } else {
      favor(r, 0, 1);
      r.scrap += 5;
    }
  } else if (key <= 21) {
    if (!i) {
      favor(r, r.signal, 1);
      r.queue.push(9);
    } else {
      favor(r, r.signal, -1);
      s.credits += 150;
    }
  } else if (key === 22) {
    if (!i) {
      s.shield = 60;
      r.escort = true;
    } else s.laser += 2;
  }
}
// Each player has two field assignments a sector, with a different second stop.
const homes = [8, 12, 6, 2, 12, 7, 2, 7, 12, 8];
export function assignment(s, p) {
  const n = s.run.leg * 10 + s.level,
    role = p.role || 0;
  const step = p.duty?.n === n ? p.duty.step : 0;
  const slots = [8, 12, 6, 2, 7],
    home = homes[role] ?? 8;
  return {
    n,
    step,
    slot:
      step === 0
        ? home
        : slots[(slots.indexOf(home) + 1 + ((s.run.seed + n + role) % 4)) % 5],
  };
}
export function duty(s, p, slot, expected) {
  const { n, step, slot: target } = assignment(s, p);
  if (step >= 2 || step !== expected || slot !== target) return;
  p.duty = { n, step: step + 1 };
  if (step === 0) return;
  p.xp = (p.xp || 0) + 2;
  s.credits += 15;
  const r = s.run;
  switch (p.role) {
    case 0:
      s.boost = s.time + 12;
      break;
    case 1:
      r.scrap += 2;
      break;
    case 2:
      r.shot = 0;
      r.overdrive = s.time + 12;
      break;
    case 3:
      r.heat = Math.max(0, r.heat - 25);
      break;
    case 4:
      s.credits += 15;
      break;
    case 5:
      p.battery = 100;
      break;
    case 6:
      r.oxygen = 100;
      break;
    case 7:
      r.hazard += 12;
      break;
    case 8:
      r.food += 2;
      break;
    case 9:
      r.scan = s.time + 25;
      break;
  }
}

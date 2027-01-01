import { at, stations, route, rooms, center } from "./walk.js";
import { scenarios } from "./routes.js";
import { offline } from "./ship.js";
import { workingAt } from "./activity.js";

// A step always names the next reachable action, including intermediate stops.
export function objectives(s, p, partName, en = false) {
  const r = s.run,
    t = (de, enText) => (en ? enText : de),
    i = at(s, p),
    dest = p?.path?.at(-1);
  const jobs = [];
  const seconds = (until) => Math.max(0, Math.ceil(until - s.time)) + " s";
  const room = (j) => {
    const m = s.mods.find((m) => m.extra?.includes(j) || m.slot === j);
    return (
      partName(j) +
      (m?.extra ? " " + ([m.slot, ...m.extra].indexOf(j) + 1) : "")
    );
  };
  const local = (j) => i === j && dest == null;
  const add = (
    id,
    score,
    title,
    detail,
    label = "",
    action = "",
    slot = null,
    tone = "danger",
  ) => {
    const job = { id, score, title, detail, label, action, slot, tone };
    jobs.push(job);
    return job;
  };
  function visit(
    id,
    score,
    title,
    slot,
    detail,
    verb,
    action,
    tone,
    where = slot,
  ) {
    const worker = Object.values(s.crew).find(
      (q) =>
        q !== p &&
        workingAt(s, q) === where &&
        (id.startsWith("haz")
          ? q.job === "clear"
          : id === "service" || id === "event" || id.startsWith("broken")),
    );
    const job = add(
      id,
      score + (local(slot) ? 45 : 0) - (worker ? 65 : 0),
      title + " · " + room(where),
      detail,
      verb,
      action,
      slot,
      tone,
    );
    if (!local(slot)) {
      job.label = en
        ? "Go to " + room(slot)
        : slot === 12
          ? "Zur Werkstatt"
          : slot === 8
            ? "Zur Steuerung"
            : slot === 7
              ? "Zum Schild"
              : slot === 6
                ? "Zum Laser"
                : slot === 2
                  ? "Zum Antrieb"
                  : "Hinlaufen";
      job.action = "go" + slot;
      if (dest === slot) {
        job.label = t("Unterwegs …", "Moving …");
        job.action = "";
        job.score += 30;
      } else if (p && r.doors.length) {
        const start =
          i >= 0
            ? i
            : rooms(s).sort(
                (a, b) =>
                  Math.hypot(center(a).x - p.x, center(a).y - p.y) -
                  Math.hypot(center(b).x - p.x, center(b).y - p.y),
              )[0];
        if (!route(s, start, slot).length) {
          const door = route({ ...s, run: null }, start, slot).find((j) =>
            r.doors.includes(j),
          );
          if (door != null) {
            job.detail =
              t("Schott geschlossen · ", "Door locked · ") + room(door);
            job.label = t("Schott öffnen", "Open door");
            job.action = "op.door." + door;
          }
        }
      }
    }
    if (worker)
      job.detail =
        worker.name + t(" kümmert sich darum.", " is working on it.");
    if (!p) job.label = job.action = "";
    return job;
  }
  if (p?.life === 0)
    add(
      "injured",
      1000,
      t("Du bist verletzt", "You're injured"),
      r.mode === 4
        ? t("Lass dich zur MedBay tragen.", "Ask for a lift to the medbay.")
        : t("Erholung in ", "Recovering in ") +
            Math.max(0, 22 - (p.down || 0)) +
            " s",
    );
  const bay = s.mods.find((m) => m.type === 5 && !offline(s, m.slot));
  if (bay && p) {
    const injured = Object.values(s.crew).find(
      (q) => q !== p && q.life === 0 && q.carrier && s.crew[q.carrier] === p,
    );
    const patient = Object.values(s.crew).find(
      (q) => q !== p && q.life === 0 && !q.carrier && at(s, q) >= 0,
    );
    if (injured)
      visit(
        "carry",
        112,
        t("Rettung", "Rescue"),
        bay.slot,
        injured.name + t(" zur MedBay bringen.", " needs the medbay."),
        "",
        "",
      );
    else if (patient)
      visit(
        "aid",
        85,
        t("Verletzt", "Injured"),
        at(s, patient),
        patient.name + t(" zur MedBay tragen.", " needs the medbay."),
        t("Aufheben", "Pick up"),
        "op.aid.0",
      );
  }
  const hazardNames = t(
    ["Brand", "Leck", "Alien", "Kühlmittel", "Kurzschluss"],
    ["Fire", "Breach", "Alien", "Coolant", "Short circuit"],
  );
  const verbs = t(
    [
      "Feuer löschen",
      "Leck abdichten",
      "Alien vertreiben",
      "Eis entfernen",
      "Strom reparieren",
    ],
    [
      "Extinguish fire",
      "Seal breach",
      "Repel alien",
      "Clear ice",
      "Fix short circuit",
    ],
  );
  const tips = t(
    [
      "Löschen, bevor sich das Feuer ausbreitet.",
      "Mit einem Ersatzteil abdichten.",
      "Das Alien verfolgt die Crew. Geh in denselben Raum.",
      "Rutschige Stelle beseitigen.",
      "Stromausfälle stoppen.",
    ],
    [
      "Put it out before it spreads.",
      "Seal it with a spare part.",
      "It follows the crew. Enter the same room.",
      "Clear the slippery floor.",
      "Stop the power cuts.",
    ],
  );
  for (const h of r.haz) {
    const slot = h.i,
      k = h.k,
      key = "haz" + k + "-" + slot;
    if (k === 1 && !p?.part) {
      if (s.broken.includes(12)) {
        visit(
          key,
          91,
          hazardNames[k],
          12,
          t("Zuerst die Werkstatt reparieren.", "Repair the workshop first."),
          t("Reparieren", "Repair"),
          "use",
          "danger",
          slot,
        );
      } else
        visit(
          key,
          91,
          hazardNames[k],
          12,
          local(12)
            ? t(
                "Nimm ein Ersatzteil für das Leck.",
                "Pick up a spare for the breach.",
              )
            : t(
                "Zuerst ein Ersatzteil in der Werkstatt holen.",
                "First get a spare from the workshop.",
              ),
          t("Teil nehmen", "Take spare"),
          "op.part.0",
          "danger",
          slot,
        );
    } else
      visit(
        key,
        [105, 99, 110, 66, 95][k],
        hazardNames[k],
        slot,
        local(slot) && k === 2
          ? t(
              "Greift die Crew an. Kein Werkzeug nötig.",
              "Attacking the crew. No tools needed.",
            )
          : tips[k],
        verbs[k],
        "op.fix." + k + "." + slot,
      );
  }
  const eventSlot = s.event ? stations[scenarios[s.event.type][4]] : -1;
  for (const slot of s.broken) {
    const withPart = p?.part && !r.haz.some((h) => h.i === slot);
    const blocked = slot === eventSlot;
    visit(
      "broken" + slot,
      blocked ? 122 : slot === 2 || slot === 6 ? 80 : 70,
      t("Defekt", "Damaged"),
      slot,
      blocked
        ? t("Vor dem Einsatz reparieren · ", "Repair first · ") +
            seconds(s.event.until)
        : withPart
          ? t(
              "Ersatzteil dabei. Sofort reparieren.",
              "Use your spare to repair instantly.",
            )
          : t(
              "Reparaturspiel im Raum lösen.",
              "Complete the repair puzzle here.",
            ),
      withPart ? t("Teil einsetzen", "Use spare") : t("Reparieren", "Repair"),
      withPart ? "op.fix.5." + slot : "use",
    );
  }
  if (s.event && !s.broken.includes(eventSlot)) {
    const v = scenarios[s.event.type];
    visit(
      "event",
      s.event.until - s.time < 9 ? 130 : 100,
      v[+en] + " · " + seconds(s.event.until),
      eventSlot,
      v[2 + Number(en)].split(" · ").at(-1),
      t("Aufgabe starten", "Start task"),
      "use",
    );
  }
  if (s.service && !s.broken.includes(s.service.slot)) {
    const m = s.service,
      down = m.until <= s.time;
    visit(
      "service",
      down ? 88 : 52,
      t("Wartung", "Service"),
      m.slot,
      (down
        ? t("Defekt in ", "Breakdown in ")
        : t("Bonus endet in ", "Bonus ends in ")) +
        seconds(down ? m.failAt : m.until),
      t("Wartung starten", "Service module"),
      "use",
      down ? "danger" : "warn",
    );
  }
  const power = (key, score, title, detail) =>
    add(
      key,
      score,
      title,
      detail,
      t("Strom verteilen", "Adjust power"),
      "tab.1",
    );
  if (!r.grid[0] || r.swallowed)
    power(
      "engine",
      96,
      r.swallowed
        ? t("Verschluckt", "Swallowed")
        : t("Schiff steht", "Ship stopped"),
      r.swallowed
        ? t("Antrieb auf 4 stellen.", "Set engines to 4.")
        : t(
            "Gib dem Antrieb mindestens 1 Energie.",
            "Give the engines at least 1 power.",
          ),
    );
  if (r.grid[3] && r.oxygen < 35 && r.haz.some((h) => h.k === 1)) {
    for (const job of jobs)
      if (job.id.startsWith("haz1-")) {
        job.score += 65;
        job.title = "O₂ " + Math.floor(r.oxygen) + "% · " + job.title;
      }
  }
  if (!r.grid[3] && r.oxygen < 65)
    power(
      "air",
      r.oxygen < 30 ? 140 : 84,
      t("Sauerstoff sinkt", "Oxygen dropping"),
      t("Luft & Licht auf 1 stellen.", "Set Air & lights to 1."),
    );
  if (r.heat >= 75)
    power(
      "heat",
      89,
      t("Überhitzung", "Overheating"),
      t(
        "Antrieb und Waffen auf maximal 3, Luft auf 1.",
        "Keep engines and weapons at 3 or less, air at 1.",
      ),
    );
  const b = r.boss;
  if (b?.hp > 0) {
    for (const slot of b.relays || [])
      if (!offline(s, slot))
        visit(
          "relay" + slot,
          96,
          t("Panzerung knacken", "Crack armor"),
          slot,
          t(
            "Beide Relais für doppelten Schaden · ",
            "Link both for double damage · ",
          ) + seconds(b.until),
          t("Relais koppeln", "Link relay"),
          "op.relay.0",
          "warn",
        );
    if (b.lanes?.includes(r.lane)) {
      const safe = [0, 1, 2, 3, 4].find((n) => !b.lanes.includes(n));
      if (!r.grid[0])
        power(
          "escape",
          145,
          t("Salve naht", "Incoming volley"),
          t("Antrieb einschalten", "Power engines"),
        );
      else if (!offline(s, 8))
        visit(
          "volley",
          150,
          t("Salve in ", "Volley in ") + seconds(b.strike),
          8,
          t("Sichere Spur ", "Safe lane ") + (safe + 1),
          t("Ausweichen", "Dodge"),
          "op.lane." + safe,
          "danger",
        );
    }
  }
  if (r.boss?.hp > 0 && !s.broken.includes(6)) {
    if (!r.grid[2])
      power(
        "weapons",
        85,
        t("Laser ohne Strom", "Laser unpowered"),
        t(
          "Gib den Waffen mindestens 1 Energie.",
          "Give weapons at least 1 power.",
        ),
      );
    else
      visit(
        "boss",
        47,
        t("Boss angreifen", "Attack boss"),
        6,
        t(
          "Im Radar auf den hellen Kern feuern. Spur ",
          "Shoot the bright core on radar. Lane ",
        ) +
          (r.boss.lane + 1),
        "",
        "",
        "warn",
      );
  }
  if (r.zone === 1 && r.grid[4] < 2)
    add(
      "mist",
      9,
      t("Schlechte Sicht", "Low visibility"),
      t(
        "Radar auf 2 stellen, um Minen früher zu sehen.",
        "Set radar to 2 to spot mines earlier.",
      ),
      t("Strom verteilen", "Adjust power"),
      "tab.1",
      null,
      "info",
    );
  if (!jobs.length) {
    const q = s.quest;
    if (q.n < q.goal)
      visit(
        "quest",
        0,
        t("Bonusauftrag", "Side quest") + " " + q.n + "/" + q.goal,
        stations[q.k],
        t(
          ["Spur wechseln", "Ziele abschießen", "Schildpuls auslösen"],
          ["Change lanes", "Destroy targets", "Pulse shields"],
        )[q.k] + " · +30 CR",
        q.k === 2 ? t("Schildpuls", "Pulse shields") : "",
        q.k === 2 ? "op.station.0" : "",
        "info",
      );
    else
      add(
        "clear",
        0,
        t("Freie Bahn", "All clear"),
        t(
          "Flug läuft automatisch. Minispiele sind freiwillig.",
          "Flying automatically. Minigames are optional.",
        ),
        "",
        "",
        null,
        "info",
      );
  }
  if (jobs[0]?.id === "quest" && jobs[0].action === "op.station.0") {
    if (!r.grid[1]) {
      jobs[0].label = t("Strom verteilen", "Adjust power");
      jobs[0].action = "tab.1";
      jobs[0].detail = t(
        "Schild braucht mindestens 1 Energie.",
        "Shields require at least 1 power.",
      );
    } else if (p?.use > s.time) {
      jobs[0].action = "";
      jobs[0].label = t("Bereit in ", "Ready in ") + seconds(p.use);
    }
  }
  if (!p || p.life === 0) for (const job of jobs) job.action = job.label = "";
  return jobs.sort((a, b) => b.score - a.score);
}

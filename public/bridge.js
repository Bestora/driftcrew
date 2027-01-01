import {
  assignment,
  factions,
  standing,
  products,
  quote,
  manifest,
} from "./frontier.js";
import { english } from "./lang.js";
import {
  ships,
  modes,
  zones,
  classes,
  bosses,
  stories,
  relics,
  perks,
} from "./catalog.js";
import { reachable } from "./routes.js";
import { at, rooms } from "./walk.js";
import { power, offline, hullLimit } from "./ship.js";
import { capacity, total, cargo, valid, perkOptions } from "./expedition.js";
const t = (a, b) => (english ? b : a);
const name = (pair, offset = 0) => pair[offset + Number(english)];
const button = (a, label, c = "") =>
  '<button class="' + c + '" data-a="' + a + '">' + label + "</button>";
const op = (key, label, v = 0, c = "") =>
  button("op." + key + "." + v, label, c);
const profile = JSON.parse(
  localStorage.driftLog ||
    '{"best":0,"bosses":[],"zones":[],"relics":[],"kills":0}',
);
const saved = () => localStorage.driftSave;
export const config = () => ({
  expedition: true,
  kit:
    profile.best >= locked("kit", +localStorage.kit)
      ? +localStorage.kit || 0
      : 0,
  mode: +(localStorage.mode ?? 1),
  ship: +(localStorage.ship ?? 0),
  depth: +(localStorage.depth ?? 0),
  unlocked: profile.best >= 3,
});
export const locked = (k, i) =>
  ({
    kit: [0, 2, 4, 8],
    ship: [0, 0, 1, 2, 4],
    role: [0, 0, 0, 0, 0, 0, 1, 0, 2, 0],
    skin: [0, 0, 0, 0, 0, 2],
    gear: [0, 0, 0, 0, 0, 0, 3],
    depth: [0, 1, 4],
  })[k]?.[i] || 0;
export const lock = (k, i) => (profile.best < locked(k, i) ? " disabled" : "");
export function record(s) {
  const r = s.run;
  if (!r) return;
  const token = [
    r.seed,
    r.completed,
    r.zone,
    r.boss?.kind,
    r.relic.length,
    r.kills,
  ].join(".");
  if (profile.token === token) return;
  profile.token = token;
  profile.best = Math.max(profile.best, r.completed);
  profile.kills = Math.max(profile.kills, r.kills);
  for (const [key, items] of [
    ["zones", [r.zone]],
    ["bosses", r.boss ? [r.boss.kind] : []],
    ["relics", r.relic],
  ])
    for (const i of items) if (!profile[key].includes(i)) profile[key].push(i);
  localStorage.driftLog = JSON.stringify(profile);
}
export function setup(host) {
  const cfg = config();
  const select = (k, list) =>
    '<select aria-label="' +
    k +
    '" data-setting="' +
    k +
    '">' +
    list
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '" ' +
          (cfg[k] === i ? "selected" : "") +
          lock(k, i) +
          ">" +
          name(x) +
          (k === "mode" ? " · " + x[2] : "") +
          (lock(k, i) ? " 🔒 " + locked(k, i) : "") +
          "</option>",
      )
      .join("") +
    "</select>";
  return (
    '<div class="voyage">' +
    (host
      ? "<div>" +
        select("mode", modes) +
        select("ship", ships) +
        (cfg.mode === 5
          ? ""
          : select("kit", [
              ["Startpaket · ohne", "Starting kit · none"],
              ["+2 Schrott", "+2 scrap"],
              ["+3 Essen", "+3 food"],
              ["Eskortdrohne", "Escort drone"],
            ])) +
        select("depth", [
          ["Normal", "Normal"],
          ["Hart", "Hard"],
          ["Extrem", "Extreme"],
        ]) +
        "</div><small>" +
        name(ships[cfg.ship], 2) +
        "</small>" +
        (saved() ? button("resume", t("Flug laden", "Load flight")) : "")
      : "") +
    "<details><summary>✦ " +
    t("Logbuch", "Logbook") +
    " · " +
    profile.best +
    " " +
    t("Sektoren", "sectors") +
    "</summary>" +
    t(
      "🔒 Freischaltung nach erreichten Sektoren in einem Flug.",
      "🔒 Unlock by clearing sectors in a single flight.",
    ) +
    "<p>" +
    [
      [
        1,
        "Erstflug · Forschungsschiff + Alien",
        "First flight · research ship + alien",
      ],
      [
        2,
        "Händler · Frachter, Koch + Drache",
        "Merchant · freighter, cook + dragon",
      ],
      [3, "Veteran · Halo + Gewerkschaft", "Veteran · halo + union"],
      [4, "Spuk · Geisterschiff + Extrem", "Haunting · ghost ship + extreme"],
      [10, "Sternenkapitän", "Star captain"],
    ]
      .map(([n, a, b]) => (profile.best >= n ? "★ " : "☆ ") + n + " " + t(a, b))
      .join("<br>") +
    "</p>" +
    t("Abschüsse", "Kills") +
    " · " +
    profile.kills +
    "<p>" +
    [
      ["zones", zones],
      ["bosses", bosses],
      ["relics", relics],
    ]
      .map(
        ([k, list]) =>
          profile[k].length +
          "/" +
          list.length +
          " · " +
          profile[k].map((i) => name(list[i])).join(", "),
      )
      .join("<br>") +
    "</p></details></div>"
  );
}
export function vote(s, id) {
  const c = s.run.choice,
    x = stories[c.key];
  return (
    '<small class="accent">' +
    t("CREWABSTIMMUNG", "CREW VOTE") +
    ' · <span id="clock"></span> · ' +
    s.credits +
    " CR</small><h2>" +
    name(x) +
    "</h2>" +
    (c.key === 6 && manifest(s.run)[2]
      ? "<p>" +
        t(
          "Schwarzglas wird bei Kontrolle eingezogen. Schmuggelrisiko ",
          "Inspection seizes Blackglass. Smuggling risk ",
        ) +
        (Object.values(s.crew).some((p) => p.role === 4) ? "20%" : "50%") +
        "</p>"
      : "") +
    (c.key >= 10 ? "<p>" + reputation(s.run) + "</p>" : "") +
    c.options
      .map((i) => {
        const n = Object.values(c.votes).filter((v) => v === i).length;
        const label =
          c.key === 9
            ? name(relics[i]) + "<br><small>" + name(relics[i], 2) + "</small>"
            : name(x, 2 + i * 2);
        return valid(s, i)
          ? op(
              "vote",
              n + " ◇ " + label,
              i,
              "choice wide " + (c.votes[id] === i ? "active" : ""),
            )
          : "<p>🔒 " + label + "</p>";
      })
      .join("") +
    "<p>" +
    t(
      "Mehrheit entscheidet. Bei Gleichstand gewinnt die obere der führenden Optionen.",
      "Majority wins. Ties go to the highest listed leader.",
    ) +
    "</p>"
  );
}
const reputation = (r) =>
  factions
    .map(
      (x, k) =>
        name(x) + " " + (standing(r)[k] > 0 ? "+" : "") + standing(r)[k],
    )
    .join(" · ");
export function refit(s, to, partName) {
  const r = s.run;
  return (
    '<div class="refit">' +
    button(
      "skip",
      t("Ohne Neubau starten", "Launch without building"),
      "wide",
    ) +
    "<p>" +
    name(zones[r.zone]) +
    " · " +
    t("Fracht", "Cargo") +
    " " +
    r.goods +
    " · " +
    cargo(s) +
    t(" frei", " free") +
    "</p>" +
    products
      .map((x, k) => {
        const cost = quote(r, k),
          q = manifest(r)[k];
        return (
          "<div>" +
          name(x) +
          " ×" +
          q +
          (k === 2 ? t(" · illegal", " · illegal") : "") +
          " " +
          (cargo(s) > 0
            ? s.credits >= cost
              ? op("load", t("Kauf ", "Buy ") + cost + " CR", k)
              : cost + " CR"
            : "") +
          (q
            ? op("unload", t("Verkauf ", "Sell ") + (cost - 2) + " CR", k)
            : "") +
          "</div>"
        );
      })
      .join("") +
    s.mods
      .map(
        (m, i) =>
          "<div>" +
          partName(m.slot) +
          " " +
          op("sell", "+" + (offline(s, m.slot) ? 5 : 20) + " CR", i) +
          (to != null
            ? button(
                "op.move." + i + "." + to,
                t("Versetzen", "Move") + " −" + (r.ship ? 8 : 0),
              )
            : "") +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
export const zoneTitle = (s, row, col) => name(zones[s.run.zones[row][col]]);
export const preview = (s, row, col) =>
  "<strong>" +
  zoneTitle(s, row, col) +
  "</strong> · " +
  name(zones[s.run.zones[row][col]], 2) +
  "<br><small>" +
  t("Nach Ankunft · Verkauf ", "On arrival · sell ") +
  products
    .map(
      (x, k) =>
        name(x) +
        " " +
        (quote(s.run, k, s.run.zones[row][col], s.run.leg * 10 + row + 1) - 2),
    )
    .join(" · ") +
  " CR</small>" +
  "<br>";
export const danger = (k) =>
  t(
    ["Brand", "Leck", "Alien", "Eis", "Kurzschluss"],
    ["Fire", "Breach", "Alien", "Ice", "Short"],
  )[k];
const systems = t(
  ["Antrieb", "Schild", "Waffen", "Luft & Licht", "Radar"],
  ["Engine", "Shields", "Weapons", "Air & lights", "Radar"],
);
const actions = t(
  [
    "Ausweichen",
    "Reparieren",
    "Salve",
    "Kühlen",
    "Beute",
    "Aufladen",
    "Lüftung",
    "Scan",
    "Festmahl",
    "Minen räumen",
  ],
  [
    "Dodge",
    "Repair",
    "Volley",
    "Cool",
    "Loot",
    "Recharge",
    "Vent crawl",
    "Scan",
    "Feast",
    "Clear mines",
  ],
);
let tab = 0,
  lastHit = 0;
export function switchTab(n) {
  tab = n;
}
function journal(s) {
  const r = s.run;
  return r.log
    .map((code) => {
      if (code === 0)
        return t("Das Jungtier hilft euch.", "The hatchling helps you.");
      if (code === 1)
        return t("Reaktorfresser an Bord!", "Reactor eater aboard!");
      const key = Math.floor(code / 10) - 1,
        v = code % 10;
      return key === 9 ? name(relics[v]) : name(stories[key], 2 + v * 2);
    })
    .join(" · ");
}
export function report(s) {
  const r = s.run;
  return (
    "<p>" +
    name(modes[r.mode]) +
    " · " +
    name(ships[r.ship]) +
    " · " +
    r.completed +
    "/" +
    (r.length || "∞") +
    " · " +
    r.kills +
    t(" Abschüsse", " kills") +
    " · #" +
    r.seed +
    "</p><p>" +
    journal(s) +
    "</p>"
  );
}
const contracts = [
  ["Flugplan · 12 s Schub", "Flight plan · 12 s boost"],
  ["Ersatzteilliste · +2 Schrott", "Parts list · +2 scrap"],
  ["Zielmatrix · 12 s Schnellfeuer", "Target matrix · 12 s rapid fire"],
  ["Kühlkurve · −25°", "Coolant curve · −25°"],
  ["Frachtbrief · +15 CR extra", "Waybill · +15 CR extra"],
  ["Ladeprotokoll · Akku voll", "Charge log · full battery"],
  ["Sporenprobe · O₂ voll", "Spore sample · full O₂"],
  ["Frühwarnung · Gefahr 12 s später", "Early warning · hazard delayed 12 s"],
  ["Rationen · +2 Essen", "Rations · +2 food"],
  ["Sternenkarte · 25 s Radar", "Star chart · 25 s radar"],
];
export function panelRun(s, p, partName) {
  const r = s.run,
    i = at(s, p),
    m = s.mods.findIndex((x) => x.slot === i),
    type = s.mods[m]?.type;
  const b = r.boss,
    grid = r.grid;
  const cool = (n) => (n > s.time ? " " + Math.ceil(n - s.time) + "s" : "");
  const boss = b?.hp > 0;
  const live = document.querySelector("#ops");
  if (!live) return;
  if (s.hit > lastHit) {
    lastHit = s.hit;
    navigator.vibrate?.(60);
  }
  const status =
    name(zones[r.zone]) +
    " · O₂ " +
    Math.round(r.oxygen) +
    "% · " +
    Math.round(r.heat) +
    "°" +
    (p
      ? " · ♥ " +
        Math.ceil(p.life ?? 100) +
        (p.role === 5 ? " ⚡" + (p.battery ?? 100) : "")
      : "");
  let html = '<div class="statusline">' + status + "</div>";
  if (boss)
    html +=
      '<div class="boss">◆ ' +
      name(bosses[b.kind]) +
      " " +
      Math.ceil(b.hp) +
      "/" +
      b.max +
      " · " +
      t("Phase ", "Phase ") +
      (b.phase || 1) +
      " · " +
      (b.lanes
        ? t("Salve", "Volley") + cool(b.strike)
        : b.relays
          ? t("Relais ", "Relays ") +
            (2 - b.relays.length) +
            "/2" +
            cool(b.until)
          : b.exposed > s.time
            ? "×2" + cool(b.exposed)
            : name(bosses[b.kind], 2)) +
      "</div>";
  if (p) {
    const level =
      (p.xp || 0) >= 4 * ((p.perks?.length || 0) + 1) &&
      (p.perks?.length || 0) < 4;
    html +=
      "<nav>" +
      t(
        ["Raum", "Strom", "Deck", "Crew", "Karte"],
        ["Room", "Power", "Deck", "Crew", "Map"],
      )
        .map((label, j) =>
          button(
            "tab." + j,
            label + (j === 3 && level ? " ★" : ""),
            tab === j ? "active" : "",
          ),
        )
        .join("") +
      "</nav>";
    if (tab === 0) {
      const gun = i === 6,
        helm = i === 8;
      const destination = p.path?.at(-1);
      const moving = destination != null;
      const offlineHere = i >= 0 && offline(s, i);
      const needsPower =
        i === 6 ? 2 : i === 8 || i === 2 ? 0 : i === 7 ? 1 : null;
      const noPower = needsPower != null && !grid[needsPower];
      const where = moving
        ? t("Unterwegs zu ", "Walking to ") + partName(destination)
        : i >= 0
          ? partName(i)
          : t("Gang", "Corridor");
      const tip = moving
        ? ""
        : offlineHere
          ? t("Außer Betrieb", "Offline")
          : noPower
            ? t("Strom fehlt", "Unpowered")
            : gun
              ? t("Im Radar auf eine Spur feuern", "Tap a radar lane to fire") +
                cool(r.shot)
              : helm
                ? t(
                    "Im Radar eine Spur zum Ausweichen wählen",
                    "Tap a radar lane to dodge",
                  )
                : i === 12
                  ? t(
                      "Schrott repariert die Hülle.",
                      "Use scrap to repair the hull.",
                    )
                  : "";
      html +=
        '<div class="roomTitle"><b>' +
        where +
        "</b>" +
        (tip ? "<span>" + tip + "</span>" : "") +
        "</div>";
      if (!moving && boss && b.relays?.includes(i) && !offlineHere)
        html += button("op.relay.0", t("Relais koppeln", "Link relay"));
      if (noPower && !moving)
        html += button("tab.1", t("Strom verteilen", "Adjust power"));
      const control = (key, label, blocked = false) =>
        '<button data-a="op.' +
        key +
        '.0" ' +
        (blocked ? "disabled" : "") +
        ">" +
        label +
        "</button>";
      const a =
        {
          7: t("Schildpuls", "Shield pulse") + " +" + grid[1] * 6,
          2: t("Schub · +12°", "Boost · +12°"),
          12: t("Hülle +10 · −1 Schrott", "Hull +10 · −1 scrap"),
        }[i] ||
        {
          4: actions[3],
          5: t("Heilen", "Heal"),
          6: t("Abfangen", "Intercept"),
          7: t("Ernte", "Harvest"),
          8: t("Angriff · −10 LP", "Raid · −10 HP"),
          9: t("Verwerten", "Recycle"),
          10: t("Forschen", "Research"),
          11: t("Ruhen", "Rest"),
          13: t("Tarnen", "Cloak"),
          14: actions[3],
        }[type];
      if (!moving && a && !offlineHere && !noPower) {
        const reason =
          i === 12 && !r.scrap
            ? t("Kein Schrott", "No scrap")
            : i === 12 && s.hp >= hullLimit(s)
              ? t("Hülle intakt", "Hull intact")
              : type === 6 && !r.targets.length
                ? t("Kein Ziel", "No target")
                : "";
        html += control(
          "station",
          reason || a + cool(p.use),
          !!reason || p.use > s.time || p.life === 0,
        );
      }
      if (i === 12 && !moving && !offlineHere)
        html +=
          control(
            "part",
            p.part
              ? t("Teil dabei", "Carrying spare")
              : t("Ersatzteil nehmen", "Take spare"),
            p.part,
          ) + (r.relic.includes(7) ? op("pizza", "Pizza") : "");
      const job = assignment(s, p);
      if (job.step < 2 && job.slot === i && !moving && !offlineHere)
        html += op(
          "duty",
          job.step
            ? t("Auftrag abschließen · +2 XP", "Finish mission · +2 XP")
            : name(contracts[p.role] || contracts[0]).split(" · ")[0] +
                t(" sichern", " · collect"),
          job.step,
        );
      if (job.step === 1 && job.slot !== i && !moving)
        html += button(
          "go" + job.slot,
          t("Abgeben → ", "Deliver → ") + partName(job.slot),
        );
      if (p.role !== 6)
        html += control(
          "ability",
          "✦ " + actions[p.role] + cool(p.cool),
          p.cool > s.time || p.life === 0,
        );
      if (p.part && i !== 12)
        html +=
          '<span class="carried">' +
          t("⚙ Teil dabei", "⚙ Carrying spare") +
          "</span>";
      if (r.relic.includes(6)) html += op("rewind", "↶ 5s" + cool(r.rewind));

      if (r.pet || r.eater)
        html +=
          "<div>" +
          (r.pet
            ? t("✦ Jungtier verteidigt", "✦ Hatchling guarding")
            : t("⚠ Reaktorfresser", "⚠ Reactor eater")) +
          "</div>";
      if (r.egg)
        html +=
          "<div>🥚 " +
          (r.research ? "✓ " : "") +
          (r.egg - total(s)) +
          t(" Sprünge", " jumps") +
          "</div>";
      if (p.role === 7)
        html +=
          "<div>△ ◈ ✧ · " +
          (r.egg
            ? t("Ei scannen", "Scan egg")
            : r.scan > s.time
              ? t("Nächste Gefahr in ", "Next hazard in ") +
                Math.max(0, Math.ceil(r.hazard - s.time)) +
                "s"
              : name(zones[r.zone], 2)) +
          "</div>";
      if (p.role === 9)
        html +=
          "<div>✹ " +
          r.targets
            .filter((t) => t.kind === 2)
            .map((t) => t.lane + 1)
            .join(", ") +
          "</div>";
    }
    if (tab === 1) {
      html +=
        '<div class="cmd">⚡ ' +
        (capacity(s) - grid.reduce((a, b) => a + b)) +
        " / " +
        capacity(s) +
        t(
          " frei · Mit − freigeben, mit + zuweisen",
          " free · Use − to free power, + to assign",
        ) +
        "</div>" +
        grid
          .map(
            (n, j) =>
              '<div class="powerrow">' +
              systems[j] +
              '<button data-a="op.grid.' +
              j +
              '.-1" ' +
              (!n ? "disabled" : "") +
              ">−</button>" +
              "<b>" +
              n +
              "</b>" +
              '<button data-a="op.grid.' +
              j +
              '.1" ' +
              (n >= 6 || grid.reduce((a, b) => a + b) >= capacity(s)
                ? "disabled"
                : "") +
              ">+</button>" +
              "</div>",
          )
          .join("");
    }
    if (tab === 2) {
      html +=
        "<div>" +
        (power(s, 15)
          ? t(
              "Achtung! Entlüften verletzt die Crew im Raum.",
              "Venting injures everyone in the room.",
            )
          : t(
              "Schotten stoppen Feuer und Aliens.",
              "Seal doors to contain fires and aliens.",
            )) +
        "</div>";
      html += rooms(s)
        .map(
          (j) =>
            '<div class="bay">' +
            button("go" + j, partName(j)) +
            op(
              "door",
              r.doors.includes(j) ? t("Öffnen", "Open") : t("Sperren", "Seal"),
              j,
            ) +
            (power(s, 15) ? op("vent", t("Luft raus", "Vent"), j) : "") +
            (type === 8 || p.role === 6
              ? op("beam", t("Beamen", "Beam"), j)
              : "") +
            "</div>",
        )
        .join("");
      if (m >= 0)
        html += op(
          "eject",
          t("Modul abwerfen +12 Schild", "Eject module +12 shield"),
          m,
        );
    }
    if (tab === 4) {
      html +=
        "<p>" + name(zones[r.zone]) + " · " + name(zones[r.zone], 2) + "</p>";
      if (s.level < 10 && total(s) !== r.length)
        html += s.map[s.level]
          .map((x, col) =>
            reachable(s, col)
              ? "<p>↗ " +
                preview(s, s.level, col) +
                (s.markets[s.level][col] ? "◇ " + t("Handel", "Trade") : "") +
                "</p>"
              : "",
          )
          .join("");
      else html += t("Letzter Sektor der Karte", "Final sector on this chart");
      html +=
        "<p>" +
        t("Auftrag", "Mission") +
        " · " +
        [8, 6, 7].map(partName)[s.quest.k] +
        " " +
        s.quest.n +
        "/" +
        s.quest.goal +
        " · 30 CR</p>";
    }
    if (tab === 3) {
      const task = assignment(s, p);
      const nearby = Object.values(s.crew).filter(
        (q) => q !== p && q.life !== 0 && i >= 0 && at(s, q) === i,
      );
      html +=
        "<p>✦ " +
        name(classes[p.role || 0]) +
        " · " +
        name(contracts[p.role] || contracts[0]) +
        " " +
        task.step +
        "/2 · +2 XP · +15 CR</p>";
      if (task.step < 2) {
        const here = i === task.slot && !p.path?.length;
        const label = task.step
          ? t("Daten übergeben", "Deliver data")
          : t("Daten sichern", "Collect data");
        html += here
          ? offline(s, i)
            ? t("Erst reparieren", "Repair first")
            : op("duty", label, task.step)
          : button(
              "go" + task.slot,
              "→ " + partName(task.slot) + " · " + label,
            );
      } else html += "✓ " + t("Abgeschlossen", "Complete");
      if (
        nearby.length &&
        !(p.support > s.time) &&
        !p.path?.length &&
        !offline(s, i)
      )
        html += op(
          "support",
          t(
            "Team im Raum · +25 Leben, −10 s Abklingzeit",
            "Room team · +25 health, −10 s cooldown",
          ) + cool(p.support),
        );
      html +=
        "<p>" +
        reputation(r) +
        "</p><small>" +
        t(
          "Ab +2 pro Sprung · Wacht +12 Schild, Bund +1 Essen, Freibeuter +1 Schrott. Ab −2 greift ein Jäger an.",
          "At +2 each jump · Watch +12 shield, Guild +1 food, Corsairs +1 scrap. At −2 a fighter attacks.",
        ) +
        "</small>";

      html +=
        "<p>XP " + (p.xp || 0) + " · " + name(classes[p.role || 0], 2) + "</p>";
      if (level)
        html += perkOptions(p)
          .map((v) => op("perk", name(perks[v]) + " · " + name(perks[v], 2), v))
          .join("");
      html +=
        "<p>" + (p.perks || []).map((v) => name(perks[v])).join(" · ") + "</p>";
      html +=
        "<div>" +
        t("Vorrat", "Stores") +
        " " +
        r.food +
        " · " +
        t("Schrott", "Scrap") +
        " " +
        r.scrap +
        " · " +
        t("Fracht", "Cargo") +
        " " +
        r.goods +
        (r.egg ? " · 🥚 " + (r.egg - total(s)) : "") +
        "</div>";
      html +=
        r.relic
          .map(
            (j) =>
              "<p>✦ " + name(relics[j]) + " · " + name(relics[j], 2) + "</p>",
          )
          .join("") + report(s);
    }
  }
  if (live.dataset.html !== html) {
    live.innerHTML = html;
    live.dataset.html = html;
  }
}
const sprites = [
  ["  oo   ", " owwwo ", "oowwowo", "oowwwww", "oowwowo", " owwwo ", "  oo   "],
  ["  aaa ", " abbaa", "abbbaa", "aabaaa", " aaaa "],
  ["r   r", "rr rr", "orwro", "rr rr", "r   r"],
  ["  r  ", " rrr ", "rrwrr", " rrr ", "  r  "],
];
export function radar(canvas, s, p, tick) {
  const r = s.run,
    c = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  const tint = [
    "#612739",
    "#303e80",
    "#14656e",
    "#586326",
    "#564371",
    "#25466c",
    "#753c64",
    "#196089",
    "#315b48",
    "#45407b",
    "#484381",
    "#80303a",
    "#285964",
  ][r.zone];
  const grad = c.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#090e24");
  grad.addColorStop(1, tint);
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  function box(x, y, a, b, color) {
    c.fillStyle = color;
    c.fillRect(x | 0, y | 0, a, b);
  }
  for (let i = 0; i < 100; i++)
    box(
      w - ((i * 137 + tick / ((i % 3) + 12)) % w),
      (i * 157) % h,
      (i % 3) + 1,
      1,
      "#e3f7ff99",
    );
  function sprite(index, x, y, size) {
    const art = sprites[index];
    art.forEach((row, j) =>
      [...row].forEach((a, i) => {
        if (a !== " ")
          box(
            x + (i - row.length / 2) * size,
            y + (j - art.length / 2) * size,
            size,
            size,
            {
              o: "#ff9146",
              w: "#fdfff2",
              a: "#8b7b92",
              b: "#dcc5be",
              r: "#ff4565",
            }[a],
          );
      }),
    );
  }
  for (let i = 0; i < 5; i++) {
    const y = 18 + i * 36;
    box(0, y + 17, w, 1, "#bbcafa44");
    if (r.boss?.hp > 0 && r.boss.lanes?.includes(i)) {
      box(0, y - 17, w, 35, "#ef264c66");
      for (let j = 25; j < w; j += 18)
        for (let k = 0; k < 8; k++)
          box(j + k * 2, y + 12 - k * 4, 5, 4, "#ff995040");
      box(
        20,
        y + 13,
        (w - 60) * (1 - (r.boss.strike - s.time) / 5),
        3,
        "#ffca88",
      );
    }
    if (i === r.lane) box(0, y - 17, w, 35, "#58e2d927");
    c.font = "bold 15px monospace";
    c.fillStyle = "#cdf7fa";
    c.fillText(i + 1, 6, y + 5);
  }
  if (r.burst?.end > s.time) {
    const f = (r.burst.end - s.time) / 0.45;
    for (let j = 0; j < 20; j++)
      box(
        60 + r.burst.x * (w - 105) + Math.cos(j * 2.7) * (1 - f) * 38,
        18 + r.burst.lane * 36 + Math.sin(j * 2.7) * (1 - f) * 24,
        4,
        4,
        j % 2 ? "#ff8b41" : "#ffffb3",
      );
  }
  const y = 18 + r.lane * 36;
  box(22, y - 3, 19, 6, "#85faff");
  box(12 + Math.sin(tick / 42) * 7, y - 1, 24, 2, "#e7ffff");
  sprite(0, 51, y, 4);
  if (s.hit > s.time) box(71, y - 16, 4, 32, "#ff7b55");
  if (r.dodge > s.time) box(68, y - 14, 3, 28, "#52ffed");
  const b = r.boss;
  if (b?.hp > 0) {
    const yy = b.lane * 36 + 18;
    for (let j = 0; j < 5; j++)
      box(
        w - 26 - (j === b.lane ? 12 : 0),
        j * 36 + 1,
        30,
        33,
        ["#bd7735", "#9f5bbe", "#357fa4", "#398474", "#778aaa", "#131222"][
          b.kind
        ],
      );
    const hue = [
      "#fcbd51",
      "#ff86c8",
      "#6bfffe",
      "#a7eb79",
      "#c9d6ff",
      "#aa90ff",
    ][b.kind];
    for (let j = 0; j < 5; j++) {
      const y = 18 + 36 * j;
      const size = [
        j % 2 ? 34 : 16,
        9 + 6 * Math.abs(j - 2),
        30 - 10 * Math.abs(j - 2),
        12 + 7 * Math.abs(j - 2),
        j === 2 ? 50 : 20,
        16,
      ][b.kind];
      box(w - size, y - 13, size, 26, "#16182c");
      box(w - size, y - 12, size, 4, hue);
      box(w - size + 2, y, 9, 5, hue);
      if (b.kind === 1 || b.kind === 3)
        for (let k = 0; k < 6; k++)
          box(
            w - size - 4 * k,
            y + Math.sin(tick / 180 + j + k) * 7,
            5,
            5,
            hue,
          );
    }
    sprite(2, w - 36, yy, 6);
    box(w - 42, yy - 6, 12, 12, tick % 480 < 240 ? "#fff" : "#ff8");
  }
  const scan = r.scan > s.time || p?.role === 9 || r.grid[4] >= 2;
  for (const a of r.targets) {
    if (
      !scan &&
      a.x > (r.zone === 1 ? 0.52 : !r.grid[4] ? 0.32 : a.kind === 2 ? 0.35 : 1)
    )
      continue;
    if (a.lock != null && (!a.fired || a.flash > s.time)) {
      const end = 60 + a.x * (w - 105),
        y = 18 + a.lock * 36;
      for (let x = 45; x < end; x += a.fired ? 4 : 9)
        box(
          x,
          y + ((a.lane - a.lock) * 36 * (x - 45)) / (end - 45),
          4,
          a.fired ? 4 : 2,
          a.fired ? "#fff1c1" : "#ff445a",
        );
    }
    sprite(a.kind + 1, 60 + a.x * (w - 105), 18 + a.lane * 36, 5);
  }
  if (r.beam?.end > s.time)
    box(60, r.beam.lane * 36 + 16, w - 92, 4, "#fff289");
  if (at(s, p) === 6) {
    box(8, 2 + r.aim * 36, w - 52, 2, "#fcee8e");
    box(8, 34 + r.aim * 36, w - 52, 2, "#fcee8e");
  }
  if (!r.grid[3]) box(0, 0, w, h, "#03061688");
}

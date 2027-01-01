import { english } from "./lang.js";
import { cells, floor, objective } from "./away.js";
import { at } from "./walk.js";
import { avatar } from "./deck.js";
const t = (de, en) => (english ? en : de);
const names = (pirate) =>
  t(
    [
      pirate ? "Relais A" : "Archiv",
      "Labor",
      "Tresor",
      "Schleuse",
      "Störsender",
      pirate ? "Brücke" : "Kammer",
      pirate ? "Relais B" : "Hangar",
      "Generator",
      "MedBay",
    ],
    [
      pirate ? "Relay A" : "Archive",
      "Lab",
      "Vault",
      "Airlock",
      "Jammer",
      pirate ? "Bridge" : "Chamber",
      pirate ? "Relay B" : "Hangar",
      "Generator",
      "Medbay",
    ],
  );
const button = (a, label) =>
  '<button data-a="' + a + '">' + label + "</button>";
export function result(s) {
  const x = s.run?.awayResult;
  if (!x || s.time > x.until) return "";
  return x.success
    ? t("Geborgen", "Recovered") +
        " · +2 XP" +
        (x.fromDock
          ? t(" · +4 Schrott, +2 Essen", " · +4 scrap, +2 food")
          : x.pirate
            ? ""
            : t(" · Relikt", " · Relic")) +
        (x.credits ? " · +" + x.credits + " CR" : "")
    : t("Notrückholung", "Emergency recall") + (x.fromDock ? "" : " · −15 HP");
}
function task(a, id, i) {
  if (i === 6 && id && a.carrier === id)
    return t("Alle zurückbeamen", "Extract crew");
  if (i === 8 && a.open && !a.carrier)
    return a.pirate
      ? t("Kern stehlen", "Steal core")
      : t("Kapsel nehmen", "Take capsule");
  if (i === 3 && !a.cache)
    return t("Beute sichern +25 CR", "Secure loot +25 CR");
  if (i === 13 && !a.med) return t("Anzüge flicken +35", "Patch suits +35");
  if (i === 7 && !(a.jam > a.time))
    return t("Alarm verzögern +5 s", "Delay alarm +5 s");
  if (a.open) return "";
  if (a.pirate && [1, 11].includes(i))
    return t("Relais überbrücken", "Bypass relay");
  if (!a.pirate && i === 12 && !a.cell) return t("Zelle nehmen", "Take cell");
  if (!a.pirate && i === 2 && a.cell === id)
    return t("Zelle einsetzen", "Install cell");
  return "";
}
export function landing(ui, s, id, host) {
  const a = s.run.away,
    labels = names(a.pirate),
    p = a.team[id],
    i = at(floor(a), p),
    targets = objective(a);
  if (!ui.querySelector("#awayBoard")) {
    ui.innerHTML =
      '<section id="landing"><div class="exTitle"><div><small>DRIFTCREW / ' +
      t("Außeneinsatz", "AWAY TEAM") +
      "</small><h2>" +
      (a.pirate
        ? t("Piratenfregatte", "Pirate frigate")
        : t("Verlassene Station", "Derelict station")) +
      '</h2></div><b id="exClock"></b></div><div id="awayBoard">' +
      cells
        .map(
          (j, n) =>
            '<button data-a="op.visit.' +
            j +
            '" data-bay="' +
            j +
            '"><span>' +
            labels[n] +
            "</span><i>" +
            ["◈", "⚗", "▣", "⇤", "◉", "✦", "◈", "ϟ", "✚"][n] +
            "</i><em></em></button>",
        )
        .join("") +
      '<div id="awayPeople"></div></div></section><section id="brief" class="card"><small id="exAlarm"></small><h2 id="exGoal"></h2><p id="exTip"></p><div id="exUse"></div><div id="exCrew"></div><p>' +
      t(
        "Raum antippen oder mit WASD laufen. E benutzt die Station.",
        "Tap a room or move with WASD. Press E to interact.",
      ) +
      '</p><div id="exHost"></div></section>';
    window.scrollTo(0, 0);
  }
  const el = (x) => document.getElementById(x);
  const remaining = Math.ceil(a.duration - a.time);
  el("exClock").textContent = a.paused
    ? "Ⅱ"
    : Math.floor(remaining / 60) +
      ":" +
      String(remaining % 60).padStart(2, "0") +
      " · ♥ " +
      a.shield;
  el("exAlarm").textContent =
    "⚠ " +
    labels[cells.indexOf(a.warning)] +
    " · " +
    Math.ceil(a.alarm - a.time) +
    "s";
  const carrier = s.crew[a.carrier || a.cell]?.name;
  el("exGoal").textContent = a.paused
    ? t("Pause", "Paused")
    : a.carrier
      ? t("Zur Schleuse", "Return to airlock")
      : a.open
        ? a.pirate
          ? t("Kern stehlen", "Steal the core")
          : t("Kapsel bergen", "Recover capsule")
        : a.pirate
          ? t("Beide Relais überbrücken", "Bypass both relays")
          : a.cell
            ? t("Zelle ins Labor", "Power the lab")
            : t("Zelle am Generator holen", "Get a generator cell");
  el("exTip").textContent =
    (carrier ? "◆ " + carrier + " · " : "") +
    (a.carrier
      ? t("Der Träger holt alle zurück.", "The carrier extracts everyone.")
      : a.pirate && !a.open
        ? t(
            "14 Sekunden pro Relais. Teilt euch auf oder lauft direkt zum zweiten.",
            "14 seconds per relay. Split up or run straight to the next.",
          )
        : t(
            "Grün zeigt das Ziel. Verlasst rote Räume vor dem Impuls.",
            "Green marks the objective. Leave red rooms before the pulse.",
          ));
  for (const node of ui.querySelectorAll("[data-bay]")) {
    const slot = +node.dataset.bay;
    node.classList.toggle("beacon", targets.includes(slot));
    node.classList.toggle("pulse", slot === a.warning);
    node.classList.toggle("here", slot === i);
    node.classList.toggle("dest", slot === p?.path?.at(-1));
    node.lastChild.textContent =
      slot === a.warning
        ? "⚠ " + Math.ceil(a.alarm - a.time) + "s"
        : a.switches[slot] > a.time && !a.open
          ? Math.ceil(a.switches[slot] - a.time) + "s"
          : targets.includes(slot)
            ? "◆"
            : "";
  }
  const label = task(a, id, i);
  const use =
    p && !p.path.length && label && !a.paused
      ? button("op.useAway." + i, "E · " + label)
      : p?.path.length
        ? "→ " + labels[cells.indexOf(p.path.at(-1))]
        : "";
  if (el("exUse").dataset.key !== use) {
    el("exUse").innerHTML = use;
    el("exUse").dataset.key = use;
  }
  const crew = Object.keys(a.team).filter((k) => s.crew[k]);
  const key = JSON.stringify(crew);
  if (el("awayPeople").dataset.key !== key) {
    el("awayPeople").dataset.key = key;
    el("awayPeople").replaceChildren();
    el("exCrew").replaceChildren();
    for (const k of crew) {
      const pin = document.createElement("div"),
        line = document.createElement("div");
      pin.append(document.createElement("canvas"), document.createElement("b"));
      pin.classList.toggle("mine", id === k);
      el("awayPeople").append(pin);
      el("exCrew").append(line);
    }
  }
  crew.forEach((k, n) => {
    const q = a.team[k],
      pin = el("awayPeople").children[n],
      room = at(floor(a), q);
    const group = crew.filter(
      (key) => Math.hypot(a.team[key].x - q.x, a.team[key].y - q.y) < 14,
    );
    const idx = group.indexOf(k);
    pin.style.left =
      50 +
      q.x / 4.92 +
      ((idx % 4) - (Math.min(4, group.length) - 1) / 2) * 6 +
      "%";
    pin.style.top =
      50 + q.y / 3.78 + (group.length > 4 ? (idx < 4 ? -6 : 6) : 0) + "%";
    const tag = (a.carrier === k || a.cell === k ? "◆ " : "") + s.crew[k].name;
    pin.lastChild.textContent = tag;
    avatar(
      pin.firstChild,
      { ...s.crew[k], ...q, life: 100 },
      performance.now(),
      n,
    );
    el("exCrew").children[n].textContent =
      tag + " · " + (labels[cells.indexOf(room)] || "…");
  });
  if (host && el("exHost").dataset.pause !== String(!!a.paused)) {
    el("exHost").dataset.pause = String(!!a.paused);
    el("exHost").innerHTML =
      button("pause", a.paused ? t("Weiter", "Resume") : "Ⅱ Pause") +
      (a.paused
        ? ""
        : button("recall", t("Einsatz abbrechen", "Abort mission")));
  }
}

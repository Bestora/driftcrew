import { guide, guideClick, clearGuide, localAction } from "./guide.js";
import {
  offline,
  hullLimit,
  affinity,
  departure,
  links,
  supply,
} from "./ship.js";
import { taskKey, reportTask, workingAt } from "./activity.js";
import { charge, ready } from "./charge.js";
import { playback } from "./motion.js";
import { bots, needs, resizeTeam } from "./crew.js";
import { training } from "./training.js";
import { audioToggle, audioFrame } from "./sound.js";
import { deck, avatar } from "./deck.js";
import {
  setup,
  config,
  lock,
  record,
  report,
  refit,
  vote,
  zoneTitle,
  preview,
  danger,
  panelRun,
  radar,
  switchTab,
} from "./bridge.js";
import { fitsModule, total } from "./expedition.js";
import { cost } from "./trade.js";
import { landing, result } from "./landing.js";
import { roles, skins, gear, rank, market, goods } from "./trade.js";
import {
  distance,
  secondEvent,
  jobs,
  scenarios,
  reachable,
  routeGraph,
  future,
} from "./routes.js";
import { at, stations, allowed, input } from "./walk.js";
const lang = english ? 1 : 0;
const pick = (x) => x[lang];
let tv = sessionStorage.tv === "yes",
  opened = false;
const outfit = () => ({
  role: +(localStorage.role || 0),
  skin: +(localStorage.skin || 0),
  gear: +(localStorage.gear || 0),
});
import { panel } from "./tasks.js";
const txt = (de, en) => (english ? en : de);
import { tr, english } from "./lang.js";
document.documentElement.lang = english ? "en" : "de";
document.querySelector("#full").setAttribute("aria-label", tr("Vollbild"));
document.querySelector("#lang").textContent = english ? "DE" : "EN";
document.querySelector("#lang").onclick = () => {
  save();
  localStorage.language = english ? "de" : "en";
  window.reloadGame ? window.reloadGame() : location.reload();
};
import { extendVoyage, fresh, act, tick, parts, bonus, slots } from "./game.js";
import { draw } from "./art.js";
import { renderSVG } from "./lib/vendor/uqr.js";
const $ = (q) => document.querySelector(q),
  ui = $("#ui"),
  [hash, owner, pairKey] = (window.roomHash ?? location.hash)
    .slice(1)
    .split("~"),
  pad = !!(owner && pairKey),
  host = !pad && (window.dev ? hash.startsWith("host-") : !hash);
const remember = (k, v) => (sessionStorage[k] ??= v);
const id = host ? "host" : remember("player", crypto.randomUUID());
const playbackView = playback(id, window.dev ? 95 : 165);
let moveId = Number(sessionStorage.moveId || 0),
  autoRoom;
const pairToken = remember("pairToken", crypto.randomUUID());
const keys = new Map();
document.body.classList.toggle("pad", pad);
const code = host ? remember("room", crypto.randomUUID()) : hash;
let link =
    (window.reloadGame ? parent.location.href : location.href).split("#")[0] +
    "#" +
    code,
  send = () => {},
  online = false,
  last = 0,
  stamp = 0;
let s = host
  ? JSON.parse(sessionStorage["save" + hash] || "null") || fresh()
  : null;
if (window.savedGame?.s) {
  s = structuredClone(window.savedGame.s);
  opened = window.savedGame.opened;
}
if (s && !s.map) {
  const n = fresh();
  s = {
    ...n,
    ...s,
    tasks: [...s.tasks, 0, 0].slice(0, 5),
    offers: [0, 1, 2],
    due: s.time + 10,
  };
}
if (host) extendVoyage(s);
let selectedSlot = null,
  showMods = false;
let name = pad ? "pad" : sessionStorage.nick || (host ? tr("Kapitän") : ""),
  station = +(sessionStorage.station || 0),
  part = 0,
  signature = "";
const labels = [
    tr("Steuer"),
    "Laser",
    tr("Schild"),
    txt("Antrieb", "Engine"),
    txt("Werkstatt", "Workshop"),
  ],
  base = stations;
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let currentTask = null;
const pilot = () =>
  pad
    ? { id, owner, pairKey, station, working: currentTask }
    : { id, name, station, pairToken, working: currentTask, ...outfit() };
function paired(p) {
  return p?.phone && s.stamp - p.phone < 7000;
}
function receive(m) {
  if (window.dev && m.link) {
    link = m.link;
    signature = "";
    online = true;
  }
  if (m.ok) online = true;
  if (window.dev && m.reload) {
    save();
    window.reloadGame ? window.reloadGame() : location.reload();
  }
  if (!host && m.state && m.state.stamp > stamp) {
    last = Date.now();
    s = m.state;
    stamp = s.stamp;
    moveId = Math.max(
      moveId,
      (pad ? s.crew[owner]?.padMoveId : s.crew[id]?.moveId) || 0,
    );
    if (!pad) playbackView.receive(s, performance.now());
  }
  if (host && m.action) {
    const { id, name, station, owner, pairKey, pairToken } = m.action;
    if (owner) {
      const p = s.crew[owner];
      if (!p || !pairKey || keys.get(owner) !== pairKey || !base[station])
        return;
      p.phone = Date.now();
      p.mobileStation = station;
      if (!m.action.type) reportTask(s, p, m.action.working, true, Date.now());
      if (m.action.type === "go") input(s, p, m.action);
      if (
        [
          "op",
          "solve",
          "bonus",
          "repair",
          "event",
          "maintain",
          "buy",
          "route",
          "build",
          "skip",
        ].includes(m.action.type) &&
        allowed(s, p, m.action)
      )
        act(s, owner, m.action);
      return;
    }
    if (
      typeof id !== "string" ||
      !/^[a-f0-9-]{36}$/.test(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      !base[station]
    )
      return;
    if (!s.crew[id] && Object.keys(s.crew).length >= 8) {
      if (bots(s).length) resizeTeam(s, -1);
      else return;
    }
    keys.set(id, pairToken);
    s.crew[id] = {
      ...s.crew[id],
      name: name.slice(0, 16),
      station,
      seen: Date.now(),
    };
    const p = s.crew[id];
    if (s.phase === "lobby" || p.role == null)
      for (const [key, options] of Object.entries({
        role: roles,
        skin: skins,
        gear,
      })) {
        const n = m.action[key];
        p[key] = Number.isInteger(n) && options[n] ? n : 0;
      }
    if (!m.action.type) reportTask(s, p, m.action.working, false, Date.now());
    input(s, p, m.action);
    if (allowed(s, p, m.action)) act(s, id, m.action);
  }
}
let retired = false,
  socket;
function connect() {
  const ws = (socket = new WebSocket(
    parent.location.origin.replace("http", "ws"),
  ));
  ws.onopen = () => {
    send = (m) => {
      if (ws.readyState === 1 && (!m.state || ws.bufferedAmount < 8192))
        ws.send(JSON.stringify(m));
    };
    send({ auth: host ? hash.slice(5) : hash });
    hello();
  };
  ws.onmessage = (e) => receive(JSON.parse(e.data));
  ws.onclose = () => {
    online = false;
    if (!retired) setTimeout(connect, 1600);
  };
}
function hello() {
  if (!host && name) send({ action: pilot() });
}
function save() {
  if (host && !window.preview && !retired)
    sessionStorage["save" + hash] = JSON.stringify(s);
}
function startNetwork() {
  if (window.dev) {
    if (hash) connect();
    return;
  }
  const bind = (bindRoom) => {
    send = bindRoom(code, host, receive, (v) => (online = v));
    hello();
  };
  if (window.bindRoom) bind(window.bindRoom);
  else import("./transport.js").then(({ bindRoom }) => bind(bindRoom));
}
if (!window.preview) startNetwork();
setInterval(hello, 2200);
addEventListener("pagehide", save);
function action(type, data = {}) {
  const a = { ...pilot(), type, turn: s.turn, ...data };
  if (type === "walk" || type === "go") {
    a.moveId = ++moveId;
    sessionStorage.moveId = moveId;
    if (!host && !pad) playbackView.command(s, a, performance.now());
  }
  if (host) {
    input(s, s.crew[id], a);
    if (allowed(s, s.crew[id], a)) act(s, id, a);
    save();
  } else send({ action: a });

  render();
}
let prev = performance.now(),
  pub = 0;
setInterval(() => {
  if (window.preview || retired) return;
  let now = performance.now();
  if (host) {
    keys.set("host", pairToken);
    if (tv) delete s.crew.host;
    else
      s.crew.host = {
        ...s.crew.host,
        name,
        station,
        ...outfit(),
        seen: Date.now(),
      };
    for (let [k, v] of Object.entries(s.crew))
      if (!v.bot && Date.now() - v.seen > 15000) {
        delete s.crew[k];
        keys.delete(k);
      }
    tick(s, Math.min(0.5, (now - prev) / 1000));
    const moving =
      s.phase === "flight" &&
      Object.values(s.crew).some((p) => p.walking || p.path?.length);
    if (
      now - pub >=
      (s.phase === "away" || moving || (s.run && s.phase === "flight")
        ? window.dev
          ? 50
          : 110
        : window.dev
          ? 105
          : 350)
    ) {
      s.stamp = Date.now();
      reportTask(s, s.crew.host, currentTask, false, s.stamp);
      // Guests need only the current puzzle at each station.
      const bags = Object.fromEntries(
        Object.entries(s.bags || {}).map(([k, bag]) => [k, bag.slice(0, 1)]),
      );
      send({ state: { ...s, bags } });
      save();
      pub = now;
    }
  }
  prev = now;
  if (pressed.size && now - lastMove > 180) motion();
  $("#status").textContent = host
    ? online
      ? "ONLINE"
      : tr("LOKAL")
    : !hash
      ? "OFFLINE"
      : Date.now() - last < 4500
        ? tr("VERBUNDEN")
        : tr("VERBINDE …");
  render();
  const task = document.hidden
    ? null
    : ($("#console:not([hidden]) #task:has(.puzzle)")?.dataset.key ?? null);
  if (task !== currentTask) {
    currentTask = task;
    if (task && matchMedia("(max-width:850px), (pointer:coarse)").matches) {
      requestAnimationFrame(() =>
        $("#console:not([hidden])")?.scrollIntoView({ block: "nearest" }),
      );
    }
    hello();
  }
  audioFrame(s, pad);
}, 60);
const btn = (a, t, cl = "") =>
  '<button class="' + cl + '" data-a="' + a + '">' + t + "</button>";
const partName = (x) =>
  labels[base.indexOf(x)] ||
  tr(parts[s.mods.find((m) => m.slot === x || m.extra?.includes(x))?.type]);
function teamControls() {
  if (!host) return "";
  const n = bots(s).length;
  return (
    '<div class="npcbox"><span>' +
    txt("NPC-Hilfe", "NPC crew") +
    '</span><button aria-label="' +
    txt("NPC entfernen", "Remove NPC") +
    '" data-a="fewer" ' +
    (!n ? "disabled" : "") +
    ">−</button><b>" +
    n +
    '</b><button aria-label="' +
    txt("NPC hinzufügen", "Add NPC") +
    '" data-a="more" ' +
    (n >= (s.mods.some((m) => m.type === 11 && !offline(s, m.slot)) ? 5 : 4) ||
    Object.keys(s.crew).length === 8
      ? "disabled"
      : "") +
    ">+</button></div>"
  );
}
function roster() {
  return (
    '<div class="row"><small>CREW</small><small>' +
    Object.keys(s.crew).length +
    " / 8</small></div>" +
    Object.entries(s.crew)
      .map(
        ([k, p], i) =>
          '<div class="member"><canvas class="mini" width="48" height="48"></canvas>' +
          esc(p.name) +
          (k === id ? " " + tr("(du)") + "" : "") +
          "<small>" +
          (p.bot
            ? "NPC · " + pick(roles[p.role])
            : s.phase === "lobby"
              ? k === "host"
                ? "HOST"
                : tr("BEREIT")
              : pick(roles[p.role] || roles[0]) + " · Lv " + rank(p)) +
          "</small></div>",
      )
      .join("")
  );
}
function invite() {
  return (
    '<div class="invite">' +
    btn("copy", "⧉ &nbsp; " + tr("Link kopieren") + "", "wide") +
    btn("qr", "QR") +
    "</div>"
  );
}
function scene() {
  return (
    '<section class="scene"><div class="eyebrow">' +
    tr("SEKTOR") +
    " " +
    String(s.run ? total(s) : s.level).padStart(2, "0") +
    " / " +
    (s.run ? s.run.length || "∞" : s.map.length) +
    "</div><h1>" +
    [
      tr("Glutgürtel"),
      tr("Ionennebel"),
      tr("Eisbruch"),
      tr("Schattenriff"),
      tr("Sonnenkern"),
      txt("Jadestrom", "Jade Stream"),
      txt("Pulsarsee", "Pulsar Sea"),
      txt("Rostmond", "Rust Moon"),
      txt("Nullzone", "Null Zone"),
      txt("Sternentor", "Star Gate"),
    ][s.level - 1] +
    '</h1><canvas width="320" height="154" id="ship"></canvas>' +
    (s.phase === "lobby"
      ? '<div class="route">' +
        s.map
          .map((_, i) => "<b>" + String(i + 1).padStart(2, "0") + "</b>")
          .join("") +
        "</div><p>" +
        txt(
          "Steuert das Schiff gemeinsam und baut es unterwegs aus.",
          "Fly together and expand your ship along the way.",
        ) +
        "</p>"
      : '<div class="hud">' +
        [tr("Hülle"), tr("Schild"), tr("Kurs")]
          .map(
            (l, i) =>
              "<div>" +
              l +
              ' <strong id="val' +
              i +
              '"></strong><meter id="bar' +
              i +
              '" min="0" max="' +
              [hullLimit(s), 60, 100][i] +
              '"></meter></div>',
          )
          .join("") +
        '</div><div id="warning"></div>') +
    "</section>"
  );
}
function blueprint() {
  const free = slots(s);
  const slot = free.includes(selectedSlot) ? selectedSlot : null;
  const connected = slot == null ? [] : links(s, slot);
  const grid = Array.from({ length: 15 }, (_, i) => {
    if (free.includes(i)) {
      const neighbours = links(s, i);
      const n = neighbours.length;
      return btn(
        "slot" + i,
        i === slot ? "✓" : "＋<b>" + n + "</b>",
        i === slot
          ? "chosen"
          : neighbours.includes(affinity[part])
            ? "favored"
            : "",
      );
    }
    const label = partName(i);
    if (!label) return "<div></div>";
    return (
      '<span class="' +
      (offline(s, i) ? "bad" : connected.includes(i) ? "linked" : "") +
      '">' +
      (base.includes(i)
        ? label
        : label.replace(/(Doppel|Konden|Panze|Capaci)/, "$1<wbr>")) +
      "</span>"
    );
  }).join("");
  const intro =
    '<p class="spec">' +
    (s.run && part === 0
      ? txt("20 % mehr Geschwindigkeit", "20% faster")
      : s.run && part === 2
        ? txt("Außenkante · +1 Laserschaden", "Outer edge · +1 laser damage")
        : tr(bonus[part])) +
    "<br><b>★ " +
    partName(affinity[part]) +
    txt(" nebenan · doppelter Startbonus", " next door · double launch bonus") +
    '</b></p><div class="dock">' +
    grid +
    "</div>";
  if (s.run && slot != null && !fitsModule(s, slot, part))
    return (
      intro +
      "<p>" +
      txt(
        "Passt hier nicht. Laser außen, Reaktor in freie 2×2-Ecke, Abfangjäger bis sechs Felder.",
        "Does not fit. Laser on outer edge, reactor in free 2×2 corner, interceptor up to six cells.",
      ) +
      "</p>"
    );
  if (slot == null)
    return (
      intro +
      '<p class="spec">' +
      txt(
        "Wähle ein Feld. Die Zahl zeigt aktive Nachbarn. Jede gemeinsame Kante gibt bei jedem Start einen Bonus.",
        "Pick a tile. Numbers count active neighbours. Each shared edge gives a bonus at every launch.",
      ) +
      "</p>"
    );
  const gain = supply(s, slot, part);
  const start = departure({ ...s, mods: [...s.mods, { slot, type: part }] });
  const effects = [
    [
      s.run ? gain.thrust * 0.4 : gain.thrust,
      s.run ? "Boost" : txt("Kurs", "Course"),
      s.run ? "s" : "%",
    ],
    [gain.ammo, txt("Salven", "Volleys"), ""],
    [gain.boost, "Boost", "s"],
    [gain.spares, txt("Reparatur", "Repairs"), ""],
    [gain.shield, tr("Schild"), ""],
  ]
    .filter(([n]) => n)
    .map(([n, label, unit]) => label + " +" + n + unit);
  return (
    intro +
    '<div class="launchStats" aria-live="polite"><b>' +
    (effects.join(" · ") || txt("Keine aktive Verbindung", "No active link")) +
    "</b><br>" +
    txt("Startwerte", "Launch") +
    " · " +
    (s.run ? "" : txt("Kurs", "Course") + " " + start.thrust + "% · ") +
    "Laser " +
    start.ammo +
    "/4 · " +
    tr("Schild") +
    " " +
    start.shield +
    "/60 · Boost " +
    Math.ceil(start.boost + (s.run ? Math.min(20, start.thrust * 0.4) : 0)) +
    "s · " +
    txt("Reserve", "Spares") +
    " " +
    start.spares +
    "/60</div>" +
    btn(
      "launch",
      txt("Bauen & starten", "Build & launch") + " →",
      "primary wide",
    )
  );
}
function cockpit() {
  if (s.phase === "decision") return vote(s, pad ? owner : id);
  if (pad && s.phase !== "flight" && !s.run)
    return (
      "<h2>" +
      esc(s.crew[owner]?.name || "…") +
      "</h2><p>" +
      txt("Gekoppelt. Weiter am PC.", "Paired. Continue on your PC.") +
      "</p>"
    );
  if (s.phase === "lobby")
    return (
      '<small class="accent">' +
      tr("VOR DEM START") +
      "</small><h2>" +
      tr("Deine Crew") +
      "</h2>" +
      '<div class="tools">' +
      invite() +
      btn("train", txt("Training", "Practice"), "train") +
      "</div>" +
      setup(host) +
      (!(host && tv) ? wardrobe() : "") +
      teamControls() +
      roster() +
      '<div class="lobbyActions">' +
      (!(host && tv) ? btn("rename", tr("Namen ändern"), "text") : "") +
      (host
        ? btn("tv", (tv ? "▣ " : "□ ") + txt("Nur TV", "TV only"), "text")
        : "") +
      "</div>" +
      (host
        ? btn("start", "" + tr("Flug starten") + " &nbsp; →", "primary wide")
        : "<p>" + tr("Warte auf den Start …") + "</p>")
    );
  if (s.phase === "map") return destinations();
  if (s.phase === "dock") {
    if (!s.offers.includes(part)) part = s.offers[0];
    return (
      shop() +
      (s.run
        ? s.run.visited !== total(s)
          ? btn(
              "op.salvage.0",
              txt("Station erkunden · 90 s", "Explore station · 90 s"),
              "wide",
            )
          : "<p>" + result(s) + "</p>"
        : "") +
      '<small class="accent">' +
      tr("WERFT") +
      "</small><h2>" +
      tr("Modul andocken") +
      '</h2><div class="grid">' +
      s.offers
        .map((i) => btn("part" + i, tr(parts[i]), i === part ? "active" : ""))
        .join("") +
      "</div>" +
      blueprint() +
      (s.run ? refit(s, selectedSlot, partName) : "")
    );
  }
  if (s.phase !== "flight")
    return (
      "<h2>" +
      {
        pause: tr("Flug pausiert"),
        win: tr("Ziel erreicht!"),
        lost: tr("Schiff verloren"),
      }[s.phase] +
      "</h2>" +
      (s.run
        ? report(s) +
          (host && s.phase === "pause" && s.run.mode !== 4
            ? btn("store", txt("Flug speichern", "Save flight"), "wide")
            : "")
        : "") +
      teamControls() +
      roster() +
      (host
        ? btn(
            s.phase === "pause" ? "pause" : "reset",
            s.phase === "pause" ? tr("Weiterfliegen") : tr("Zur Lobby"),
            "primary wide",
          )
        : "<p>" + tr("Warte auf den Host …") + "</p>")
    );
}
function render() {
  if (s?.phase !== "dock") selectedSlot = null;
  if (s?.phase !== "flight") showMods = false;
  const connected = s && paired(s.crew[pad ? owner : id]);
  $("#pair").textContent =
    pad || !name || (host && tv) || (!hash && !host)
      ? ""
      : (connected ? "✓ " : "") + txt("Handy", "Phone");
  if (connected && $("#pairDialog")) $("#pairDialog").remove();
  if (pad && !connected) {
    ui.innerHTML =
      '<section class="card join">' +
      txt("Verbinde mit deinem PC …", "Connecting to your PC …") +
      "</section>";
    signature = "";
    return;
  }
  if (!host && (!name || !hash)) {
    if (!$("#nick"))
      ui.innerHTML =
        '<section class="card join">' +
        (!hash
          ? "<h2>" +
            tr("Einladung nötig") +
            "</h2>" +
            tr("Öffne den Crew-Link vom Host.") +
            ""
          : '<small class="accent">DRIFTCREW</small><h2>' +
            tr("An Bord kommen") +
            '</h2><form><input id="nick" required maxlength="16" placeholder="' +
            tr("Dein Name") +
            '" autocomplete="off">' +
            btn("join", "" + tr("Beitreten") + " →", "primary wide") +
            "</form>") +
        "</section>";
    return;
  }
  if (!s) {
    ui.innerHTML =
      '<div class="card join">' + tr("Warte auf die Brücke …") + "</div>";
    return;
  }
  if (!host && !pad && !s.crew[id] && Object.keys(s.crew).length >= 8) {
    ui.innerHTML =
      '<section class="card join">' +
      txt("Crew voll", "Crew full") +
      "</section>";
    signature = "";
    return;
  }
  if (s.run) record(s);
  document.body.dataset.phase = s.phase;
  if (s.phase !== "lobby") $("#sim")?.close();
  document.body.classList.toggle("flight", s.phase === "flight");
  if (s.phase === "away") {
    if (!$("#awayBoard")) {
      pressed.clear();
      opened = false;
      signature = "";
    }
    landing(ui, s, pad ? owner : id, host);
    return;
  }
  if (s.phase === "flight") {
    if (!document.querySelector(".bridge")) window.scrollTo(0, 0);
    flight();
    return;
  }
  opened = false;
  pressed.clear();

  const sig = JSON.stringify([
    s.phase,
    s.turn,
    s.run?.choice?.votes,
    s.mods,
    s.run?.goods,
    s.run?.freight,
    config(),
    s.level,
    Object.entries(s.crew).map(([k, p]) => [
      k,
      p.name,
      p.role,
      p.skin,
      p.gear,
      paired(p),
    ]),
    station,
    part,
    selectedSlot,
    s.map.length,
    s.phase === "map" ? s.path : null,
    s.broken,
    s.credits,
    s.stock,
    tv,
    outfit(),
  ]);
  if (signature !== sig) {
    signature = sig;
    ui.innerHTML =
      (s.phase === "map" && (!pad || s.run) ? starMap() : scene()) +
      '<section class="card">' +
      cockpit() +
      "</section>" +
      (s.phase === "lobby"
        ? ""
        : "<footer>" +
          btn("copy", "⧉ " + tr("Link kopieren") + "") +
          (host && s.phase === "flight" ? btn("pause", "Ⅱ Pause") : "") +
          (host ? btn("abort", tr("Zur Lobby")) : "") +
          "</footer>");
  }
  if ($("#clock")) $("#clock").textContent = Math.ceil(s.run.choice.left) + "s";
  if ($("#warning")) {
    [s.hp, s.shield, s.dist].forEach((v, i) => {
      $("#val" + i).textContent =
        Math.floor(v + 0.001) +
        (i === 2
          ? " %" + (s.thrust > 0.1 ? " ↗ " + Math.round(s.thrust + s.dist) : "")
          : "");
      $("#bar" + i).value = v;
    });
    $("#warning").textContent =
      s.phase === "flight"
        ? s.hit > s.time
          ? tr("TREFFER!")
          : s.rocks.length
            ? "⚠ " +
              tr("Einschlag in") +
              " " +
              Math.ceil(s.rocks[0] - s.time) +
              " s · " +
              s.rocks.length +
              " " +
              tr("im Anflug") +
              ""
            : tr("Flugbahn frei")
        : "";
  }
}
function animate(t) {
  if (s) draw(s, t);
  if (s?.run && $("#radar")) radar($("#radar"), s, s.crew[pad ? owner : id], t);
  if ($("#deck"))
    deck(
      $("#deck"),
      host ? s : playbackView.view(s, t),
      host && tv ? "" : id,
      partName,
      t,
      hints,
    );
  if ($("#portrait"))
    avatar(
      $("#portrait"),
      outfit(),
      t,
      Math.max(0, Object.keys(s.crew).indexOf(id)),
    );
  if (s)
    document
      .querySelectorAll(".mini")
      .forEach((el, i) => avatar(el, Object.values(s.crew)[i] || {}, t, i));
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
let timeout;
function toast(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("#toast").textContent = ""), 1800);
}
function handle(a) {
  if (a === "moreJobs" || a.startsWith("step.")) {
    const command = guideClick(a);
    if (!command) return render();
    if (command.startsWith("go")) return travel(+command.slice(2), true);
    if (command === "tab.1") {
      switchTab(1);
      render();
      $("#ops").scrollTop = 0;
      if (!roomLayout.matches)
        $("#ops nav")?.scrollIntoView({ block: "nearest" });
      return;
    }
    return handle(command);
  }
  if (a === "recall" && host && s.phase === "away") {
    if (
      confirm(
        txt("Alle ohne Beute zurückholen?", "Recall everyone without loot?"),
      )
    )
      action("recall");
    return;
  }
  if (a === "store" && host && s.phase === "pause" && s.run?.mode !== 4) {
    localStorage.driftSave = JSON.stringify(s);
    return toast(txt("Flug gespeichert", "Flight saved"));
  }
  if (a === "resume" && host && s.phase === "lobby" && localStorage.driftSave) {
    const past = JSON.parse(localStorage.driftSave);
    for (const [key, p] of Object.entries(past.crew))
      if (!p.bot && !s.crew[key]) delete past.crew[key];
    for (const [key, p] of Object.entries(s.crew))
      if (!p.bot)
        past.crew[key] = {
          ...p,
          ...past.crew[key],
          name: p.name,
          seen: p.seen,
          role: p.role,
          skin: p.skin,
          gear: p.gear,
        };
    while (Object.keys(past.crew).length > 8) resizeTeam(past, -1);
    past.turn = Math.max(s.turn, past.turn) + 1;
    s = past;
    save();
    return render();
  }
  if (a.startsWith("tab.")) {
    switchTab(+a.slice(4));
    if ($("#ops")) $("#ops").scrollTop = 0;
    return render();
  }
  if (a.startsWith("op.")) {
    const [, op, v, to] = a.split(".");
    return action("op", { op, v: +v, to: +to, delta: +to });
  }
  if (a === "skip") return action("skip");
  if (a === "train") return training();
  let n = Number(a.slice(-1));
  if (a === "more" || a === "fewer")
    return action("team", { delta: a === "more" ? 1 : -1 });
  if (a === "tv") {
    if (tv && Object.keys(s.crew).length >= 8) {
      if (bots(s).length) resizeTeam(s, -1);
      else return toast(txt("Crew voll", "Crew full"));
    }
    tv = !tv;
    sessionStorage.tv = tv ? "yes" : "no";
    signature = "";
  }
  if (a === "recharge") {
    const task = $("#task");
    if (task) {
      task.dataset.manual = task.dataset.key;
      task.dataset.key = "";
      render();
    }
    return;
  }
  if (a === "use") {
    opened = !opened;
    return render();
  }
  if (
    a === "start" &&
    tv &&
    !Object.keys(s.crew).filter((k) => k !== "host").length
  )
    return toast(txt("Erst Crew einladen", "Invite crew first"));
  if (a.startsWith("route")) return action("route", { col: n });
  if (a.startsWith("buy")) return action("buy", { item: n });
  if (a.startsWith("go")) return travel(+a.slice(2));
  if (a === "copy")
    navigator.clipboard.writeText(link).then(
      () => toast(tr("Crew-Link kopiert")),
      () => prompt(tr("Crew-Link"), link),
    );
  if (a === "pair") {
    if (window.dev && link.includes("127.0.0.1")) {
      toast(txt("Internet-Tunnel fehlt", "Tunnel unavailable"));
      return;
    }
    const d = document.createElement("dialog");
    d.id = "pairDialog";
    d.innerHTML =
      "<h2>" +
      txt("Handy koppeln", "Pair phone") +
      "</h2>" +
      renderSVG(link + "~" + id + "~" + pairToken) +
      "<p>" +
      txt(
        "Mit deiner Handykamera scannen. Der PC bleibt deine Brücke.",
        "Scan with your phone camera. Your PC stays on the bridge.",
      ) +
      "</p>" +
      btn("close", tr("Schließen"), "wide");
    document.body.append(d);
    d.showModal();
    d.oncancel = () => d.remove();
  }
  if (a === "qr") {
    let d = document.createElement("dialog");
    d.innerHTML = renderSVG(link) + btn("close", tr("Schließen"), "wide");
    document.body.append(d);
    d.showModal();
    d.oncancel = () => d.remove();
  }
  if (a === "close") $("dialog")?.remove();
  if (a === "rename") {
    let v = prompt(tr("Dein Name"), name)?.trim();
    if (v) {
      sessionStorage.nick = name = v.slice(0, 16);
      hello();
    }
  }
  if (a === "abort" && confirm(tr("Flug für alle beenden?"))) action("reset");
  if (a === "start") {
    switchTab(0);
    return action("start", config());
  }
  if (["pause", "reset"].includes(a)) action(a);
  if (a.startsWith("part")) part = +a.slice(4);
  if (a.startsWith("slot")) {
    selectedSlot = Number(a.slice(4));
    requestAnimationFrame(() =>
      $(".launchStats + [data-a=launch]")?.scrollIntoView({ block: "nearest" }),
    );
  }
  if (a === "launch" && s.phase === "dock" && slots(s).includes(selectedSlot)) {
    action("build", { slot: selectedSlot, part });
  }
  if (a === "modules") showMods = !showMods;
  render();
}
ui.onsubmit = (e) => {
  e.preventDefault();
  let v = $("#nick").value.trim();
  if (v) {
    sessionStorage.nick = name = v;
    hello();
    render();
  }
};
document.onclick = (e) => {
  if (e.target.id === "radar" && s.run) {
    const box = e.target.getBoundingClientRect(),
      room = at(s, s.crew[pad ? owner : id]);
    if (room !== 8 && room !== 6)
      return toast(
        txt("Erst zur Steuerung oder zum Laser", "Go to helm or laser first"),
      );
    return action("op", {
      op: room === 8 ? "lane" : "fire",
      v: Math.floor((5 * (e.clientY - box.top)) / box.height),
    });
  }
  const route = e.target.closest("[data-route]")?.dataset.route;
  if (route !== undefined) return handle("route" + route);
  let a = e.target.closest("button")?.dataset.a;
  if (a && a !== "join") handle(a);
};
$("#audio").onclick = () => audioToggle();
// Fullscreen the persistent shell so a live update can replace its game frame.
const screenDoc = window.reloadGame ? parent.document : document;
const fullButton = $("#full");
function syncFull() {
  const active = !!screenDoc.fullscreenElement;
  fullButton.setAttribute("aria-pressed", String(active));
  fullButton.setAttribute(
    "aria-label",
    active ? txt("Vollbild beenden", "Exit fullscreen") : tr("Vollbild"),
  );
  const corners = active
    ? "M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"
    : "M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6";
  fullButton.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="' +
    corners +
    '"/></svg>';
}
syncFull();
screenDoc.addEventListener("fullscreenchange", syncFull);
fullButton.onclick = async () => {
  try {
    if (screenDoc.fullscreenElement) await screenDoc.exitFullscreen();
    else
      await screenDoc.documentElement.requestFullscreen({
        navigationUI: "hide",
      });
  } catch {
    toast(
      txt(
        "Vollbild nicht verfügbar. Öffne das Spiel im Browser.",
        "Fullscreen unavailable. Open the game in your browser.",
      ),
    );
  }
};
addEventListener("hashchange", () => location.reload());
function wardrobe() {
  const opts = (key, list) =>
    '<select aria-label="' +
    key +
    '" data-setting="' +
    key +
    '">' +
    list
      .map(
        (v, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === outfit()[key] ? "selected" : "") +
          lock(key, i) +
          ">" +
          pick(v) +
          (lock(key, i) ? " 🔒" : "") +
          "</option>",
      )
      .join("") +
    "</select>";
  return (
    '<div class="wardrobe"><canvas id="portrait" width="48" height="48"></canvas><div class="loadout">' +
    [
      [txt("Rolle", "Role"), "role", roles],
      ["Skin", "skin", skins],
      [txt("Zubehör", "Gear"), "gear", gear],
    ]
      .map(
        ([label, key, list]) =>
          "<label>" + label + opts(key, list) + "</label>",
      )
      .join("") +
    '<span class="trait">✦ ' +
    roles[outfit().role][2 + lang] +
    "</span></div></div>"
  );
}
ui.onchange = (e) => {
  const key = e.target.dataset.setting;
  if (key) {
    localStorage[key] = e.target.value;
    hello();
    render();
  }
};
const marketName = (m) =>
  [
    txt("Freier Flug", "Open space"),
    txt("Reisender Händler", "Travelling merchant"),
    txt("Handelsstation", "Trading hub"),
  ][m];
function shop() {
  return (
    "<small>" +
    marketName(market(s)) +
    " · " +
    s.credits +
    ' CR</small><div class="stock">' +
    s.stock
      .map((i) => btn("buy" + i, pick(goods[i]) + " · " + cost(s, i) + " CR"))
      .join("") +
    "</div>"
  );
}
function destinations() {
  const forced = s.map[s.level].filter((_, i) => reachable(s, i)).length === 1;
  return (
    '<small class="accent">' +
    s.credits +
    " CR</small><h2>" +
    (forced
      ? txt("Weiterflug", "Onward")
      : txt("Route wählen", "Choose route")) +
    " · " +
    (s.run ? total(s) + 1 : s.level + 1) +
    "/" +
    (s.run ? s.run.length || "∞" : s.map.length) +
    "</h2>" +
    s.map[s.level]
      .map((type, i) => {
        const v = scenarios[type],
          next = scenarios[secondEvent(s, s.level, i)];
        return reachable(s, i)
          ? btn(
              "route" + i,
              (s.run ? preview(s, s.level, i) : "") +
                '<b style="color:' +
                v[5] +
                '">' +
                v[6] +
                " " +
                pick(v) +
                "</b><br>" +
                v[2 + lang] +
                (next && !s.run
                  ? "<br>50% · " + next[6] + " " + pick(next)
                  : "") +
                "<br>" +
                ["", "◇ ", "✦ "][s.markets[s.level][i]] +
                marketName(s.markets[s.level][i]),
              "choice lane" + i,
            )
          : "";
      })
      .join("") +
    "<p>" +
    txt(
      "Distanz " +
        distance(s.level + 1) +
        (forced
          ? " km · Nur diese Verbindung ist offen."
          : " km · Die erste Wahl legt den Pfad für alle fest."),
      "Distance " +
        distance(s.level + 1) +
        (forced
          ? " km · Only this link is open."
          : " km · The first choice sets the route for everyone."),
    ) +
    "</p>"
  );
}
function starMap() {
  const count = Math.min(s.map.length, s.run?.length || 10);
  const graph = routeGraph(s),
    here = s.level - 1;
  const possible = future(graph, here, s.path[here]);
  const all = future(graph, 0, 1);
  const choices = [...possible[s.level]];
  const branches = choices.map((j) => future(graph, s.level, j));
  const vias = (row, col) =>
    choices
      .map((lane, i) => (branches[i][row].has(col) ? "via" + lane : ""))
      .join(" ");
  const x = (col) => 50 + col * 100,
    y = (row) => (count - 1 - row) * 60 + 30;
  const lines = [],
    nodes = [];
  for (let row = 0; row < count; row++) {
    const cy = y(row);
    const gridRow = count - row;
    nodes.push(
      `<span class="sectorNo" style="grid-area:${gridRow}/1;color:${row === here ? "#ffab69" : row === s.level ? "#78ffde" : "#a8b7d4"}">${String(row + 1).padStart(2, "0")}</span>`,
    );
    for (const col of all[row]) {
      const cx = x(col),
        v = scenarios[s.map[row][col]],
        flown = s.path[row] === col;
      const available = possible[row].has(col);
      const next = row === s.level && available;
      const state = flown
        ? row === here
          ? "here"
          : "flown"
        : next
          ? "waypoint"
          : available
            ? "ahead"
            : "locked";
      for (const to of row === count - 1 ? [] : graph[row]?.[col] || []) {
        const line =
          flown && s.path[row + 1] === to
            ? "flown"
            : !available
              ? "locked"
              : row === here
                ? "next"
                : "ahead";
        const tx = x(to);
        const via = row === here ? "via" + to : vias(row, col);
        lines.push(
          `<path class="${line} ${via}" d="M${cx} ${cy - 12} C${cx} ${cy - 42} ${tx} ${cy - 18} ${tx} ${cy - 48}"/>`,
        );
      }
      const market = s.markets[row][col];
      const label = s.run ? zoneTitle(s, row, col) : pick(v);
      const tag = next ? "button" : "div";
      nodes.push(`<${tag} class="stop ${state} ${vias(row, col)}" ${next ? 'data-route="' + col + '"' : ""}
        style="grid-area:${gridRow}/${col + 2}" title="${row + 1} · ${label} · ${marketName(market)}">
        <b style="color:${v[5]}">${v[6]}</b><span>${label.replace("Meteoritenschauer", "Meteoriten&shy;schauer")}</span><i>${market === 2 ? "✦" : market ? "◇" : ""}</i>
      </${tag}>`);
    }
  }
  return `<section class="atlas"><div class="mapKey"><span>${txt("Geflogen", "Flown")}</span><span>${txt("Nächster Sprung", "Next jump")}</span><span>${txt("Gesperrt", "Locked")}</span></div>
    <div class="map" style="--rows:${count}"><svg viewBox="0 0 300 ${count * 60}" preserveAspectRatio="none" aria-hidden="true">
    ${lines.join("")}</svg>${nodes.join("")}</div>
    <div class="mapTrade">◇ ${marketName(1)}　✦ ${marketName(2)}</div></section>`;
}
// Keep native editing and scrolling, but don't let a long press on a game
// control select its label and hand the gesture to mobile search.
document.addEventListener("contextmenu", (e) => {
  if (
    (e.pointerType === "touch" || matchMedia("(pointer:coarse)").matches) &&
    !e.target.closest("input,textarea,select,a,[contenteditable=true]")
  )
    e.preventDefault();
});
const pressed = new Set();
let lastMove = 0;
function motion() {
  autoRoom = null;
  lastMove = performance.now();
  if (s.phase === "away")
    return action("op", {
      op: "stride",
      v: +pressed.has("d") - pressed.has("a"),
      delta: +pressed.has("s") - pressed.has("w"),
    });
  action("walk", {
    dx: +pressed.has("d") - pressed.has("a"),
    dy: +pressed.has("s") - pressed.has("w"),
  });
}
function travel(slot, guided = false) {
  if (!guided) clearGuide();
  showMods = false;
  const me = s.crew[pad ? owner : id];
  if (!me || s.phase !== "flight") return;
  if (pad && !me.path?.length && at(s, me) === slot) return;
  autoRoom =
    !pad && matchMedia("(max-width:850px), (pointer:coarse)").matches
      ? { slot, turn: s.turn, seq: moveId + 1 }
      : null;
  opened = false;
  pressed.clear();
  action("go", { slot });
}
ui.addEventListener("travel", (e) => travel(e.detail));
document.onkeydown = (e) => {
  if (
    !["flight", "away"].includes(s?.phase) ||
    !name ||
    pad ||
    $("dialog") ||
    (host && tv) ||
    e.repeat
  )
    return;
  const k = e.key.toLowerCase();
  if (["w", "a", "s", "d"].includes(k)) {
    opened = false;
    pressed.add(k);
    motion();
  }
  if (s.phase === "away") {
    if (k === "e") $("#exUse button")?.click();
    return;
  }
  if (s.run && ["arrowup", "arrowdown", " "].includes(k)) {
    e.preventDefault();
    const room = at(s, s.crew[id]),
      v = Math.max(
        0,
        Math.min(
          4,
          (room === 6 ? s.run.aim : s.run.lane) +
            (k === "arrowup" ? -1 : k === "arrowdown" ? 1 : 0),
        ),
      );
    if (room === 6 || room === 8)
      action("op", { op: room === 6 ? "fire" : "lane", v });
    return;
  }
  if (k === "e") {
    const job = s.run && !opened && localAction();
    handle(job ? "step." + job.id : "use");
  }
  if (k === "escape") clearGuide();
  if (k === "escape" && showMods && roomLayout.matches) {
    showMods = false;
    render();
    $(".roomToggle")?.focus();
    return;
  }
  if (k === "escape") {
    opened = false;
    render();
  }
  if (/^[1-5]$/.test(k)) travel(base[+k - 1]);
};
document.onkeyup = (e) => {
  if (pressed.delete(e.key.toLowerCase())) motion();
};
window.onblur = () => {
  if (pressed.size) {
    pressed.clear();
    motion();
  }
};
function alerts(s) {
  const hints = new Map();
  for (const { slot, type, station, urgency } of needs(s)) {
    if (s.run && (type === "gun" || type === "solve")) continue;
    const event = type === "event";
    const repair = type === "repair";
    const maintenance = type === "maintain";
    const down = maintenance && s.time >= s.service.until;
    const deadline = maintenance
      ? down
        ? s.service.failAt
        : s.service.until
      : event
        ? s.event.until
        : !repair && station === 1
          ? s.rocks[0]
          : null;
    const seconds =
      deadline == null
        ? ""
        : " " + Math.max(0, Math.ceil(deadline - s.time)) + "s";
    const label = maintenance
      ? down
        ? txt("Aus", "Off")
        : txt("Wartung", "Service")
      : repair
        ? txt("Reparatur", "Repair")
        : event
          ? txt("Alarm", "Alert")
          : [
              txt("Schub", "Thrust"),
              txt("Feuer", "Fire"),
              txt("Laden", "Charge"),
              "Boost",
              txt("Hülle", "Hull"),
            ][station];
    const urgent = repair || event || urgency >= 90;
    hints.set(slot, {
      label: label + seconds,
      urgent,
      color: urgent ? "#ff796b" : "#ffd070",
    });
  }
  for (const h of s.run?.haz || [])
    hints.set(h.i, { label: danger(h.k), urgent: true, color: "#ff8568" });
  return hints;
}
const roomLayout = matchMedia("(min-width: 851px) and (pointer: fine)");
roomLayout.addEventListener("change", () => {
  showMods = false;
  signature = "";
});
function roomButtons(room, dest, desktop) {
  const buttons = base
    .concat(
      s.mods.flatMap((m) =>
        desktop ? [m.slot, ...(m.extra || [])] : [m.slot],
      ),
    )
    .map((slot, i) => {
      const inactive =
        i >= 5 &&
        s.mods.length > 4 &&
        !s.broken.includes(slot) &&
        s.service?.slot !== slot;
      const shortcut =
        i < 5 ? '<span class="shortcut">' + (i + 1) + " </span>" : "";
      const prefix = s.broken.includes(slot) ? "⚠ " : shortcut;
      const module = s.mods.find(
        (m) => m.extra?.includes(slot) || m.slot === slot,
      );
      const suffix =
        desktop && module?.extra
          ? " " + ([module.slot, ...module.extra].indexOf(slot) + 1)
          : "";
      const label = prefix + partName(slot) + suffix;
      return btn(
        "go" + slot,
        (desktop ? '<span class="roomName">' + label + "</span>" : label) +
          '<span class="hint"></span><span class="operator"></span>',
        (inactive ? "passive " : "") +
          (dest === slot ? "target" : room === slot ? "active" : ""),
      );
    });
  if (!desktop)
    return (
      buttons.join("") +
      (s.mods.length > 4
        ? btn(
            "modules",
            txt("Module", "Modules") + " " + (showMods ? "−" : "+"),
            "toggleMods",
          )
        : "")
    );
  return (
    buttons.slice(0, 5).join("") +
    '<button data-a="modules" class="roomToggle" aria-expanded="' +
    showMods +
    '" aria-controls="roomList" ' +
    (!s.mods.length ? "disabled" : "") +
    ">" +
    txt("Module", "Modules") +
    " " +
    s.mods.length +
    " " +
    (showMods ? "▾" : "▴") +
    '<span class="hint"></span></button>' +
    '<div id="roomList" ' +
    (showMods ? "" : "hidden") +
    ">" +
    buttons.slice(5).join("") +
    "</div>"
  );
}
document.addEventListener(
  "click",
  (e) => {
    if (
      showMods &&
      roomLayout.matches &&
      !e.target.closest("#roomList,.roomToggle")
    )
      showMods = false;
  },
  true,
);
let lastFix;
let hints = new Map();
function flight() {
  const desktop = roomLayout.matches && !pad;
  hints = alerts(s);
  const me = s.crew[pad ? owner : id],
    room = at(s, me),
    k = base.indexOf(room);
  if (k >= 0) station = k;
  const broken = s.broken.includes(room);
  const emergency = s.event && scenarios[s.event.type][4] === k && !broken;
  const service = !broken && s.service?.slot === room ? s.service : null;
  const bonusGame = !!s.run && k >= 0 && !broken && !service && !emergency;
  const can = broken || !!service || k >= 0;
  const dest = me?.path?.at(-1);
  if (!can || dest != null) opened = false;
  if (autoRoom && (autoRoom.turn !== s.turn || me?.moveId > autoRoom.seq))
    autoRoom = null;
  if (autoRoom && me?.moveId === autoRoom.seq && dest == null) {
    opened = can && !bonusGame && autoRoom.slot === room;
    autoRoom = null;
  }
  const active = can && dest == null && ((pad && !bonusGame) || opened);
  const sig = JSON.stringify([
    "flight",
    desktop,
    showMods,
    room,
    dest,
    active,
    s.turn,
    s.broken,
    s.event?.type,
    s.service?.slot,
    s.mods,
    bots(s).length,
    Object.keys(s.crew).length,
  ]);
  // Reattaching a held button releases pointer capture on Android.
  const holding =
    active &&
    $("#task [data-holding]") &&
    $("#task").dataset.key === taskKey(s, room);
  if (signature !== sig && !holding) {
    const prevTask = $("#console:not([hidden]) #task"),
      prevLabel = $("#job")?.textContent;
    signature = sig;
    ui.innerHTML =
      '<div class="bridge"><div class="telemetry"><b id="sector"></b><span id="health"></span><span id="shield"></span><span id="course"></span><b id="money"></b></div>' +
      (s.run ? '<section id="guide"></section>' : '<div id="incident"></div>') +
      '<div class="viewport">' +
      (!pad ? '<canvas id="deck"></canvas>' : "") +
      (s.run
        ? '<aside id="terminal"><canvas id="radar" width="520" height="180"></canvas><div id="ops"></div></aside>'
        : "") +
      '<div id="console" ' +
      (active ? "" : "hidden") +
      ' class="card">' +
      (pad && !bonusGame ? "" : btn("use", "×", "exit")) +
      '<small id="job"></small><div id="task"></div></div></div>' +
      (!(host && tv)
        ? '<div class="controls ' +
          (desktop ? "roomBar" : "") +
          '"><div class="jump ' +
          (showMods ? "expanded" : "") +
          '">' +
          roomButtons(room, dest, desktop) +
          "</div>" +
          (desktop && dest == null && !can
            ? '<span class="roomIdle">WASD</span>'
            : "") +
          (dest != null
            ? '<span class="travel">' +
              txt("Unterwegs zu ", "Walking to ") +
              partName(dest) +
              "</span>"
            : pad && !s.run && !can && room >= 0
              ? '<span class="travel">' +
                tr(bonus[s.mods.find((m) => m.slot === room).type]) +
                "</span>"
              : "") +
          ((!pad || bonusGame) && can && dest == null
            ? btn(
                "use",
                (desktop ? "E · " : "") +
                  (opened
                    ? txt("Schließen", "Close")
                    : broken
                      ? txt("Reparieren", "Repair")
                      : bonusGame
                        ? txt("Minispiel", "Minigame")
                        : partName(room)),
                "use",
              )
            : "") +
          "</div>"
        : "") +
      (s.run ? '<div id="flightNote" hidden></div>' : "") +
      '<div id="mission"></div><footer>' +
      (!pad ? btn("qr", "QR") + btn("copy", tr("Link kopieren")) : "") +
      teamControls() +
      (host ? btn("pause", "Ⅱ Pause") : "") +
      "</footer></div>";
    if (active && prevTask) {
      $("#task").replaceWith(prevTask);
      $("#job").textContent = prevLabel;
    }
  }
  if (s.run) {
    if (
      me?.fixed &&
      me.fixed.until > s.time &&
      me.fixed.turn === s.turn &&
      lastFix !== me.fixed.until
    ) {
      lastFix = me.fixed.until;
      toast(
        "✓ " +
          txt(
            [
              "Brand gelöscht",
              "Leck abgedichtet",
              "Alien vertrieben",
              "Eis entfernt",
              "Strom repariert",
              "Raum repariert",
            ],
            [
              "Fire out",
              "Breach sealed",
              "Alien repelled",
              "Ice cleared",
              "Power restored",
              "Room repaired",
            ],
          )[me.fixed.kind],
      );
    }
    guide(
      s,
      me,
      partName,
      active,
      result(s) ||
        (s.outcome?.until > s.time
          ? s.outcome.success
            ? "+15 CR"
            : txt("Zeit abgelaufen", "Time up")
          : ""),
    );
    panelRun(s, me, partName);
    const use = $(".controls .use");
    if (use) {
      use.classList.toggle("optional", bonusGame && !active);
      if (!active) {
        const title =
          (desktop && !localAction() ? "E · " : "") +
          (bonusGame
            ? txt("Bonusspiel", "Bonus game")
            : service
              ? txt("Wartung", "Service")
              : broken
                ? txt("Reparieren", "Repair")
                : txt("Aufgabe", "Task"));
        if (use.textContent !== title) use.textContent = title;
      }
    }
  }
  const workers = new Map();
  for (const p of Object.values(s.crew)) {
    const slot = workingAt(s, p);
    if (slot < 0) continue;
    if (!workers.has(slot)) workers.set(slot, []);
    workers.get(slot).push(p.name);
  }
  for (const button of ui.querySelectorAll(".jump button[data-a^=go]")) {
    const slot = Number(button.dataset.a.slice(2));
    const names = workers.get(slot) || [];
    const operator = button.querySelector(".operator");
    const who = names.length
      ? "⚙ " + names[0] + (names.length > 1 ? " +" + (names.length - 1) : "")
      : "";
    if (operator.textContent !== who) {
      operator.textContent = who;
      operator.title = names.join(", ");
      if (names.length)
        operator.setAttribute(
          "aria-label",
          txt("In Arbeit bei ", "In progress by ") + operator.title,
        );
      else operator.removeAttribute("aria-label");
    }
    const hint = hints.get(slot);
    const index = base.indexOf(slot);
    if (index >= 0 && !s.run) {
      const amount = Math.round(charge(s, index) * 100) + "%";
      button.classList.add("meter");
      if (button.style.getPropertyValue("--charge") !== amount)
        button.style.setProperty("--charge", amount);
    }
    const badge = button.querySelector(".hint");
    const text = hint ? (hint.urgent ? "! " : "") + hint.label : "";
    const status =
      text ||
      (!s.run && index >= 0 && charge(s, index) > 0
        ? (ready(s, index) ? "✓ " : "") +
          Math.ceil(charge(s, index) * 100) +
          "%"
        : "");
    if (badge.textContent !== status) badge.textContent = status;
    if (desktop)
      button.title = [partName(slot), status, who].filter(Boolean).join(" · ");
    button.classList.toggle("urgent", !!hint?.urgent);
    button.classList.toggle("needed", !!hint && !hint.urgent);
  }
  const toggle = $(".roomToggle");
  if (toggle) {
    const alarms = [...hints].filter(([i]) => !base.includes(i));
    const urgent = alarms.some(([, h]) => h.urgent);
    const label = alarms.length
      ? (urgent ? "⚠ " : "⚙ ") + alarms.length
      : !base.includes(dest ?? room) && (dest ?? room) >= 0
        ? partName(dest ?? room)
        : "";
    const badge = toggle.querySelector(".hint");
    if (badge.textContent !== label) badge.textContent = label;
    toggle.classList.toggle("urgent", urgent);
    toggle.classList.toggle("needed", !urgent && alarms.length > 0);
    toggle.title = alarms
      .map(([i, h]) => partName(i) + " · " + h.label)
      .join("\n");
  }
  const q = s.quest;
  $("#sector").textContent = tr("SEKTOR") + " " + s.level + "/" + s.map.length;
  $("#health").textContent = "♥ " + tr("Hülle") + " " + Math.ceil(s.hp);
  $("#shield").textContent = "◈ " + tr("Schild") + " " + Math.floor(s.shield);
  $("#course").textContent =
    "➤ " +
    Math.floor(s.dist) +
    (s.run ? "%" : "% ↗ " + Math.round(s.dist + s.thrust) + "%") +
    (s.boost > s.time ? " ⚡" : "");
  for (const [key, fraction] of [
    ["health", s.hp / hullLimit(s)],
    ["shield", s.shield / 60],
    ["course", s.dist / 100],
  ])
    $("#" + key).style.setProperty(
      "--amount",
      Math.round(100 * fraction) + "%",
    );
  $("#money").textContent = s.credits + " CR";
  const v = s.event && scenarios[s.event.type];
  if (s.run) {
    $("#sector").textContent =
      tr("SEKTOR") + " " + total(s) + "/" + (s.run.length || "∞");
  } else {
    $("#incident").classList.toggle(
      "alarm",
      !!(s.event || s.rocks.length || s.broken.length || s.service),
    );
    const warnings = [];
    if (s.rocks.length && (!s.ammo || s.broken.includes(6)))
      warnings.push("☄ Laser · " + Math.ceil(s.rocks[0] - s.time) + "s");
    if (v)
      warnings.push(
        v[6] +
          " " +
          pick(v) +
          " · " +
          v[2 + lang] +
          " · " +
          Math.ceil(s.event.until - s.time) +
          "s",
      );
    if (s.broken.length)
      warnings.push(
        "⚠ " +
          txt("Reparieren", "Repair") +
          " · " +
          s.broken.map(partName).join(" · "),
      );
    if (s.service) {
      const { slot, until, failAt } = s.service;
      const down = s.time >= until;
      const remaining = Math.ceil((down ? failAt : until) - s.time);
      warnings.push(
        "⚙ " +
          partName(slot) +
          " · " +
          (down
            ? txt("Bonus aus · Defekt in ", "Offline · Failure in ")
            : txt("Wartung · Bonus aus in ", "Service · Offline in ")) +
          remaining +
          "s",
      );
    }
    $("#incident").textContent =
      warnings.join("  /  ") ||
      (s.outcome?.until > s.time
        ? s.outcome.success
          ? "+15 CR"
          : txt("Zeit abgelaufen", "Time up")
        : s.thrust > 0
          ? txt("Kurs stabil", "On course")
          : txt("Steuer bedienen, um zu fliegen", "Use the helm to fly"));
    if (desktop) $("#incident").title = $("#incident").textContent;
  }
  $("#mission").textContent =
    (me
      ? me.name +
        " · " +
        pick(roles[me.role] || roles[0]) +
        " Lv " +
        rank(me) +
        " · "
      : "") +
    (s.run
      ? txt("Bonusauftrag", "Side quest")
      : distance(s.level) + " km · " + txt("Auftrag", "Quest")) +
    " · " +
    (s.run
      ? txt(
          ["Spur wechseln", "Abschüsse", "Schildpuls"],
          ["Change lanes", "Kills", "Shield pulse"],
        )[q.k]
      : labels[q.k]) +
    " " +
    q.n +
    "/" +
    q.goal +
    " · " +
    (q.n === q.goal ? "✓ " : "") +
    "30 CR";
  if (!active) return;
  const taskEl = $("#task");
  const key = taskKey(s, room);
  const full = !bonusGame && !broken && !emergency && ready(s, k);
  const idle =
    !bonusGame &&
    !broken &&
    !emergency &&
    !hints.has(room) &&
    charge(s, k) > 0 &&
    taskEl.dataset.manual !== key;
  if (taskEl.dataset.key === key && taskEl.dataset.wait !== key && !full)
    return;
  taskEl.dataset.key = key;
  const kind = service
    ? service.kind
    : emergency
      ? jobs[s.event.type]
      : s.bags?.[broken ? 5 : k]?.[0] || "order";
  $("#job").textContent =
    (service ? "⚙ " : broken ? "⚠ " : emergency ? "✦ " : "") +
    partName(room) +
    " · " +
    (bonusGame
      ? [
          txt("+5 % Kurs", "+5% course"),
          txt("+2 Salven", "+2 volleys"),
          txt("+20 Schild", "+20 shield"),
          "+12 s Boost",
          txt("+20 Reserve", "+20 spares"),
        ][k] + " · +5 CR"
      : service
        ? txt("Wartung", "Service")
        : broken
          ? txt("Reparatur", "Repair")
          : emergency
            ? pick(v)
            : [
                txt("Schub", "Thrust"),
                txt("2 Salven", "2 volleys"),
                tr("Schild"),
                "Boost",
                txt("Auto-Reparatur", "Auto repair"),
              ][k]);
  if (full || idle) {
    const value = [
      Math.round(s.dist + s.thrust) + "%",
      (s.ammo || 0) + "/4",
      s.shield + "/60",
      Math.ceil(s.boost - s.time) + "s",
      (s.spares || 0) + "/60",
    ][k];
    const summary =
      [
        txt("Kurs programmiert", "Course set"),
        txt("Automatik · Salven", "Auto fire · Volleys"),
        tr("Schild"),
        "Boost",
        txt("Auto-Reparatur", "Auto repair"),
      ][k] +
      " · " +
      value;
    if (taskEl.dataset.wait !== key || taskEl.dataset.full !== String(full)) {
      taskEl.dataset.wait = key;
      taskEl.dataset.full = String(full);
      taskEl.innerHTML =
        '<p class="charged"></p>' +
        (full ? "" : btn("recharge", txt("Nachladen", "Top up")));
    }
    const label = taskEl.querySelector(".charged");
    if (label.textContent !== "✓ " + summary)
      label.textContent = "✓ " + summary;
    return;
  }
  delete taskEl.dataset.wait;
  const root = document.createElement("div");
  taskEl.replaceChildren(root);
  panel(root, kind, () => {
    if (!root.isConnected || taskEl.dataset.key !== key) return;
    const seq = service ? service.seq : s.tasks[k];
    taskEl.innerHTML = '<h2 class="done">✓</h2>';
    if (s.run) opened = false;
    action(
      bonusGame
        ? "bonus"
        : service
          ? "maintain"
          : broken
            ? "repair"
            : emergency
              ? "event"
              : "solve",
      {
        station: Math.max(0, k),
        slot: room,
        seq,
      },
    );
    setTimeout(() => {
      if (taskEl.dataset.key === key) taskEl.dataset.key = "";
    }, 1200);
  });
}
window.gameState = () =>
  structuredClone({
    s,
    opened,
    link,
    part,
    selectedSlot,
    showMods,
    autoRoom,
    name,
    station,
    stamp,
    last,
    keys: [...keys],
  });
window.retire = () => {
  retired = true;
  screenDoc.removeEventListener("fullscreenchange", syncFull);
  socket?.close();
};
window.gameReady = (latest) => {
  if (latest) {
    name = latest.name ?? name;
    station = latest.station ?? station;
    for (const [id, key] of latest.keys || []) keys.set(id, key);
    selectedSlot = latest.selectedSlot ?? null;
    showMods = latest.showMods ?? false;
    autoRoom = latest.autoRoom;
    stamp = latest.stamp ?? 0;
    last = latest.last ?? 0;
    moveId = Number(sessionStorage.moveId || 0);
    tv = sessionStorage.tv === "yes";
  }
  if (latest?.s) {
    s = structuredClone(latest.s);
    if (host) extendVoyage(s);
    opened = latest.opened;
    part = latest.part;
    link = latest.link;
  }
  signature = "";
  render();
  if ($("#deck"))
    deck($("#deck"), s, host && tv ? "" : id, partName, performance.now());
  if ($("#ship")) draw(s, performance.now());
  if ($("#portrait")) avatar($("#portrait"), outfit(), performance.now());
  prev = performance.now();
  window.preview = false;
  startNetwork();
};
render();

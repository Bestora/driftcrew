import { tr, english } from "./lang.js";
document.documentElement.lang = english ? "en" : "de";
document.querySelector("#full").setAttribute("aria-label", tr("Vollbild"));
document.querySelector("#lang").textContent = english ? "DE" : "EN";
document.querySelector("#lang").onclick = () => {
  save();
  localStorage.language = english ? "de" : "en";
  location.reload();
};
import { fresh, act, tick, parts, bonus, slots } from "./game.js";
import { draw } from "./art.js";
import { renderSVG } from "./lib/vendor/uqr.js";
const $ = (q) => document.querySelector(q),
  ui = $("#ui"),
  hash = location.hash.slice(1),
  host = window.dev ? hash.startsWith("host-") : !hash;
const remember = (k, v) => (sessionStorage[k] ??= v);
const id = host ? "host" : remember("player", crypto.randomUUID());
const code = host ? remember("room", crypto.randomUUID()) : hash;
let link = location.href.split("#")[0] + "#" + code,
  send = () => {},
  online = false,
  last = 0,
  stamp = 0;
let s = host
  ? JSON.parse(sessionStorage["save" + hash] || "null") || fresh()
  : null;
let name = sessionStorage.nick || (host ? tr("Kapitän") : ""),
  station = +(sessionStorage.station || 0),
  part = 0,
  step = 0,
  signature = "",
  pending = 0,
  task = "",
  repair = -1;
const labels = [tr("Steuer"), "Laser", tr("Schild")],
  base = [8, 6, 7],
  crewColors = [
    "#ff995d",
    "#52e2d5",
    "#b19bff",
    "#ffdb71",
    "#ff889e",
    "#8fc4ff",
  ];
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const pilot = () => ({ id, name, station });
function receive(m) {
  if (m.link) {
    link = m.link;
    signature = "";
    online = true;
  }
  if (m.ok) online = true;
  if (m.reload) {
    save();
    location.reload();
  }
  if (!host && m.state && m.state.stamp > stamp) {
    last = Date.now();
    s = m.state;
    stamp = s.stamp;
  }
  if (host && m.action) {
    const { id, name, station } = m.action;
    if (
      typeof id !== "string" ||
      !/^[a-f0-9-]{36}$/.test(id) ||
      typeof name !== "string" ||
      !name.trim() ||
      ![0, 1, 2].includes(station)
    )
      return;
    if (!s.crew[id] && Object.keys(s.crew).length >= 8) return;
    s.crew[id] = { name: name.slice(0, 16), station, seen: Date.now() };
    act(s, id, m.action);
  }
}
function connect() {
  const ws = new WebSocket(location.origin.replace("http", "ws"));
  ws.onopen = () => {
    send = (m) => {
      if (ws.readyState === 1) ws.send(JSON.stringify(m));
    };
    send({ auth: host ? hash.slice(5) : hash });
    hello();
  };
  ws.onmessage = (e) => receive(JSON.parse(e.data));
  ws.onclose = () => {
    online = false;
    setTimeout(connect, 1600);
  };
}
function hello() {
  if (!host && name) send({ action: pilot() });
}
function save() {
  if (host) sessionStorage["save" + hash] = JSON.stringify(s);
}
if (window.dev && hash) connect();
else if (!window.dev) {
  const channel = new BroadcastChannel("driftcrew-" + code);
  channel.onmessage = (e) => receive(e.data);
  import("./lib/netz.js").then(async ({ verbinde }) => {
    const relay = await verbinde(code, host ? "tv" : "handy", {
      onState: (v) => (online = v),
      onMessage: receive,
    });
    send = (m) => {
      channel.postMessage(m);
      relay(m, "update");
    };
    hello();
  });
}
setInterval(hello, 2200);
addEventListener("pagehide", save);
function action(type, data = {}) {
  const a = { ...pilot(), type, turn: s.turn, ...data };
  if (host) {
    act(s, id, a);
    save();
  } else send({ action: a });
  step = 0;
  signature = "";
  render();
}
let prev = performance.now(),
  pub = 0;
setInterval(() => {
  let now = performance.now();
  if (host) {
    s.crew.host = { name, station, seen: Date.now() };
    for (let [k, v] of Object.entries(s.crew))
      if (Date.now() - v.seen > 15000) delete s.crew[k];
    tick(s, Math.min(0.5, (now - prev) / 1000));
    if (now - pub > (window.dev ? 105 : 350)) {
      s.stamp = Date.now();
      send({ state: s });
      save();
      pub = now;
    }
  }
  prev = now;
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
}, 60);
const btn = (a, t, cl = "") =>
  '<button class="' + cl + '" data-a="' + a + '">' + t + "</button>";
const partName = (x) =>
  labels[base.indexOf(x)] || tr(parts[s.mods.find((m) => m.slot === x)?.type]);
function roster() {
  return (
    '<div class="row"><small>CREW</small><small>' +
    Object.keys(s.crew).length +
    " / 8</small></div>" +
    Object.entries(s.crew)
      .map(
        ([k, p], i) =>
          '<div class="member"><i style="color:' +
          crewColors[i % 6] +
          '"></i>' +
          esc(p.name) +
          (k === id ? " " + tr("(du)") + "" : "") +
          "<small>" +
          (s.phase === "lobby"
            ? k === "host"
              ? "HOST"
              : tr("BEREIT")
            : labels[p.station]) +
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
    " 0" +
    s.level +
    " &nbsp; / &nbsp; 05</div><h1>" +
    [
      tr("Glutgürtel"),
      tr("Ionennebel"),
      tr("Eisbruch"),
      tr("Schattenriff"),
      tr("Sonnenkern"),
    ][s.level - 1] +
    '</h1><canvas width="320" height="154" id="ship"></canvas>' +
    (s.phase === "lobby"
      ? '<div class="route">' +
        [1, 2, 3, 4, 5].map((i) => "<b>0" + i + "</b>").join("") +
        "</div><p>" +
        tr("Durchquert fünf Sektoren und baut euer Schiff aus.") +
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
              [100 + 25 * s.mods.filter((m) => m.type === 1).length, 60, 100][
                i
              ] +
              '"></meter></div>',
          )
          .join("") +
        '</div><div id="warning"></div>') +
    "</section>"
  );
}
function cockpit() {
  if (s.phase === "lobby")
    return (
      '<small class="accent">' +
      tr("VOR DEM START") +
      "</small><h2>" +
      tr("Deine Crew") +
      "</h2>" +
      invite() +
      roster() +
      btn("rename", tr("Namen ändern"), "text") +
      (host
        ? btn("start", "" + tr("Flug starten") + " &nbsp; →", "primary wide")
        : "<p>" + tr("Warte auf den Start …") + "</p>")
    );
  if (s.phase === "dock")
    return (
      '<small class="accent">' +
      tr("WERFT") +
      "</small><h2>" +
      tr("Modul andocken") +
      '</h2><div class="grid">' +
      parts
        .map((p, i) => btn("part" + i, tr(p), i === part ? "active" : ""))
        .join("") +
      "</div><p>" +
      tr(bonus[part]) +
      '</p><div class="dock">' +
      Array.from({ length: 15 }, (_, i) =>
        slots(s).includes(i)
          ? btn("slot" + i, "+")
          : partName(i)
            ? '<span class="' +
              (s.broken.includes(i) ? "bad" : "") +
              '">' +
              partName(i).slice(0, 4) +
              "</span>"
            : "<div></div>",
      ).join("") +
      "</div><p>" +
      tr(
        "Wählt ein freies Feld (+). Die erste Platzierung startet den nächsten Sektor.",
      ) +
      "</p>"
    );
  if (s.phase !== "flight")
    return (
      "<h2>" +
      {
        pause: tr("Flug pausiert"),
        win: tr("Ziel erreicht!"),
        lost: tr("Schiff verloren"),
      }[s.phase] +
      "</h2>" +
      roster() +
      (host
        ? btn(
            s.phase === "pause" ? "pause" : "reset",
            s.phase === "pause" ? tr("Weiterfliegen") : tr("Zur Lobby"),
            "primary wide",
          )
        : "<p>" + tr("Warte auf den Host …") + "</p>")
    );
  return (
    '<div class="tabs">' +
    labels
      .map((l, i) =>
        btn(
          "station" + i,
          i + 1 + " " + l,
          station === i && repair < 0 ? "active" : "",
        ),
      )
      .join("") +
    "</div>" +
    (s.broken.length
      ? '<div class="damage">' +
        s.broken
          .map((x) =>
            btn(
              "fix" + x,
              "⚠ " + partName(x) + " " + tr("reparieren") + "",
              "bad",
            ),
          )
          .join("") +
        "</div>"
      : "") +
    '<div id="task"></div>' +
    roster()
  );
}
function render() {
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
  if (!s.broken.includes(repair)) repair = -1;
  const sig = JSON.stringify([
    s.phase,
    s.level,
    Object.entries(s.crew).map(([k, p]) => [k, p.name, p.station]),
    station,
    part,
    repair,
    s.broken,
  ]);
  if (signature !== sig) {
    signature = sig;
    ui.innerHTML =
      scene() +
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
  if ($("#task")) showTask();
}
const arrows = ["←", "↑", "↓", "→"];
function sequence() {
  let n = (s.tasks[station] + 1) * 37 + s.turn * 71 + repair * 13;
  return Array.from({ length: repair >= 0 ? 5 : 6 }, () => {
    n = (n * 317 + 61) % 997;
    return n % 4;
  });
}
function showTask() {
  let key = [s.turn, station, s.tasks[station], repair].join("/");
  if (key !== task) {
    task = key;
    step = 0;
    pending = 0;
  }
  let el = $("#task"),
    token = key + "/" + step;
  if (el.dataset.token === token) return;
  el.dataset.token = token;
  if (repair < 0 && s.broken.includes(base[station])) {
    el.innerHTML =
      "<h2>" +
      tr("Station defekt") +
      "</h2>" +
      tr("Starte oben die Reparatur.") +
      "";
    return;
  }
  if (repair >= 0 || station === 0) {
    el.innerHTML =
      "<h2>" +
      (repair >= 0 ? tr("Leitungen verbinden") : tr("Kurs setzen")) +
      "</h2><p>" +
      tr("Folge den Pfeilen von links nach rechts.") +
      '</p><div class="seq">' +
      sequence()
        .map(
          (n, i) =>
            '<b class="' +
            (i < step ? "done" : i === step ? "next" : "") +
            '">' +
            arrows[n] +
            "</b>",
        )
        .join("") +
      '</div><div class="keys">' +
      arrows.map((n, i) => btn("key" + i, n)).join("") +
      "</div>";
  } else if (station === 1) {
    let target = (s.tasks[1] * 5 + step * 7 + 4) % 9;
    el.innerHTML =
      "<h2>" +
      tr("Laser ausrichten") +
      "</h2><p>" +
      tr("Triff die drei Ziele mit der Maus.") +
      " " +
      step +
      ' / 3</p><div class="aim">' +
      Array.from({ length: 9 }, (_, i) =>
        btn(
          i === target ? "fire" : "miss",
          i === target ? "◎" : "·",
          i === target ? "target" : "",
        ),
      ).join("") +
      "</div>";
  } else
    el.innerHTML =
      "<h2>" +
      tr("Schild laden") +
      "</h2><p>" +
      tr("Stoppe den Zeiger im grünen Bereich.") +
      '</p><div class="track"><i></i></div>' +
      btn("charge", tr("Laden · Leertaste"), "wide");
}
const pos = () => 50 + 47 * Math.sin(performance.now() / 415);
function animate(t) {
  if (s) draw(s, t);
  let needle = $(".track i");
  if (needle) needle.style.left = pos() + "%";
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
let timeout;
function toast(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("#toast").textContent = ""), 1800);
}
function solve() {
  if (Date.now() < pending) {
    step = 0;
    return;
  }
  pending = Date.now() + 650;
  if (repair >= 0) action("repair", { slot: repair });
  else action("solve", { seq: s.tasks[station] });
}
function handle(a) {
  let n = Number(a.slice(-1));
  if (a === "copy")
    navigator.clipboard.writeText(link).then(
      () => toast(tr("Crew-Link kopiert")),
      () => prompt(tr("Crew-Link"), link),
    );
  if (a === "qr") {
    let d = document.createElement("dialog");
    d.innerHTML = renderSVG(link) + btn("close", tr("Schließen"), "wide");
    document.body.append(d);
    d.showModal();
  }
  if (a === "close") $("dialog").remove();
  if (a === "rename") {
    let v = prompt(tr("Dein Name"), name)?.trim();
    if (v) {
      sessionStorage.nick = name = v.slice(0, 16);
      hello();
    }
  }
  if (a === "abort" && confirm(tr("Flug für alle beenden?"))) action("reset");
  if (["pause", "start", "reset"].includes(a)) action(a);
  if (a.startsWith("part")) part = n;
  if (a.startsWith("slot")) action("build", { slot: Number(a.slice(4)), part });
  if (a.startsWith("station")) {
    sessionStorage.station = station = n;
    repair = -1;
    hello();
  }
  if (a.startsWith("fix")) repair = Number(a.slice(3));
  if (a.startsWith("key") && (station === 0 || repair >= 0)) {
    if (sequence()[step] === n) {
      if (++step === sequence().length) solve();
    } else {
      step = 0;
      toast(tr("Falsche Richtung"));
    }
  }
  if (a === "fire" && ++step >= 3) {
    if (!s.rocks.length) {
      step = 0;
      toast(tr("Kein Ziel in Reichweite"));
    } else solve();
  }
  if (a === "charge" && station === 2 && repair < 0) {
    if (Math.abs(pos() - 50) <= 15) solve();
    else toast(tr("Daneben!"));
  }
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
  let a = e.target.closest("button")?.dataset.a;
  if (a && a !== "join") handle(a);
};
document.onkeydown = (e) => {
  if (!name || s?.phase !== "flight" || e.repeat || $("dialog")) return;
  let i = ["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"].indexOf(e.key);
  if (i >= 0) {
    e.preventDefault();
    handle("key" + i);
  }
  if ("123".includes(e.key)) handle("station" + (Number(e.key) - 1));
  if (e.code === "Space") {
    e.preventDefault();
    handle("charge");
  }
};
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
addEventListener("hashchange", () => location.reload());

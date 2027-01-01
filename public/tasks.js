import { arcade } from "./arcade.js";
import { english } from "./lang.js";
const t = (de, en) => (english ? en : de);
const color = ["#6ae7cd", "#ff9464", "#c6a5ff", "#ffdb62"];
const marks = ["◆", "▲", "●", "✚"];
function shuffle(values) {
  const a = [...values];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function panel(root, kind, finish) {
  let ended = false;
  const done = () => {
    if (ended || !root.isConnected) return;
    ended = true;
    navigator.vibrate?.(35);
    finish();
  };
  const start = (title, hint, html) => {
    root.innerHTML =
      "<h2>" +
      title +
      "</h2><p>" +
      hint +
      '</p><div class="puzzle">' +
      html +
      "</div>";
    return root.lastElementChild;
  };
  arcade(root, kind, start, done);
  if (kind === "wires") {
    const left = shuffle([0, 1, 2, 3]),
      right = left.slice(1).concat(left[0]);
    const sockets = (arr, side) =>
      arr
        .map(
          (i, j) =>
            '<button class="socket ' +
            side +
            '" data-pin="' +
            i +
            '" style="--wire:' +
            color[i] +
            ";top:" +
            (12.5 + j * 25) +
            '%">' +
            marks[i] +
            "</button>",
        )
        .join("");
    const board = start(
      t("Strom umleiten", "Reroute power"),
      t(
        "Zieh jedes Kabel zum passenden Symbol.",
        "Drag each wire to its matching symbol.",
      ),
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg>' +
        sockets(left, "left") +
        sockets(right, "right"),
    );
    let count = 0;
    for (const pin of board.querySelectorAll(".socket")) {
      const fromLeft = pin.classList.contains("left");
      const opposite = fromLeft ? ".right" : ".left";
      const partner = board.querySelector(
        opposite + '[data-pin="' + pin.dataset.pin + '"]',
      );
      pin.onpointerdown = (e) => {
        if (pin.disabled || !e.isPrimary) return;
        pin.setPointerCapture(e.pointerId);
        const i = +pin.dataset.pin;
        const cable = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "line",
        );
        const bounds = board.getBoundingClientRect();
        const update = (e) => {
          cable.setAttribute(
            "x2",
            (100 * (e.clientX - bounds.left)) / bounds.width,
          );
          cable.setAttribute(
            "y2",
            (100 * (e.clientY - bounds.top)) / bounds.height,
          );
        };
        cable.setAttribute("x1", fromLeft ? 8 : 92);
        cable.setAttribute("y1", parseFloat(pin.style.top));
        cable.setAttribute("stroke", color[i]);
        board.firstChild.append(cable);
        update(e);
        pin.onpointermove = update;
        pin.onlostpointercapture = () => {
          pin.onpointermove = null;
          if (!pin.disabled) cable.remove();
        };
        pin.onpointerup = (e) => {
          const target = document.elementFromPoint(e.clientX, e.clientY);
          if (target !== partner || partner.disabled) return;
          pin.disabled = target.disabled = true;
          cable.setAttribute("x2", fromLeft ? 92 : 8);
          cable.setAttribute("y2", parseFloat(partner.style.top));
          if (++count === 4) done();
        };
      };
    }
  }
  if (kind === "valve") {
    const board = start(
      t("Kühlventil", "Coolant valve"),
      t(
        "Dreh das Rad zweimal im Uhrzeigersinn.",
        "Turn the wheel clockwise twice.",
      ),
      '<div class="wheel"><b>↻</b></div><output>0 %</output>',
    );
    const wheel = board.firstChild;
    let rotation = 0;
    wheel.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      wheel.setPointerCapture(e.pointerId);
      const r = wheel.getBoundingClientRect(),
        cx = r.x + r.width / 2,
        cy = r.y + r.height / 2;
      const angle = (e) => Math.atan2(e.clientY - cy, e.clientX - cx);
      let prev = angle(e);
      wheel.onpointermove = (e) => {
        if (!wheel.hasPointerCapture(e.pointerId)) return;
        const next = angle(e),
          d = next - prev;
        prev = next;
        if (Math.hypot(e.clientX - cx, e.clientY - cy) < 30) return;
        rotation = Math.max(0, rotation + Math.atan2(Math.sin(d), Math.cos(d)));
        wheel.style.transform = "rotate(" + rotation + "rad)";
        board.lastChild.value =
          Math.min(100, Math.floor((rotation * 100) / (4 * Math.PI))) + " %";
        if (rotation >= 4 * Math.PI - 0.03) done();
      };
    };
  }
  if (kind === "clean") {
    const board = start(
      t("Optik reinigen", "Clean optics"),
      t(
        "Wisch die Ablagerungen vom Sensor.",
        "Scrub the deposits off the sensor.",
      ),
      '<div class="lens">✧</div><output>0 %</output>',
    );
    const lens = board.firstChild;
    for (let i = 0; i < 32; i++) {
      let a = i * 2.4,
        r = Math.sqrt(i) * 7.5;
      lens.insertAdjacentHTML(
        "beforeend",
        '<i style="left:' +
          (50 + r * Math.cos(a)) +
          "%;top:" +
          (50 + r * Math.sin(a)) +
          '%"></i>',
      );
    }
    const wipe = (e) => {
      if (!board.hasPointerCapture(e.pointerId)) return;
      for (const spot of [...lens.children]) {
        const r = spot.getBoundingClientRect();
        if (
          Math.hypot(
            e.clientX - r.left - r.width / 2,
            e.clientY - r.top - r.height / 2,
          ) < 34
        )
          spot.remove();
      }
      board.lastChild.value =
        Math.round(((32 - lens.childElementCount) * 100) / 32) + " %";
      if (!lens.childElementCount) done();
    };
    board.onpointerdown = (e) => {
      board.setPointerCapture(e.pointerId);
      wipe(e);
    };
    board.onpointermove = wipe;
  }
  if (kind === "tune") {
    const targets = shuffle([18, 37, 66, 84]).slice(0, 3);
    const board = start(
      t("Frequenzabgleich", "Tune frequencies"),
      t(
        "Schieb alle Regler in die grünen Zonen.",
        "Move all sliders into the green zones.",
      ),
      targets
        .map(
          (v, i) =>
            "<label>" +
            ["A", "B", "C"][i] +
            '<input type="range" min="0" max="100" value="50" style="--goal:' +
            v +
            '%"></label>',
        )
        .join(""),
    );
    board.oninput = () => {
      let ready = 0;
      board.querySelectorAll("input").forEach((el, i) => {
        const ok = Math.abs(+el.value - targets[i]) <= 6;
        el.parentNode.classList.toggle("done", ok);
        if (ok) ready++;
      });
      if (ready === 3) done();
    };
  }
  if (kind === "order") {
    const board = start(
      t("Zündreihenfolge", "Ignition sequence"),
      t(
        "Tippe 1 bis 9 an. Ein Fehler mischt neu.",
        "Tap 1 to 9. A mistake reshuffles.",
      ),
      '<div class="ignition"></div>',
    );
    let next;
    function reset() {
      next = 1;
      board.firstChild.innerHTML = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])
        .map((i) => "<button>" + i + "</button>")
        .join("");
    }
    reset();
    board.onclick = (e) => {
      if (e.target.tagName !== "BUTTON") return;
      if (+e.target.textContent !== next) return reset();
      e.target.disabled = true;
      if (++next === 10) done();
    };
  }
  if (kind === "pump") {
    const board = start(
      t("Druck aufbauen", "Build pressure"),
      t(
        "Abwechselnd links und rechts pumpen. Schnell, der Druck fällt!",
        "Alternate left and right. Hurry, pressure is dropping!",
      ),
      '<meter min="0" max="100" value="0"></meter><div class="pumps"><button class="active">◀</button><button>▶</button></div>',
    );
    let side = 0,
      pressure = 0,
      prev = performance.now();
    const buttons = board.querySelectorAll("button");
    function frame() {
      if (!board.isConnected || ended) return;
      const now = performance.now();
      pressure = Math.max(0, pressure - (now - prev) * 0.011);
      prev = now;
      board.firstChild.value = pressure;
      requestAnimationFrame(frame);
    }
    frame();
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i !== side) {
            pressure = Math.max(0, pressure - 12);
            return;
          }
          pressure += 14;
          side = 1 - side;
          buttons.forEach((el) => el.classList.toggle("active"));
          if (pressure >= 100) done();
        }),
    );
  }
}

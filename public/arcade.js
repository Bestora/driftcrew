import { press } from "./press.js";
import { extra } from "./extra.js";
import { english } from "./lang.js";
import { shuffle } from "./routes.js";
const t = (de, en) => (english ? en : de);
const range = (n) => Array.from({ length: n }, (_, i) => i),
  rand = (n) => Math.floor(Math.random() * n);
const arrows = ["↑", "→", "↓", "←"],
  shapes = ["●", "▲", "◆", "✚"];
export function arcade(root, kind, start, finish) {
  let ended = false;
  const done = () => {
    if (!ended && root.isConnected) {
      ended = true;
      finish();
    }
  };
  function board(de, en, hint, text) {
    const b = start(
      t(de, en),
      t(hint, text),
      '<output></output><div class="field"></div>',
    );
    b.classList.add("arcade", kind);
    const field = b.lastElementChild,
      out = b.firstElementChild;
    function label(msg) {
      out.textContent = msg;
    }
    function miss() {
      b.animate(
        [{ boxShadow: "inset 0 0 20px #ff5249" }, { boxShadow: "none" }],
        250,
      );
      navigator.vibrate?.(12);
    }
    function cells(values, n, hit) {
      field.style.gridTemplateColumns = "repeat(" + n + ",1fr)";
      field.replaceChildren();
      return values.map((value, i) => {
        const el = document.createElement("button");
        el.textContent = value;
        el.type = "button";
        el.onclick = () => hit(i, el);
        field.append(el);
        return el;
      });
    }
    function loop(fn) {
      const zero = performance.now();
      function frame(time) {
        if (!b.isConnected || ended) return;
        fn(time - zero);
        requestAnimationFrame(frame);
      }
      frame(zero);
    }
    function later(fn, ms) {
      setTimeout(() => {
        if (b.isConnected && !ended) fn();
      }, ms);
    }
    function drag(el, fn, release) {
      const move = (e) => {
        const r = field.getBoundingClientRect();
        fn((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e);
      };
      press(el, move, () => release?.(), move);
    }
    return { field, label, miss, cells, loop, later, drag };
  }
  extra(kind, board, done);
  if (kind === "compass") {
    const { label, cells, miss } = board(
      "Kurskorrektur",
      "Course trim",
      "Tippe immer die Gegenrichtung.",
      "Tap the opposite direction.",
    );
    let count = 0,
      target;
    const next = () => {
      target = rand(4);
      label(arrows[target] + "   ·   " + count + "/5");
    };
    next();
    cells(arrows, 2, (i) => {
      if (i !== (target + 2) % 4) return miss();
      if (++count === 5) done();
      else next();
    });
  }
  if (kind === "memory") {
    const { cells, label, later, miss } = board(
      "Sternenspeicher",
      "Star memory",
      "Merk dir die drei Sterne und tippe sie an.",
      "Memorize the three stars and tap their positions.",
    );
    const pick = shuffle(range(9)).slice(0, 3);
    let ready = false,
      n = 0;
    const keys = cells(
      range(9).map(() => ""),
      3,
      (i, el) => {
        if (!ready || el.disabled) return;
        if (!pick.includes(i)) {
          miss();
          return reveal();
        }
        el.disabled = true;
        el.textContent = "✦";
        if (++n === 3) done();
      },
    );
    function reveal() {
      n = 0;
      ready = false;
      label(t("SCANNEN", "SCANNING"));
      keys.forEach((v, i) => {
        v.disabled = false;
        v.textContent = pick.includes(i) ? "✦" : "";
      });
      later(() => {
        keys.forEach((el) => (el.textContent = ""));
        ready = true;
        label("✦  ×  3");
      }, 1100);
    }
    reveal();
  }
  if (kind === "stars") {
    const { field, drag, label, miss, later } = board(
      "Sternbild",
      "Constellation",
      "Zieh ohne Absetzen von 1 bis 5.",
      "Trace 1 through 5 in one stroke.",
    );
    field.innerHTML = `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"
      style="position:absolute;inset:0;filter:drop-shadow(0 0 4px #53ecc8)" fill="none" stroke="#76f6da" stroke-linecap="round">
      <polyline vector-effect="non-scaling-stroke" stroke-width="4"/>
      <line stroke-width="3" stroke-dasharray="6 6" visibility="hidden"/>
    </svg>`;
    const path = field.querySelector("polyline"),
      preview = field.querySelector("line");
    const points = shuffle(range(6))
      .slice(0, 5)
      .map((v) => [16 + (v % 3) * 34, 25 + Math.floor(v / 3) * 50]);
    const dots = points.map(([x, y], i) => {
      const el = document.createElement("span");
      el.textContent = i + 1;
      el.className = "spot";
      el.style.left = x + "%";
      el.style.top = y + "%";
      field.append(el);
      return el;
    });
    let n = 0;
    label("1 → 2 → 3 → 4 → 5");
    drag(
      field,
      (x, y, e) => {
        if (n === points.length) return;
        const r = dots[n].getBoundingClientRect();
        if (
          Math.hypot(
            e.clientX - r.left - r.width / 2,
            e.clientY - r.top - r.height / 2,
          ) < 25
        ) {
          dots[n++].classList.add("lit");
          path.setAttribute("points", points.slice(0, n).join(" "));
          if (n === points.length) {
            preview.setAttribute("visibility", "hidden");
            later(done, 350);
            return;
          }
          preview.setAttribute("x1", points[n - 1][0]);
          preview.setAttribute("y1", points[n - 1][1]);
          preview.setAttribute("visibility", "visible");
        }
        preview.setAttribute("x2", x * 100);
        preview.setAttribute("y2", y * 100);
      },
      () => {
        if (n && n < points.length) {
          miss();
          n = 0;
          path.removeAttribute("points");
          preview.setAttribute("visibility", "hidden");
          dots.forEach((v) => v.classList.remove("lit"));
        }
      },
    );
  }
  if (kind === "dock") {
    const { field, drag, label, miss } = board(
      "Andocken",
      "Docking",
      "Zieh die Kapsel in den bewegten Zielring.",
      "Drag the pod into the moving ring.",
    );
    field.innerHTML = '<i class="ring"></i><b class="spot">➤</b>';
    const [ring, pod] = field.children;
    ring.style.left = "78%";
    ring.style.animation = "floatRing 2.5s ease-in-out infinite alternate";
    label("➤  →  ◯");
    const home = () => {
      pod.style.left = "16%";
      pod.style.top = "50%";
    };
    home();
    drag(
      pod,
      (x, y) => {
        pod.style.left = x * 100 + "%";
        pod.style.top = y * 100 + "%";
      },
      () => {
        const a = pod.getBoundingClientRect(),
          b = ring.getBoundingClientRect();
        if (
          Math.hypot(
            a.x + a.width / 2 - b.x - b.width / 2,
            a.y + a.height / 2 - b.y - b.height / 2,
          ) < 29
        )
          done();
        else {
          miss();
          home();
        }
      },
    );
  }
  if (kind === "maze") {
    const { cells, label, miss } = board(
      "Fluchtweg",
      "Escape route",
      "Geh Feld für Feld zum Stern. Nur gerade Schritte.",
      "Reach the star one tile at a time. No diagonals.",
    );
    const route = shuffle([1, 1, 1, 4, 4, 4]).reduce(
      (a, d) => [...a, a.at(-1) + d],
      [0],
    );
    let pos = 0;
    label("◆  →  ✦");
    const keys = cells(
      range(16).map((i) =>
        i === 0
          ? "◆"
          : i === 15
            ? "✦"
            : route.includes(i) || rand(3) === 0
              ? "·"
              : "▧",
      ),
      4,
      (i, el) => {
        if (
          el.classList.contains("wall") ||
          Math.abs((i % 4) - (pos % 4)) + Math.abs((i >> 2) - (pos >> 2)) !== 1
        )
          return miss();
        keys[pos].textContent = "·";
        pos = i;
        el.textContent = "◆";
        if (i === 15) done();
      },
    );
    keys.forEach((v) => v.classList.toggle("wall", v.textContent === "▧"));
  }
  if (kind === "echo") {
    const { label, cells, later, miss } = board(
      "Signalfolge",
      "Signal echo",
      "Warte, dann wiederhole das Lichtsignal.",
      "Watch, then repeat the flashing signal.",
    );
    let n = 0,
      ready = false;
    const order = range(4).map(() => rand(4));
    const keys = cells(shapes, 2, (i) => {
      if (!ready) return;
      if (order[n] !== i) {
        miss();
        return play();
      }
      label(++n + " / 4");
      if (n === 4) done();
    });
    function play() {
      ready = false;
      n = 0;
      label(t("ZUSCHAUEN", "WATCH"));
      order.forEach((i, j) => {
        later(() => keys[i].classList.add("lit"), j * 480 + 200);
        later(() => keys[i].classList.remove("lit"), j * 480 + 530);
      });
      later(() => {
        ready = true;
        label(t("DU BIST DRAN", "YOUR TURN"));
      }, 2140);
    }
    play();
  }
  if (kind === "relay") {
    const { label, cells, miss } = board(
      "Strombrücke",
      "Power bridge",
      "Dreh alle Pfeile in Richtung des Ausgangs.",
      "Rotate every arrow toward the exit.",
    );
    const target = rand(4),
      state = range(4).map(() => rand(3) + 1);
    label("OUT   " + arrows[target]);
    cells(
      state.map((i) => arrows[(i + target) % 4]),
      2,
      (i, el) => {
        state[i] = (state[i] + 1) % 4;
        el.textContent = arrows[(target + state[i]) % 4];
        el.classList.toggle("lit", !state[i]);
        if (state.every((x) => !x)) done();
      },
    );
  }
  if (kind === "orbit") {
    const { field, label, loop, miss } = board(
      "Umlaufbahn",
      "Orbit",
      "Tippe zweimal, wenn sich beide Sterne treffen.",
      "Tap twice when the two stars overlap.",
    );
    field.innerHTML = '<div class="orbitTrack"><b>✦</b><i>✧</i></div>';
    let n = 0,
      a = 0,
      target = (rand(8) * Math.PI) / 4;
    const place = (el, r) => {
      el.style.left = 50 + 50 * Math.cos(r) + "%";
      el.style.top = 50 + 50 * Math.sin(r) + "%";
    };
    label("0 / 2");
    loop((ms) => {
      a = ms / 435;
      place(field.querySelector("b"), a);
      place(field.querySelector("i"), target);
    });
    field.onclick = () => {
      if (Math.cos(a - target) < 0.91) return miss();
      target += Math.PI;
      label(++n + " / 2");
      if (n === 2) done();
    };
  }
  if (kind === "aim") {
    const { field, label, drag, loop } = board(
      "Zielverfolgung",
      "Target lock",
      "Halte Finger oder Maus auf dem fliegenden Ziel.",
      "Hold your finger or pointer on the moving target.",
    );
    field.innerHTML = '<b class="spot">◎</b>';
    let cursor = null,
      last = 0,
      progress = 0;
    drag(
      field,
      (x, y) => (cursor = [x, y]),
      () => (cursor = null),
    );
    loop((ms) => {
      const x = 0.5 + 0.3 * Math.sin(ms / 660),
        y = 0.5 + 0.27 * Math.cos(ms / 495);
      const el = field.firstChild;
      el.style.left = x * 100 + "%";
      el.style.top = y * 100 + "%";
      const good =
        cursor &&
        Math.hypot(
          (cursor[0] - x) * field.clientWidth,
          (cursor[1] - y) * field.clientHeight,
        ) < 40;
      if (good) progress += Math.min(50, ms - last);
      last = ms;
      el.classList.toggle("lit", !!good);
      label(Math.min(100, Math.floor(progress / 12)) + " %");
      if (progress >= 1200) done();
    });
  }
  if (kind === "code") {
    const { cells, label, miss } = board(
      "Funkcode",
      "Radio code",
      "Gib die Ziffern in umgekehrter Reihenfolge ein.",
      "Enter the digits in reverse order.",
    );
    const a = range(4).map(() => 1 + rand(9));
    let n = 0;
    const show = () =>
      label(a.join(" ") + "   ⇆   " + "●".repeat(n) + "·".repeat(4 - n));
    show();
    cells(
      range(9).map((i) => i + 1),
      3,
      (i) => {
        if (i + 1 !== a[3 - n]) {
          miss();
          n = 0;
        } else n++;
        show();
        if (n === 4) done();
      },
    );
  }
  if (kind === "flips") {
    const { label, cells } = board(
      "Polung",
      "Polarity",
      "Schalte die sechs Kontakte wie in der Vorlage.",
      "Set all six contacts to match the diagram.",
    );
    const state = range(6).map(() => 0),
      target = shuffle([1, 1, 1, 0, 0, 0]);
    label(target.map((i) => (i ? "●" : "○")).join(" "));
    cells(
      state.map(() => "○"),
      6,
      (i, el) => {
        state[i] ^= 1;
        el.classList.toggle("lit");
        el.textContent = state[i] ? "●" : "○";
        if (state.join() === target.join()) done();
      },
    );
  }
  if (kind === "target") {
    const { label, cells, loop, miss } = board(
      "Drohnenjagd",
      "Drone hunt",
      "Triff vier Drohnen, bevor sie weiterfliegen.",
      "Hit four drones before they move.",
    );
    let target = -1,
      n = 0,
      until = 0;
    const keys = cells(
      range(9).map(() => ""),
      3,
      (i) => {
        if (i !== target) return miss();
        keys[i].classList.remove("lit");
        keys[i].textContent = "";
        target = -1;
        until = 0;
        label(++n + " / 4");
        if (n === 4) done();
      },
    );
    label("0 / 4");
    loop((ms) => {
      if (ms < until) return;
      keys[target]?.classList.remove("lit");
      if (target >= 0) keys[target].textContent = "";
      target = (target + 1 + rand(8)) % 9;
      keys[target].textContent = "✥";
      keys[target].classList.add("lit");
      until = ms + 930;
    });
  }
  if (kind === "sweep") {
    const { label, field, loop, miss } = board(
      "Radarschnitt",
      "Radar sweep",
      "Stoppe den Scan dreimal im grünen Bereich.",
      "Stop the scan in the green zone three times.",
    );
    field.innerHTML =
      '<div class="bar"><i></i><b></b></div><button>STOP</button>';
    let hits = 0,
      x = 0,
      goal = 0.25;
    const draw = () => {
      field.querySelector("i").style.left = goal * 100 + "%";
      label(hits + " / 3");
    };
    draw();
    loop((ms) => {
      x = 0.5 + 0.46 * Math.sin(ms / 390);
      field.querySelector("b").style.left = x * 100 + "%";
    });
    field.querySelector("button").onclick = () => {
      if (Math.abs(x - goal) > 0.115) return miss();
      if (++hits === 3) return done();
      goal = 1 - goal;
      draw();
    };
  }
  if (kind === "burst") {
    const { label, cells, miss } = board(
      "Splitterfeld",
      "Shrapnel",
      "Zerstöre nur die sechs gezackten Splitter.",
      "Destroy only the six jagged shards.",
    );
    let n = 0;
    label("✷  ×  6");
    cells(
      shuffle([...Array(6).fill("✷"), ...Array(6).fill("✚")]),
      4,
      (i, el) => {
        if (el.textContent !== "✷") return miss();
        el.disabled = true;
        el.textContent = "";
        label("✷  ×  " + (5 - n));
        if (++n === 6) done();
      },
    );
  }
  if (kind === "signal") {
    const { label, cells, miss } = board(
      "Störsender",
      "Jammer",
      "Finde zweimal das Zeichen, das nur einmal vorkommt.",
      "Find the unpaired symbol twice.",
    );
    let n = 0;
    function deal() {
      const [a, b, c, d, e] = shuffle([...shapes, "✪"]);
      label(n + " / 2");
      cells(shuffle([a, a, b, b, c, c, d, d, e]), 3, (i, el) => {
        if (el.textContent !== e) miss();
        else if (++n === 2) done();
        else deal();
      });
    }
    deal();
  }
  if (kind === "anomaly") {
    const { label, cells, miss } = board(
      "Fehlersuche",
      "Anomaly",
      "Tippe die Abweichung in der unteren Reihe an.",
      "Tap the mismatch in the bottom row.",
    );
    let n = 0;
    function deal() {
      const a = range(5).map(() => rand(4)),
        odd = rand(5);
      label(++n + " / 3");
      const keys = cells(
        [...a, ...a.map((v, i) => (i === odd ? (v + 1 + rand(3)) % 4 : v))].map(
          (i) => arrows[i],
        ),
        5,
        (i) => {
          if (i !== 5 + odd) return miss();
          if (n === 3) done();
          else deal();
        },
      );
      keys.slice(0, 5).forEach((x) => (x.disabled = true));
    }
    deal();
  }
  if (kind === "reflex") {
    const { label, cells, later, miss } = board(
      "Schnellstart",
      "Quick launch",
      "Bei GO tippen oder loslassen. Zweimal.",
      "Tap or release on GO. Repeat twice.",
    );
    let n = 0,
      ready = false,
      serial = 0;
    const [key] = cells(["…"], 1, () => {});
    function launch() {
      if (!ready) {
        miss();
        return arm();
      }
      if (++n === 2) done();
      else arm();
    }
    let waiting = false;
    press(
      key,
      () => {
        waiting = !ready;
        if (ready) launch();
      },
      (released) => {
        if (waiting && released) launch();
        waiting = false;
      },
    );
    key.onclick = (e) => {
      if (e.detail === 0) launch();
    };
    function arm() {
      ready = false;
      key.classList.remove("lit");
      key.textContent = "…";
      label(n + " / 2");
      const id = ++serial;
      later(
        () => {
          if (id === serial) {
            ready = true;
            key.textContent = "GO";
            key.classList.add("lit");
          }
        },
        650 + rand(1550),
      );
    }
    arm();
  }
  if (kind === "magnets") {
    const { label, field, drag, miss } = board(
      "Magnetkran",
      "Magnet crane",
      "Zieh die Ladung einzeln in die passenden Buchten.",
      "Drag each crate into the matching bay.",
    );
    label("◆   ▲   ●");
    const order = shuffle([0, 1, 2]);
    let n = 0;
    order.forEach((v, i) => {
      const zone = document.createElement("span");
      zone.className = "spot bay";
      zone.textContent = shapes[v];
      field.append(zone);
      zone.style.left = 17 + 33 * i + "%";
      zone.style.top = "20%";
      const item = document.createElement("b");
      item.textContent = shapes[v];
      item.className = "spot";
      field.append(item);
      const reset = () => {
        item.style.left = 17 + 33 * v + "%";
        item.style.top = "80%";
      };
      reset();
      drag(
        item,
        (x, y) => {
          item.style.zIndex = 3;
          item.style.left = x * 100 + "%";
          item.style.top = y * 100 + "%";
        },
        () => {
          const a = item.getBoundingClientRect(),
            b = zone.getBoundingClientRect();
          if (Math.hypot(a.x - b.x, a.y - b.y) > 32) {
            miss();
            item.style.zIndex = 1;
            return reset();
          }
          item.remove();
          zone.classList.add("lit");
          if (++n === 3) done();
        },
      );
    });
  }
  if (kind === "comets") {
    const { label, field, loop, drag } = board(
      "Sternenfänger",
      "Star catcher",
      "Schieb den Trichter unter drei fallende Sterne.",
      "Slide the catcher under three falling stars.",
    );
    field.innerHTML = '<i class="fall">✦</i><b class="catch"></b>';
    const [star, cup] = field.children;
    let x = 0.5,
      n = 0,
      drop = 0,
      target = 0.2 + Math.random() * 0.6;
    const position = (v) => {
      x = Math.max(0.12, Math.min(0.88, v));
      cup.style.left = x * 100 + "%";
    };
    position(x);
    label("0 / 3");
    drag(field, position);
    loop((ms) => {
      const y = (ms - drop) / 1450;
      star.style.left = target * 100 + "%";
      star.style.top = y * 100 + "%";
      if (y >= 0.82) {
        if (Math.abs(x - target) < 0.16) {
          label(++n + " / 3");
          if (n === 3) return done();
        }
        drop = ms;
        target = 0.13 + 0.74 * Math.random();
      }
    });
  }
  if (kind === "laser") {
    const { label, cells } = board(
      "Spiegelmatrix",
      "Mirror grid",
      "Drehe die Spiegel zu einem Strahl von links nach rechts.",
      "Turn the mirrors to send light from left to right.",
    );
    // A folded path starts on the left of the middle row.
    const mirrors = range(9).map((i) => (i % 3 === 1 ? 2 : rand(2)));
    const keys = cells(
      range(9).map(() => ""),
      3,
      (i) => {
        if (mirrors[i] !== 2) mirrors[i] ^= 1;
        trace();
      },
    );
    function trace() {
      let x = 0,
        y = 1,
        dir = 1,
        steps = 0;
      keys.forEach((el, i) => {
        el.textContent = ["╱", "╲", "·"][mirrors[i]];
        el.classList.remove("lit");
      });
      while (x >= 0 && x < 3 && y >= 0 && y < 3 && steps++ < 24) {
        const i = y * 3 + x;
        keys[i].classList.add("lit");
        if (mirrors[i] !== 2) dir ^= mirrors[i] ? 3 : 1;
        x += [0, 1, 0, -1][dir];
        y += [-1, 0, 1, 0][dir];
      }
      label("→   " + t("MITTE", "MIDDLE") + "   →");
      if (x === 3 && y === 1) done();
    }
    // Start with a deflected beam.
    mirrors[3] = 0;
    mirrors[5] = 1;
    mirrors[0] = 1;
    trace();
  }
  if (kind === "pairs") {
    const { label, cells, later, miss } = board(
      "Doppelgänger",
      "Twins",
      "Decke drei gleiche Paare auf.",
      "Reveal three matching pairs.",
    );
    const a = shuffle([0, 1, 2, 0, 1, 2]);
    let selected = -1,
      locked = false,
      n = 0;
    label("0 / 3");
    const keys = cells(
      a.map(() => "?"),
      3,
      (i, el) => {
        if (locked || selected === i || el.disabled) return;
        el.textContent = shapes[a[i]];
        if (selected < 0) {
          selected = i;
          return;
        }
        const j = selected;
        selected = -1;
        if (a[j] === a[i]) {
          el.disabled = keys[j].disabled = true;
          label(++n + " / 3");
          if (n === 3) done();
        } else {
          locked = true;
          miss();
          later(() => {
            el.textContent = keys[j].textContent = "?";
            locked = false;
          }, 520);
        }
      },
    );
  }
  if (kind === "pulse") {
    const { field, label, loop, miss } = board(
      "Plasmaring",
      "Plasma ring",
      "Tippe, wenn die beiden Ringe gleich groß sind.",
      "Tap when the rings are the same size.",
    );
    field.innerHTML = '<i class="ring"></i><b class="ring"></b>';
    let n = 0,
      r = 0;
    label("0 / 2");
    loop((ms) => {
      r = 0.95 + 0.6 * Math.sin(ms / 430);
      field.lastChild.style.transform = "translate(-50%,-50%) scale(" + r + ")";
    });
    field.onclick = () => {
      if (Math.abs(r - 1) > 0.18) return miss();
      if (n && performance.now() - n < 550) return;
      if (n) return done();
      n = performance.now();
      label("1 / 2");
    };
  }
  if (kind === "balance") {
    const { cells, label } = board(
      "Lastenausgleich",
      "Load balance",
      "Verteile die Energie gleichmäßig auf beide Seiten.",
      "Balance both banks by shifting power.",
    );
    let value = rand(2) ? 2 : 8;
    const keys = cells(["←", "→"], 2, (i) => {
      value = Math.max(0, Math.min(10, value + (i ? 1 : -1)));
      draw();
      if (value === 5) done();
    });
    function draw() {
      label("▮".repeat(value) + "  │  " + "▮".repeat(10 - value));
      keys[0].textContent = "← " + value;
      keys[1].textContent = 10 - value + " →";
    }
    draw();
  }
  if (kind === "locks") {
    const { label, cells, loop, miss } = board(
      "Sicherungen",
      "Interlocks",
      "Verriegle jeden Schalter, wenn er grün leuchtet.",
      "Lock each switch while it glows green.",
    );
    let hits = 0,
      active = -1;
    label("0 / 4");
    const keys = cells(["A", "B", "C", "D"], 4, (i, el) => {
      if (active !== i) return miss();
      el.textContent = "✓";
      el.disabled = true;
      label(++hits + " / 4");
      if (hits === 4) done();
    });
    loop((ms) => {
      active = Math.floor(ms / 630) % 4;
      keys.forEach((v, i) =>
        v.classList.toggle("lit", i === active && !v.disabled),
      );
    });
  }
  if (kind === "lights") {
    const { label, cells } = board(
      "Kurzschluss",
      "Short circuit",
      "Alle Lichter aus! Jede Taste schaltet auch ihre direkten Nachbarn.",
      "Lights out! Each key also toggles adjacent lights.",
    );
    const lights = range(6).map(() => 0);
    function toggle(i) {
      lights.forEach((_, j) => {
        if (
          Math.abs((i % 3) - (j % 3)) +
            Math.abs(Math.floor(i / 3) - Math.floor(j / 3)) <=
          1
        )
          lights[j] ^= 1;
      });
    }
    const keys = cells(lights, 3, (i) => {
      toggle(i);
      draw();
      if (!lights.some(Boolean)) done();
    });
    function draw() {
      keys.forEach((v, i) => {
        v.classList.toggle("lit", !!lights[i]);
        v.textContent = lights[i] ? "●" : "○";
      });
    }
    shuffle(range(6)).slice(0, 2).forEach(toggle);
    draw();
    label("OFF");
  }
  if (kind === "fuse") {
    const { label, cells, miss } = board(
      "Schaltplan",
      "Circuit board",
      "Wähle zwei Sicherungen mit der gesuchten Summe.",
      "Select two fuses that add up to the target.",
    );
    const nums = shuffle(range(9))
        .slice(0, 6)
        .map((i) => i + 1),
      [a, b] = shuffle(nums);
    let first = -1;
    label("Σ = " + (a + b));
    const keys = cells(nums, 3, (i, el) => {
      if (first < 0) {
        first = i;
        el.classList.add("lit");
        return;
      }
      if (first !== i && nums[i] + nums[first] === a + b) return done();
      if (first !== i) miss();
      keys[first].classList.remove("lit");
      first = -1;
    });
  }
  if (kind === "dial") {
    const { label, field, drag, miss } = board(
      "Antenne",
      "Antenna",
      "Zieh den Zeiger auf die markierte Peilung und lass los.",
      "Drag the needle to the marked bearing, then release.",
    );
    field.innerHTML = '<div class="scope"><i></i><b></b></div>';
    const target = (1 + rand(11)) * 30;
    let value = 0;
    field.querySelector("i").style.transform = "rotate(" + target + "deg)";
    label(target + "°");
    drag(
      field,
      (x, y) => {
        value =
          (360 +
            (Math.atan2(
              (x - 0.5) * field.clientWidth,
              (0.5 - y) * field.clientHeight,
            ) *
              180) /
              Math.PI) %
          360;
        field.querySelector("b").style.transform = "rotate(" + value + "deg)";
        label(Math.round(value) + "° → " + target + "°");
      },
      () => {
        if (Math.abs(value - target) < 14) done();
        else miss();
      },
    );
  }
  if (kind === "sequence") {
    const { label, cells, miss } = board(
      "Farbschlüssel",
      "Symbol key",
      "Spiel die Symbolreihe von links nach rechts.",
      "Play the symbols from left to right.",
    );
    const pattern = range(6).map(() => rand(4));
    let n = 0;
    const draw = () =>
      label(pattern.map((v, i) => (i < n ? "✓" : shapes[v])).join(" "));
    draw();
    cells(shapes, 2, (i) => {
      if (pattern[n] === i) n++;
      else {
        n = 0;
        miss();
      }
      draw();
      if (n === 6) done();
    });
  }
  if (kind === "fuel") {
    const { label, field, loop, miss } = board(
      "Betankung",
      "Refuel",
      "Halte die Taste und lass in der grünen Zone los.",
      "Hold to fill and release in the green zone.",
    );
    field.innerHTML =
      '<div class="bar"><i></i><em></em></div><button>' +
      t("HALTEN", "HOLD") +
      "</button>";
    const target = 58 + rand(30);
    field.querySelector("i").style.left = target + "%";
    let startTime = null,
      amount = 0;
    label("0 %");
    const key = field.lastChild;
    press(
      key,
      () => {
        startTime = performance.now();
      },
      (released) => {
        const level = Math.min(100, (performance.now() - startTime) / 23);
        startTime = null;
        if (released && Math.abs(level - target) < 11) done();
        else if (released) miss();
      },
    );
    loop(() => {
      amount =
        startTime === null
          ? 0
          : Math.min(100, (performance.now() - startTime) / 23);
      field.querySelector("em").style.width = amount + "%";
      label(Math.floor(amount) + " %");
    });
  }
  if (kind === "gears") {
    const { label, cells } = board(
      "Getriebe",
      "Gear train",
      "Stell alle Räder auf ↑. Das rechte Rad dreht sich mit.",
      "Set all wheels to ↑. The next wheel also turns.",
    );
    const a = [1 + rand(3), rand(4), rand(4)];
    label("↑   ↑   ↑");
    const keys = cells(
      a.map((i) => arrows[i]),
      3,
      (i) => {
        a[i] = (a[i] + 1) % 4;
        if (i < 2) a[i + 1] = (a[i + 1] + 1) % 4;
        keys.forEach((el, j) => {
          el.textContent = arrows[a[j]];
          el.classList.toggle("lit", !a[j]);
        });
        if (!a.some(Boolean)) done();
      },
    );
  }
  if (kind === "cargo") {
    const { label, cells } = board(
      "Fracht sortieren",
      "Sort cargo",
      "Tausche je zwei Kisten, bis sie von 1 bis 6 sortiert sind.",
      "Swap pairs of crates until sorted from 1 to 6.",
    );
    const a = shuffle([1, 2, 3, 4, 5, 6]);
    if (a.join("") === "123456") a.reverse();
    let swap = -1;
    label("1  2  3   /   4  5  6");
    const keys = cells(a, 3, (i, el) => {
      if (swap < 0) {
        swap = i;
        el.classList.add("lit");
        return;
      }
      [a[i], a[swap]] = [a[swap], a[i]];
      keys[swap].classList.remove("lit");
      swap = -1;
      keys.forEach((e, j) => {
        e.textContent = a[j];
        e.classList.toggle("aligned", a[j] === j + 1);
      });
      if (a.join("") === "123456") done();
    });
  }
  if (kind === "patch") {
    const { label, cells, loop } = board(
      "Risse schweißen",
      "Weld cracks",
      "Halte jeden Riss gedrückt, bis er versiegelt ist.",
      "Press and hold each crack to seal it.",
    );
    let active = -1,
      last = 0;
    const state = [0, 0, 0];
    label("0 / 3");
    const keys = cells(["ϟ", "ϟ", "ϟ"], 3, () => {});
    keys.forEach((el, i) => {
      press(
        el,
        () => {
          active = i;
        },
        () => {
          if (i === active) active = -1;
        },
      );
    });
    loop((ms) => {
      if (active >= 0) {
        const el = keys[active];
        const v = (state[active] = Math.min(
          100,
          state[active] + Math.min(50, ms - last) / 6,
        ));
        el.style.background =
          "linear-gradient(to top,#278571 " + v + "%,#3d283d 0)";
        if (v === 100) {
          el.disabled = true;
          el.textContent = "✓";
          active = -1;
          label(state.filter((x) => x === 100).length + " / 3");
          if (state.every((v) => v === 100)) done();
        }
      }
      last = ms;
    });
  }
}

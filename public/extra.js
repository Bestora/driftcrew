import { expansion } from "./expansion.js";
import { english } from "./lang.js";
import { shuffle } from "./routes.js";
const t = (a, b) => (english ? b : a);
const rand = (n) => Math.floor(Math.random() * n);
const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
const range = (n) => Array.from({ length: n }, (_, i) => i);
export function extra(kind, board, done) {
  const meta = expansion[kind];
  if (!meta) return;
  const { field: f, label, miss, loop, later, drag } = board(...meta.slice(1));
  f.classList.add("machine");
  const put = (tag, cls, content = "") => {
    const el = document.createElement(tag);
    el.className = cls;
    el.innerHTML = content;
    f.append(el);
    return el;
  };
  const place = (el, x, y) => {
    el.style.left = x * 100 + "%";
    el.style.top = y * 100 + "%";
  };
  const sound = (key) =>
    f.dispatchEvent(new CustomEvent("gamecue", { bubbles: true, detail: key }));
  function held(el, fn) {
    el.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      el.setPointerCapture(e.pointerId);
      fn(true);
    };
    el.onlostpointercapture = () => fn(false);
  }
  if (kind === "swipe") {
    put("div", "reader", "<i></i><b>› › › › › ›</b>");
    const card = put(
      "button",
      "badge",
      "<strong>DRIFT<span>CREW</span></strong><i></i><em>DC · 0" +
        (1 + rand(8)) +
        "</em><b></b>",
    );
    card.setAttribute("aria-label", t("Bordausweis", "Crew pass"));
    let origin,
      start,
      progress,
      reverse,
      accepted = false;
    const message = (text, status = "") => {
      label(text);
      f.dataset.status = status;
    };
    const reset = () => {
      card.style.left = "0px";
      card.style.rotate = "-4deg";
      f.style.setProperty("--swipe", "0%");
    };
    reset();
    message(t("BEREIT   →", "READY   →"));
    function read(e) {
      const length = f.clientWidth - card.offsetWidth;
      const x = clamp((e.clientX - origin) / length);
      if (progress - x > 0.12) reverse = true;
      if (x > 0.025 && start === null) start = e.timeStamp;
      progress = Math.max(progress, x);
      card.style.left = x * length + "px";
      card.style.rotate = "0deg";
      f.style.setProperty("--swipe", 100 * x + "%");
      if (x < 0.96) return;
      const ms = e.timeStamp - start;
      if (reverse || ms < 440 || ms > 1650) {
        const msg = reverse
          ? t("Nur vorwärts", "One way only")
          : ms < 440
            ? t("Zu schnell", "Too fast")
            : t("Zu langsam", "Too slow");
        message(msg + " · " + (ms / 1000).toFixed(2) + " s", "bad");
        miss();
        card.releasePointerCapture(e.pointerId);
      } else {
        accepted = true;
        message(t("ZUGANG ERTEILT", "ACCESS GRANTED"), "ok");
        sound("click");
        later(done, 400);
      }
    }
    card.onpointerdown = (e) => {
      if (!e.isPrimary || accepted) return;
      card.setPointerCapture(e.pointerId);
      origin = e.clientX;
      start = null;
      progress = 0;
      reverse = false;
      message("0.44 – 1.65 s");
    };
    card.onpointermove = (e) => {
      if (card.hasPointerCapture(e.pointerId) && !accepted) read(e);
    };
    card.onpointerup = (e) => {
      if (card.hasPointerCapture(e.pointerId) && !accepted) read(e);
    };
    card.onlostpointercapture = () => {
      if (!accepted) {
        if (progress < 0.96)
          message(t("Bis zum Anschlag →", "All the way →"), "bad");
        reset();
      }
    };
    return;
  }
  if (kind === "asteroids") {
    const rocks = new Set();
    let hits = 0,
      prev = 0;
    const gun = put("div", "turret");
    function spawn(x, y, big, dx, dy) {
      const el = put(
        "button",
        "boulder " + (big ? "large" : "small"),
        "<i></i>",
      );
      el.setAttribute(
        "aria-label",
        big ? t("Asteroid", "Asteroid") : t("Bruchstück", "Fragment"),
      );
      const r = { el, x, y, dx, dy, big, spin: rand(360) };
      rocks.add(r);
      place(el, x, y);
      el.onclick = () => {
        if (!rocks.delete(r)) return;
        sound("laser");
        const cx = r.x * f.clientWidth - f.clientWidth / 2,
          cy = r.y * f.clientHeight - f.clientHeight;
        const beam = put("i", "ray");
        beam.style.height = Math.hypot(cx, cy) + "px";
        beam.style.rotate = Math.atan2(cx, -cy) + "rad";
        gun.style.rotate = beam.style.rotate;
        later(() => beam.remove(), 130);
        el.disabled = true;
        el.classList.add("explode");
        later(() => el.remove(), 210);
        if (big)
          for (const d of [-1, 1])
            spawn(
              clamp(r.x + d * 0.08, 0.09, 0.91),
              r.y,
              false,
              d * 0.22,
              d * 0.24,
            );
        label("✦  " + ++hits + " / 7");
        if (!rocks.size) later(done, 220);
      };
    }
    spawn(0.18, 0.24, true, 0.15, 0.19);
    spawn(0.8, 0.6, true, -0.16, -0.16);
    spawn(0.5, 0.32, false, 0.08, 0.28);
    label("✦  0 / 7");
    loop((time) => {
      const dt = Math.min(0.05, (time - prev) / 1000);
      prev = time;
      for (const r of rocks) {
        const pad = r.big ? 0.15 : 0.12;
        r.x += r.dx * dt;
        r.y += r.dy * dt;
        if (r.x < 0.1 || r.x > 0.9) r.dx *= -1;
        if (r.y < pad || r.y > 1 - pad) r.dy *= -1;
        r.x = clamp(r.x, 0.1, 0.9);
        r.y = clamp(r.y, pad, 1 - pad);
        place(r.el, r.x, r.y);
        r.el.firstChild.style.rotate = r.spin + time * r.dx * 0.27 + "deg";
      }
    });
    return;
  }
  if (kind === "airlock") {
    const chamber = put("div", "chute");
    range(9).forEach((i) => {
      const el = document.createElement("i");
      place(el, 0.18 + rand(65) / 100, 0.16 + i * 0.08);
      el.style.rotate = rand(90) + "deg";
      chamber.append(el);
    });
    const lock = put("button", "unlocker", t("Entriegeln", "Unlock"));
    put("div", "rail");
    const lever = put("button", "lever", "≡");
    let open = false,
      y = 0,
      last = 0,
      amount = 0;
    label(t("VERRIEGELT", "LOCKED"));
    lock.onclick = () => {
      open = true;
      lock.remove();
      label("↓");
      lever.classList.add("lit");
    };
    drag(
      lever,
      (_, v) => {
        if (!open) return;
        y = clamp((v - 0.14) / 0.72);
        lever.style.top = 14 + y * 72 + "%";
      },
      () => {
        lever.style.top = "14%";
        y = 0;
      },
    );
    loop((ms) => {
      if (open) {
        if (y > 0.9) amount += Math.min(50, ms - last);
        label("↓   " + Math.min(100, Math.floor(amount / 13)) + " %");
        for (const [i, el] of [...chamber.children].entries())
          el.style.translate = "0 " + Math.max(0, amount / 5 - i * 8) + "px";
        if (amount >= 1300) done();
      }
      last = ms;
    });
    return;
  }
  if (kind === "intake") {
    put("div", "fan", "✣");
    const leaves = range(7).map((i) => {
      const el = put("span", "leaf");
      el.style.rotate = rand(120) + "deg";
      const x = 0.1 + rand(52) / 100,
        y = 0.12 + i * 0.126;
      place(el, x, y);
      return { el, x, y };
    });
    let last;
    label("0 / 7");
    drag(
      f,
      (x, y) => {
        if (last !== undefined)
          for (const leaf of leaves) {
            if (
              !leaf.el.isConnected ||
              Math.abs(leaf.y - y) > 0.18 ||
              leaf.x < last - 0.14 ||
              leaf.x > x + 0.12
            )
              continue;
            leaf.x += Math.max(0, x - last);
            if (leaf.x >= 0.77) leaf.el.remove();
            else place(leaf.el, leaf.x, leaf.y);
          }
        last = x;
        const n = leaves.filter((l) => !l.el.isConnected).length;
        label(n + " / 7");
        if (n === 7) done();
      },
      () => (last = undefined),
    );
    return;
  }
  if (kind === "sample") {
    const i = rand(5);
    let ready = false;
    const tubes = range(5).map((j) => {
      const tube = put(
        "button",
        "vial",
        "<i></i><b>" + String.fromCharCode(65 + j) + "</b>",
      );
      tube.style.left = 10 + 20 * j + "%";
      tube.onclick = () => {
        if (!ready) return;
        if (i === j) done();
        else miss();
      };
      return tube;
    });
    label(t("PROBEN BEREIT", "SAMPLES READY"));
    const run = put("button", "analyze", t("Analyse starten", "Start test"));
    run.onclick = () => {
      run.remove();
      tubes.forEach((v) => v.classList.add("bubble"));
      label(t("ANALYSE …", "TESTING …"));
      later(() => {
        ready = true;
        tubes.forEach((v) => v.classList.remove("bubble"));
        tubes[i].classList.add("mutated");
        tubes[i].firstChild.textContent = "✦";
        label(t("ABWEICHUNG?", "ANOMALY?"));
      }, 1650);
    };
    return;
  }
  if (kind === "scan") {
    const i = 1 + rand(3);
    const crates = range(4).map((j) => {
      const el = put("button", "case", "▧");
      place(el, 0.14 + j * 0.24, 0.39);
      el.onclick = () => {
        if (el.textContent === "ϟ") done();
        else miss();
      };
      return el;
    });
    const scan = put("div", "scanner", "<b>↔</b>");
    const display = (x) => {
      scan.style.left = x * 100 + "%";
      crates.forEach((v, j) => {
        v.textContent =
          Math.abs(x - 0.14 - j * 0.24) < 0.115 ? (i === j ? "ϟ" : "○") : "▧";
      });
    };
    display(0.14);
    label("X-RAY   ·   ϟ");
    drag(scan.firstChild, (x) => display(clamp(x, 0.1, 0.9)));
    return;
  }
  if (kind === "ballast") {
    const band = put("div", "altitude");
    const yGoal = 0.28 + rand(4) * 0.11;
    place(band, 0, yGoal);
    const pod = put("div", "shuttle", "▲");
    let thrust = false,
      y = 0.86,
      prev = 0,
      total = 0;
    held(f, (on) => (thrust = on));
    loop((ms) => {
      const dt = Math.min(50, ms - prev);
      prev = ms;
      y = clamp(y + (thrust ? -0.00048 : 0.00034) * dt, 0.08, 0.91);
      place(pod, 0.5, y);
      pod.classList.toggle("burn", thrust);
      if (Math.abs(y - yGoal) < 0.115) total += dt;
      label(Math.min(100, Math.floor(total / 15)) + " %");
      if (total >= 1500) done();
    });
    return;
  }
  if (kind === "sorter") {
    const bin = shuffle(["◆", "●", "▲"]);
    bin.forEach((s, i) =>
      place(put("span", "bin", s), [0.11, 0.5, 0.89][i], [0.59, 0.16, 0.59][i]),
    );
    const token = put("b", "token");
    const list = shuffle([0, 1, 1, 2, 2, 0]);
    let n = 0,
      x,
      y;
    function reset() {
      place(token, 0.5, 0.71);
      token.textContent = bin[list[n]];
      label(n + " / 6");
    }
    reset();
    drag(
      token,
      (u, v) => {
        x = u;
        y = v;
        place(token, u, v);
      },
      () => {
        const index = y < 0.39 ? 1 : x < 0.31 ? 0 : x > 0.69 ? 2 : -1;
        if (index === list[n]) n++;
        else miss();
        if (n === 6) done();
        else reset();
      },
    );
    return;
  }
  if (kind === "battery") {
    let selected = null,
      n = 0;
    const slots = shuffle([0, 0, 1, 1]).concat([1, 1, 0, 0]);
    label("0 / 2");
    slots.forEach((charge, i) => {
      const el = put(
        "button",
        "cell " + (charge ? "full" : "") + (i > 3 && !charge ? " vacant" : ""),
      );
      place(el, 0.14 + (i % 4) * 0.24, i < 4 ? 0.25 : 0.75);
      el.onclick = () => {
        if (i < 4 && !el.classList.contains("full")) {
          selected?.classList.remove("chosen");
          selected = el;
          el.classList.add("chosen");
          return;
        }
        if (!selected || i < 4 || el.classList.contains("vacant"))
          return miss();
        el.classList.add("vacant");
        selected.classList.remove("chosen");
        selected.classList.add("full");
        selected = null;
        label(++n + " / 2");
        if (n === 2) done();
      };
    });
    return;
  }
  if (kind === "wave") {
    const wanted = [1 + rand(4), 1 + rand(4)];
    const config = wanted.map((x) => (x === 1 ? 4 : 1));
    const canvas = put("canvas", "osc");
    canvas.width = 560;
    canvas.height = 212;
    const c = canvas.getContext("2d");
    function render() {
      c.clearRect(0, 0, 560, 212);
      for (const [i, [height, freq]] of [wanted, config].entries()) {
        c.lineWidth = i ? 4 : 10;
        c.strokeStyle = i ? "#ffa36e" : "#55dbfa";
        c.beginPath();
        for (let x = 0; x <= 560; x++)
          c.lineTo(
            x,
            106 + height * 23 * Math.sin((freq * 2 * Math.PI * x) / 560),
          );
        c.stroke();
      }
      label("↕ " + config[0] + "       ∿ " + config[1]);
      if (config.every((v, i) => v === wanted[i])) later(done, 260);
    }
    for (let i = 0; i < 4; i++) {
      const key = put("button", "modulate", ["↕ −", "↕ +", "∿ −", "∿ +"][i]);
      place(key, 0.14 + i * 0.24, 0.84);
      key.onclick = () => {
        const j = i >> 1;
        config[j] = clamp(config[j] + (i % 2 ? 1 : -1), 1, 4);
        render();
      };
    }
    render();
    return;
  }
  if (kind === "channel") {
    let lane = 1,
      clear = 0,
      from = 0,
      gap = rand(3);
    const ship = put("b", "runner", "▲");
    const bars = range(3).map((i) => {
      const laneEl = put("button", "lane", "<b></b>");
      laneEl.style.left = (i * 100) / 3 + "%";
      laneEl.onclick = () => (lane = i);
      return laneEl.firstChild;
    });
    loop((ms) => {
      const y = (ms - from) / 1520;
      place(ship, (lane + 0.5) / 3, 0.84);
      bars.forEach((v, i) => {
        v.hidden = i === gap;
        v.style.top = y * 100 + "%";
      });
      if (y > 0.82) {
        if (lane === gap) {
          if (++clear === 4) return done();
        } else miss();
        gap = (gap + 1 + rand(2)) % 3;
        from = ms;
      }
      label(clear + " / 4");
    });
    return;
  }
  if (kind === "valves") {
    let hits = 0;
    const valves = range(6).map((i) => {
      const el = put("button", "tap", "<span>♨</span>✣");
      place(el, 0.2 + (i % 3) * 0.3, i < 3 ? 0.29 : 0.77);
      el.onclick = () => {
        if (!el.classList.contains("leak")) return miss();
        el.classList.remove("leak");
        label(++hits + " / 6");
        if (hits === 6) done();
        else if (hits < 5)
          later(() => {
            const off = valves.filter(
              (v) => !v.classList.contains("leak") && v !== el,
            );
            off[rand(off.length)].classList.add("leak");
          }, 240);
      };
      return el;
    });
    label("0 / 6");
    shuffle(valves)
      .slice(0, 2)
      .forEach((v) => v.classList.add("leak"));
    return;
  }
  if (kind === "drill") {
    put("div", "ore");
    const drill = put("b", "borer", "▼");
    const heat = put("i", "heat");
    let power = false,
      depth = 0,
      temp = 0,
      prev = 0,
      locked = false;
    held(f, (on) => (power = on));
    loop((ms) => {
      const dt = Math.min(50, ms - prev);
      prev = ms;
      if (power && !locked) {
        depth += dt / 2950;
        temp += dt / 1450;
        if (temp >= 1) {
          locked = true;
          miss();
          depth = Math.max(0, depth - 0.14);
        }
      } else temp = Math.max(0, temp - dt / 990);
      if (locked && temp < 0.08) locked = false;
      heat.style.height = 90 * temp + "%";
      heat.style.background = temp > 0.75 ? "#ff6043" : "#f3c35b";
      drill.style.top = depth * 74 - 2 + "%";
      label(
        locked
          ? t("KÜHLEN …", "COOLING …")
          : Math.min(100, Math.floor(depth * 100)) +
              " %   ·   " +
              Math.floor(100 * temp) +
              " °",
      );
      if (depth >= 1) done();
    });
    return;
  }
  if (kind === "calibrate") {
    const track = put("div", "tilted", "<i></i>");
    let x = rand(2) ? 0.12 : 0.88,
      tilt = 0,
      velocity = 0,
      prev = 0,
      stable = 0;
    for (const sign of [-1, 1]) {
      const key = put("button", "tiltBtn", sign === -1 ? "◀" : "▶");
      place(key, sign === -1 ? 0.26 : 0.74, 0.79);
      held(key, (on) => (tilt = on ? sign : 0));
    }
    loop((ms) => {
      const dt = Math.min(50, ms - prev);
      prev = ms;
      velocity += (tilt * 0.00048 - velocity) * (1 - Math.exp(-dt / 95));
      x = clamp(x + velocity * dt, 0.06, 0.94);
      track.style.rotate = tilt * 10 + "deg";
      track.firstChild.style.left = x * 100 + "%";
      stable = Math.abs(x - 0.5) < 0.115 && !tilt ? stable + dt : 0;
      label(Math.min(100, Math.floor(stable / 7)) + " %");
      if (stable >= 700) done();
    });
    return;
  }
  if (kind === "track") {
    const drones = range(3).map((_, i) => {
      const el = put("button", "spy", "◉");
      place(el, 0.18 + i * 0.32, 0.5);
      return el;
    });
    const target = drones[rand(3)];
    let picking = false;
    function swap(left) {
      if (!left) {
        picking = true;
        label(t("WELCHE?", "WHICH ONE?"));
        return;
      }
      const a = rand(3),
        b = (a + 1 + rand(2)) % 3;
      const x = drones[a].style.left;
      drones[a].style.top = "26%";
      drones[b].style.top = "74%";
      drones[a].style.left = drones[b].style.left;
      drones[b].style.left = x;
      later(() => {
        drones[a].style.top = drones[b].style.top = "50%";
      }, 370);
      later(() => swap(left - 1), 740);
    }
    function play() {
      picking = false;
      label(t("FOLGE DEM STERN", "FOLLOW THE STAR"));
      target.classList.add("lit");
      target.textContent = "✦";
      later(() => {
        target.classList.remove("lit");
        target.textContent = "◉";
        swap(3);
      }, 880);
    }
    drones.forEach(
      (v) =>
        (v.onclick = () => {
          if (!picking) return;
          if (v === target) done();
          else {
            miss();
            play();
          }
        }),
    );
    play();
    return;
  }
  if (kind === "unlock") {
    const hatch = put("button", "hatch", "◉");
    let count = 0;
    label("0 / 4");
    for (let i = 0; i < 4; i++) {
      const horizontal = i < 2,
        direction = i % 2 ? 1 : -1;
      const el = put(
        "b",
        "bolt " + (horizontal ? "" : "vertical"),
        ["←", "→", "↑", "↓"][i],
      );
      const slide = (pos) =>
        place(el, horizontal ? pos : 0.5, horizontal ? 0.5 : pos);
      let moved = 0;
      slide(0.5 + 0.18 * direction);
      drag(
        el,
        (x, y) => {
          moved = clamp(((horizontal ? x : y) - 0.5) * direction, 0.18, 0.45);
          slide(0.5 + direction * moved);
        },
        () => {
          if (moved < 0.34) {
            slide(0.5 + 0.18 * direction);
            return;
          }
          el.onpointerdown = null;
          el.classList.add("lit");
          slide(0.5 + direction * 0.41);
          label(++count + " / 4");
          if (count === 4) {
            hatch.classList.add("lit");
            label(t("ÖFFNEN", "OPEN"));
          }
        },
      );
    }
    hatch.onclick = () => (count === 4 ? done() : miss());
  }
}

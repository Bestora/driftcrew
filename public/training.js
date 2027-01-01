import { expansion } from "./expansion.js";
import { catalog } from "./pool.js";
import { panel } from "./tasks.js";
import { english } from "./lang.js";
const names = [
  "Zündreihenfolge|Ignition sequence",
  "Frequenzabgleich|Tune frequencies",
  "Kurskorrektur|Course trim",
  "Sternenspeicher|Star memory",
  "Sternbild|Constellation",
  "Andocken|Docking",
  "Fluchtweg|Escape route",
  "Signalfolge|Signal echo",
  "Strombrücke|Power bridge",
  "Umlaufbahn|Orbit",
  "Zielverfolgung|Target lock",
  "Funkcode|Radio code",
  "Polung|Polarity",
  "Optik reinigen|Clean optics",
  "Drohnenjagd|Drone hunt",
  "Radarschnitt|Radar sweep",
  "Splitterfeld|Shrapnel",
  "Störsender|Jammer",
  "Fehlersuche|Anomaly",
  "Schnellstart|Quick launch",
  "Magnetkran|Magnet crane",
  "Sternenfänger|Star catcher",
  "Spiegelmatrix|Mirror grid",
  "Druck aufbauen|Build pressure",
  "Kühlventil|Coolant valve",
  "Doppelgänger|Twins",
  "Plasmaring|Plasma ring",
  "Lastenausgleich|Load balance",
  "Sicherungen|Interlocks",
  "Kurzschluss|Short circuit",
  "Schaltplan|Circuit board",
  "Antenne|Antenna",
  "Farbschlüssel|Symbol key",
  "Betankung|Refuel",
  "Getriebe|Gear train",
  "Strom umleiten|Reroute power",
  "Fracht sortieren|Sort cargo",
  "Risse schweißen|Weld cracks",
];
export function training() {
  const el = document.createElement("dialog");
  el.id = "sim";
  el.innerHTML =
    '<button class="exit" aria-label="Close">×</button><small class="accent">SIMULATOR</small><section></section><div class="row"><select aria-label="Minigame">' +
    catalog
      .map(
        (k, i) =>
          '<option value="' +
          k +
          '">' +
          (i + 1) +
          " · " +
          (expansion[k]?.[1 + Number(english)] ??
            names[i].split("|")[+english]) +
          "</option>",
      )
      .join("") +
    "</select><button>↻</button><button>→</button></div>";
  const select = el.querySelector("select"),
    [close, reset, next] = el.querySelectorAll("button");
  const quick = document.createElement("div");
  quick.className = "quick";
  for (const id of ["swipe", "asteroids"]) {
    const button = document.createElement("button");
    button.textContent = expansion[id][1 + Number(english)];
    button.onclick = () => {
      select.value = id;
      play();
    };
    quick.append(button);
  }
  el.querySelector("section").before(quick);
  select.value = "swipe";
  const play = () => {
    const root = document.createElement("div");
    el.querySelector("section").replaceChildren(root);
    panel(root, select.value, () => {
      root.innerHTML =
        '<h2 class="done">✓ ' + (english ? "Complete" : "Geschafft") + "</h2>";
      next.focus();
    });
  };
  close.onclick = () => el.close();
  el.onclose = () => el.remove();
  reset.onclick = select.onchange = play;
  next.onclick = () => {
    select.selectedIndex = (select.selectedIndex + 1) % catalog.length;
    play();
  };
  document.body.append(el);
  el.showModal();
  play();
}

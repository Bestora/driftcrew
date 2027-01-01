import { objectives } from "./objectives.js";
import { english } from "./lang.js";
import { at } from "./walk.js";
const t = (a, b) => (english ? b : a);
let pinned,
  turn,
  expanded = false,
  current = [];
export function clearGuide() {
  pinned = null;
  expanded = false;
}
export function localAction() {
  const j = current[0];
  return j &&
    (j.action.startsWith("op.fix.") ||
      j.action === "op.part.0" ||
      j.action === "op.aid.0")
    ? j
    : null;
}
export function guideClick(a) {
  if (a === "moreJobs") {
    expanded = !expanded;
    return;
  }
  const step = current.find((j) => j.id === a.slice(5));
  expanded = false;
  if (!step) return;
  pinned =
    step.tone === "info" || step.action === "tab.1" || step.id === "boss"
      ? null
      : step.id;
  return step.action;
}
function line() {
  const row = document.createElement("div");
  row.className = "step";
  row.innerHTML =
    '<span class="marker" aria-hidden="true"></span><div class="stepText"><strong></strong><span></span></div><button class="nextStep"></button>';
  return row;
}
function write(el, text) {
  if (el.textContent !== text) el.textContent = text;
}
function update(row, step) {
  row.dataset.tone = step.tone;
  write(
    row.firstChild,
    step.tone === "danger" ? "!" : step.tone === "warn" ? "◷" : "✦",
  );
  write(row.children[1].firstChild, step.title);
  write(row.children[1].lastChild, step.detail);
  const button = row.lastChild;
  write(button, step.label);
  button.hidden = !step.label;
  button.disabled = !step.action;
  button.dataset.a = "step." + step.id;
}
export function guide(s, p, partName, active, notice) {
  const el = document.querySelector("#guide");
  if (!el) return;
  if (turn !== s.turn) {
    clearGuide();
    turn = s.turn;
  }
  current = objectives(s, p, partName, english);
  const room = at(s, p);
  if (active)
    for (const step of current)
      if (step.action === "use" && step.slot === room) {
        step.label = t("In Arbeit", "In progress");
        step.action = "";
      }
  const focus = current.findIndex((x) => x.id === pinned);
  if (focus < 0) pinned = null;
  if (focus > 0 && current[0].id !== "injured")
    current.unshift(...current.splice(focus, 1));
  if (localAction() && !active && document.querySelector(".roomBar"))
    current[0].label = "E · " + current[0].label;
  if (current.length < 2) expanded = false;
  if (!el.firstChild) {
    el.append(line());
    const more = document.createElement("button");
    more.id = "moreJobs";
    more.dataset.a = "moreJobs";
    more.setAttribute("aria-controls", "jobList");
    const list = document.createElement("div");
    list.id = "jobList";
    el.append(more, list);
  }
  const [main, more, list] = el.children;
  update(main, current[0]);
  more.hidden = current.length < 2;
  more.setAttribute("aria-expanded", String(expanded));
  more.setAttribute(
    "aria-label",
    t("Weitere Aufgaben", "Other tasks") + " " + (current.length - 1),
  );
  write(more, expanded ? "×" : "+" + (current.length - 1));
  list.hidden = !expanded;
  if (expanded) {
    while (list.children.length > current.length - 1) list.lastChild.remove();
    current.slice(1).forEach((job, n) => {
      if (!list.children[n]) list.append(line());
      update(list.children[n], job);
    });
  }
  const info = document.querySelector("#flightNote");
  if (info) {
    info.hidden = !notice;
    write(info, notice);
  }
}
document.addEventListener(
  "click",
  (e) => {
    if (!e.target.closest("#guide")) expanded = false;
  },
  true,
);

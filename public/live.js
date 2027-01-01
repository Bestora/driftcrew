// Keep the live game mounted while a replacement starts offline.
const dev = !!window.dev;
const root = new URL("./", import.meta.url);
const html = document.documentElement.outerHTML;
const style = document.createElement("style");
style.textContent =
  "body{margin:0;background:#090e22;color:white;font:16px system-ui}iframe{position:fixed;inset:0;width:100%;height:100%;border:none}output{position:fixed;bottom:10px;right:12px;padding:8px 14px;background:#1f2944;border-radius:8px;z-index:5;pointer-events:none}output:empty{display:none}";
document.head.append(style);
document.body.innerHTML = "<output>Driftcrew …</output>";
const label = document.querySelector("output");
const message = (de, en) =>
  (localStorage.language || navigator.language.slice(0, 2)) === "de" ? de : en;
let active,
  candidate,
  serial = 0,
  timer,
  checking = false,
  installed;
function update() {
  clearTimeout(timer);
  timer = setTimeout(() => boot(installed), 800);
}
async function load(url) {
  const r = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw Error("HTTP " + r.status);
  return r;
}
async function check() {
  if (checking || candidate) return;
  checking = true;
  try {
    const url = new URL("version.json", root);
    url.searchParams.set("t", Date.now());
    const { version } = await (await load(url)).json();
    if (!/^[a-f0-9]{40}$/.test(version)) throw Error("Invalid build ID");
    if (installed !== version) boot(version);
  } catch (e) {
    console.warn(e);
    if (!active) {
      label.textContent = message(
        "Verbindung wird erneut versucht …",
        "Retrying connection …",
      );
      clearTimeout(timer);
      timer = setTimeout(check, 3000);
    }
  } finally {
    checking = false;
  }
}
async function boot(build) {
  const version = ++serial;
  candidate?.remove();
  const frame = (candidate = document.createElement("iframe"));
  frame.style.opacity = 0;
  frame.style.pointerEvents = "none";
  frame.inert = true;
  frame.title = "Driftcrew";
  frame.allow = "fullscreen; clipboard-write";
  const base = dev ? root : new URL("builds/" + build + "/", root);
  const current = () => version === serial && candidate === frame;
  let timeout;
  function fail(error) {
    if (!current()) return;
    console.error(error);
    clearTimeout(timeout);
    frame.remove();
    candidate = null;
    label.textContent = active
      ? message(
          "Update fehlgeschlagen · Spiel läuft weiter",
          "Update failed · Game still running",
        )
      : message(
          "Start fehlgeschlagen · Neuer Versuch …",
          "Startup failed · Retrying …",
        );
    if (!active) timer = setTimeout(dev ? () => boot() : check, 3000);
  }
  try {
    if (active)
      label.textContent = message("Update lädt …", "Loading update …");
    const source = dev && !active ? html : await (await load(base)).text();
    const transport = dev ? null : await import("./transport.js");
    if (!current()) return;
    frame.srcdoc = source
      .replace(/<script[^>]+src="\.\/boot.js"[^>]*><\/script>/, "")
      .replace("<head>", '<head><base href="' + base.href + '">');
    timeout = setTimeout(() => fail(Error("Game startup timeout")), 15000);
    frame.onload = async () => {
      try {
        if (!current()) return;
        const w = frame.contentWindow;
        if (
          [...w.document.querySelectorAll('link[rel="stylesheet"]')].some(
            (l) => !l.sheet,
          )
        )
          throw Error("Missing stylesheet");
        w.dev = dev;
        w.preview = true;
        w.roomHash = location.hash;
        w.savedGame = active?.contentWindow.gameState?.();
        w.reloadGame = update;
        w.bindRoom = transport?.bindRoom;
        let error;
        w.addEventListener("error", (e) => (error = e.error || e.message));
        const entry = new URL("app.js", base);
        if (dev) entry.searchParams.set("v", Date.now());
        await w.Function("url", "return import(url)")(entry.href);
        await w.document.fonts.ready;
        if (!current()) return;
        if (
          error ||
          !w.gameReady ||
          !w.document.querySelector("#ui")?.childElementCount
        )
          throw error || Error("No game view");
        const old = active;
        clearTimeout(timeout);
        while (
          old?.contentDocument.querySelector(
            ".puzzle,dialog[open],input#nick:focus",
          ) ||
          old?.contentDocument.querySelector("#nick")?.value
        ) {
          if (!current()) return;
          label.textContent = message("Update bereit", "Update ready");
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
        if (!current()) return;
        if (error) throw error;
        w.gameReady(old?.contentWindow.gameState?.());
        old?.contentWindow.retire?.();
        installed = build;
        active = frame;
        candidate = null;
        frame.inert = false;
        frame.style.opacity = 1;
        frame.style.pointerEvents = "auto";
        old?.remove();
        frame.contentWindow.focus();
        label.textContent = "";
      } catch (e) {
        fail(e);
      }
    };
    document.body.append(frame);
  } catch (e) {
    fail(e);
  }
}
window.addEventListener("hashchange", () => location.reload());
if (dev) boot();
else {
  check();
  setInterval(check, 15000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
}

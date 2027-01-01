// Dev-only shell. Keep the active game mounted while a candidate boots offline.
const html = document.documentElement.outerHTML;
const style = document.createElement("style");
style.textContent =
  "body{margin:0;background:#090e22;color:white;font:16px system-ui}iframe{position:fixed;inset:0;width:100%;height:100%;border:none}output{position:fixed;bottom:10px;right:12px;padding:8px 14px;background:#1f2944;border-radius:8px;z-index:5}output:empty{display:none}";
document.head.append(style);
document.body.innerHTML = "<output>Driftcrew …</output>";
const label = document.querySelector("output");
let active,
  candidate,
  serial = 0,
  timer;
function update() {
  clearTimeout(timer);
  timer = setTimeout(() => boot(), 800);
}
async function boot() {
  const version = ++serial;
  candidate?.remove();
  const frame = (candidate = document.createElement("iframe"));
  frame.style.opacity = 0;
  frame.style.pointerEvents = "none";
  frame.allow = "fullscreen; clipboard-write";
  let timeout;
  function fail(error) {
    if (version !== serial || frame === active) return;
    console.error(error);
    clearTimeout(timeout);
    frame.remove();
    label.textContent = active
      ? "Update fehlgeschlagen · Update failed"
      : "Start fehlgeschlagen · Retrying …";
    if (!active) timer = setTimeout(boot, 3000);
  }
  try {
    const source = active
      ? await fetch("/", { cache: "no-store" }).then((r) => r.text())
      : html;
    if (version !== serial) return;
    const previous = active?.contentWindow.gameState?.();
    if (active) label.textContent = "Update …";
    frame.srcdoc = source.replace(
      /<script[^>]+src="\.\/boot.js"[^>]*><\/script>/,
      "",
    );
    document.body.append(frame);
    timeout = setTimeout(() => fail("Game startup timeout"), 12000);
    frame.onload = async () => {
      try {
        if (version !== serial) return;
        const w = frame.contentWindow;
        w.dev = true;
        w.preview = true;
        w.roomHash = location.hash;
        w.savedGame = previous;
        w.reloadGame = update;
        let error;
        w.addEventListener("error", (e) => (error = e.error || e.message));
        await w.Function('return import("/app.js?v=' + Date.now() + '")')();
        await w.document.fonts.ready;
        if (version !== serial || !frame.isConnected) return;
        if (
          error ||
          !w.gameReady ||
          !w.document.querySelector("#ui")?.childElementCount
        )
          throw error || Error("No game view");
        const old = active;
        clearTimeout(timeout);
        const currentPuzzle = old?.contentDocument.querySelector(".puzzle");
        while (
          currentPuzzle?.isConnected ||
          old?.contentDocument.querySelector("dialog[open]") ||
          old?.contentDocument.activeElement?.matches("input#nick")
        ) {
          if (version !== serial) return;
          label.textContent = "Update bereit · Update ready";
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
        if (version !== serial || !frame.isConnected) return;
        w.gameReady(old?.contentWindow.gameState?.());
        old?.contentWindow.retire?.();
        active = frame;
        candidate = null;
        frame.style.opacity = 1;
        frame.style.pointerEvents = "auto";
        old?.remove();
        frame.contentWindow.focus();
        clearTimeout(timeout);
        label.textContent = "";
      } catch (e) {
        fail(e);
      }
    };
  } catch (e) {
    fail(e);
  }
}
window.addEventListener("hashchange", () => location.reload());
boot();

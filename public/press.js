// Some touch browsers suppress click after a long press. Track the actual
// pointer instead and make release, cancellation and lost capture idempotent.
export function press(el, start, finish, move) {
  let active = null;
  function end(e) {
    if (active === null || (e.pointerId != null && active !== e.pointerId))
      return;
    active = null;
    delete el.dataset.holding;
    window.removeEventListener("blur", end);
    finish(e.type === "pointerup", e);
  }
  el.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || active !== null) return;
    active = e.pointerId;
    el.dataset.holding = "";
    el.setPointerCapture(active);
    window.addEventListener("blur", end);
    start(e);
  };
  if (move)
    el.onpointermove = (e) => {
      if (active === e.pointerId) move(e);
    };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = end;
}

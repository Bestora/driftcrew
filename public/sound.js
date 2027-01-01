import { english } from "./lang.js";

// The shell survives hot swaps. Keep its AudioContext and playback position.
const shell = window.reloadGame ? window.parent : window;
const text = (de, en) => (english ? en : de);
const readLevel = (key, fallback) => {
  const saved = Number(localStorage.getItem("drift." + key) ?? fallback);
  return Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : fallback;
};
const mix = (shell.driftMixer ??= {
  music: readLevel("music", 0.42),
  fx: readLevel("fx", 0.72),
  enabled: false,
  phase: "lobby",
});
// Older live sessions already have a mixer.
mix.master ??= readLevel("master", 1);
const cues = {
  click: [0, 0.24, 1.0],
  laser: [1.49, 0.6, 3.2],
  reward: [2.98, 1.44, 1.7],
  hit: [4.49, 0.5, 1.6],
  alert: [5.98, 0.51, 1.6],
  warp: [7.48, 0.55, 0.8],
  shield: [8.98, 1.46, 0.42],
  dock: [10.49, 0.47, 1.25],
};
function cue(key, pitch = 1, delay = 0) {
  const { ctx, samples } = mix;
  if (
    !ctx ||
    !mix.enabled ||
    !samples ||
    ctx.state !== "running" ||
    document.hidden
  )
    return;
  const [offset, duration, level] = cues[key];
  const start = ctx.currentTime + delay;
  const voice = ctx.createBufferSource(),
    gain = ctx.createGain();
  voice.buffer = samples;
  voice.playbackRate.value = pitch;
  voice.connect(gain).connect(mix.effects);
  gain.gain.setValueAtTime(level, start);
  gain.gain.setValueAtTime(level, start + (duration / pitch) * 0.8);
  gain.gain.linearRampToValueAtTime(0, start + duration / pitch);
  voice.start(start, offset, duration);
}
function volumes() {
  if (!mix.ctx) return;
  const at = mix.ctx.currentTime;
  const level =
    mix.phase === "pause" ? 0.19 : mix.phase === "flight" ? 0.68 : 0.46;
  mix.track.gain.setTargetAtTime(
    mix.enabled ? mix.master * mix.music * level : 0,
    at,
    0.1,
  );
  mix.effects.gain.setTargetAtTime(
    mix.enabled ? mix.master * mix.fx : 0,
    at,
    0.025,
  );
}
async function decode(file) {
  const { default: encoded } = await import("./audio/" + file + ".js");
  const raw = atob(encoded);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
  return mix.ctx.decodeAudioData(bytes.buffer);
}
function enable() {
  if (window.preview) return;
  try {
    if (!mix.ctx) {
      const Context = shell.AudioContext || shell.webkitAudioContext;
      const ctx = (mix.ctx = new Context());
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.ratio.value = 8;
      limiter.connect(ctx.destination);
      mix.track = ctx.createGain();
      mix.effects = ctx.createGain();
      mix.track.connect(limiter);
      mix.effects.connect(limiter);
    }
    mix.enabled = true;
    const ctx = mix.ctx;
    ctx.resume().catch(fail);
    volumes();
    if (!mix.loadingFx)
      mix.loadingFx = decode("cues")
        .then((buffer) => {
          mix.samples = buffer;
          cue(mix.phase === "flight" ? "warp" : "click");
        })
        .catch((error) => {
          mix.loadingFx = null;
          fail(error);
        });
    if (!mix.loadingTrack)
      mix.loadingTrack = decode("voyage")
        .then((buffer) => {
          const song = ctx.createBufferSource();
          song.buffer = buffer;
          song.loop = true;
          song.loopEnd = Math.min(40, buffer.duration);
          song.connect(mix.track);
          song.start();
        })
        .catch((error) => {
          mix.loadingTrack = null;
          fail(error);
        });
  } catch (error) {
    fail(error);
  }
  icon();
}
function fail(error) {
  console.warn("Driftcrew audio", error);
  mix.enabled = false;
  volumes();
  icon();
}
function mute() {
  mix.enabled = false;
  volumes();
  icon();
}
function icon() {
  const button = document.querySelector("#audio");
  if (!button) return;
  const title = text("Ton einstellen", "Sound settings");
  button.title = title;
  button.setAttribute("aria-label", title);
  button.setAttribute("aria-pressed", String(mix.enabled));
  button.innerHTML =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="' +
    (mix.enabled ? "M16 8q3 4 0 8M19 5q6 7 0 14" : "M16 9l6 6m0-6-6 6") +
    '"/></svg>';
}
export function audioToggle() {
  if (window.preview) return;
  const opened = document.querySelector("#mixer");
  if (opened) {
    opened.remove();
    return;
  }
  if (!mix.enabled && localStorage.getItem("drift.muted") !== "1") {
    enable();
  }
  const popup = document.createElement("aside");
  popup.id = "mixer";
  popup.setAttribute("aria-label", text("Lautstärke", "Volume"));
  popup.innerHTML =
    '<div class="mixHead"><strong>' +
    text("Lautstärke", "Volume") +
    '</strong><button type="button" aria-label="' +
    text("Schließen", "Close") +
    '">×</button></div>';
  popup.querySelector("button").onclick = () => popup.remove();
  popup.onkeydown = (e) => {
    if (e.key === "Escape") {
      popup.remove();
      document.querySelector("#audio").focus();
    }
    e.stopPropagation();
  };
  for (const [key, label] of [
    ["master", text("Gesamt", "Master")],
    ["music", text("Musik", "Music")],
    ["fx", text("Effekte", "Effects")],
  ]) {
    const row = document.createElement("label");
    const value = document.createElement("b");
    row.append(label, value);
    const range = document.createElement("input");
    Object.assign(range, {
      type: "range",
      min: "0",
      max: "100",
      value: Math.round(mix[key] * 100),
    });
    range.id = "volume-" + key;
    range.setAttribute("aria-label", label);
    function show() {
      value.textContent = range.value + " %";
      range.setAttribute("aria-valuetext", value.textContent);
    }
    show();
    range.oninput = () => {
      show();
      mix[key] = Number(range.value) / 100;
      localStorage.setItem("drift." + key, String(mix[key]));
      volumes();
    };
    if (key === "fx") range.onchange = () => cue("reward");
    row.append(range);
    popup.append(row);
  }
  const toggle = document.createElement("button");
  toggle.className = "wide";
  function update() {
    toggle.textContent = mix.enabled
      ? text("Stummschalten", "Mute")
      : text("Ton einschalten", "Enable sound");
  }
  toggle.onclick = () => {
    localStorage.setItem("drift.muted", mix.enabled ? "1" : "0");
    if (mix.enabled) mute();
    else enable();
    update();
  };
  update();
  popup.append(toggle);
  document.body.append(popup);
}
document.addEventListener(
  "pointerdown",
  (e) => {
    if (!e.target.closest("#audio,#mixer"))
      document.querySelector("#mixer")?.remove();
  },
  true,
);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") document.querySelector("#mixer")?.remove();
});
document.addEventListener(
  "click",
  (e) => {
    if (window.preview || e.target.closest("#audio,#mixer")) return;
    const hash = window.roomHash ?? location.hash;
    const host = window.dev ? hash.startsWith("#host-") : !hash;
    if (
      host &&
      e.target.closest('[data-a="start"],[data-a="pause"]') &&
      localStorage.getItem("drift.muted") !== "1" &&
      !mix.enabled
    )
      enable();
    if (!mix.enabled) return;
    if (mix.ctx?.state === "suspended") mix.ctx.resume().catch(fail);
    if (e.target.closest("button")) cue("click");
  },
  true,
);
icon();
let previous;
export function audioFrame(s, pad) {
  if (window.preview || !s) return;
  if (mix.phase !== s.phase) {
    mix.phase = s.phase;
    volumes();
  }
  const old = previous;
  previous = {
    phase: s.phase,
    hit: s.hit,
    beam: s.run?.beam?.end,
    hazards: s.run?.haz.length,
    broken: s.broken.length,
    event: s.event?.type,
    success: s.outcome?.success,
    credits: s.credits,
    tasks: [...s.tasks],
  };
  if (!mix.enabled || !old) return;
  if (old.phase !== s.phase) {
    if (s.phase === "flight" && old.phase !== "pause") cue("warp");
    if (s.phase === "map") cue("reward");
    if (s.phase === "dock") cue("dock");
    if (s.phase === "win") {
      cue("reward");
      cue("reward", 1.3, 0.42);
    }
    if (s.phase === "lost") {
      cue("hit", 0.65);
      cue("alert", 0.72, 0.24);
    }
    return;
  }
  if (s.phase === "dock" && s.credits < old.credits) cue("dock", 1.4);
  if (s.phase !== "flight") return;
  if (s.run?.beam && old.beam !== s.run.beam.end) cue("laser");
  if (s.run?.haz.length > old.hazards) cue("alert");
  if (s.hit && s.hit !== old.hit) cue("hit");
  if (s.event && old.event == null) cue("alert");
  if (old.broken > s.broken.length || (s.outcome?.success && !old.success))
    cue("reward");
  for (const [k, sound] of [
    "reward",
    "laser",
    "shield",
    "warp",
    "dock",
  ].entries()) {
    if (s.tasks[k] > old.tasks[k]) cue(sound);
  }
}

document.addEventListener("gamecue", (e) => {
  if (e.detail === "laser" || e.detail === "click") cue(e.detail);
});

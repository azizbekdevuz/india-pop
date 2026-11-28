import { CHAPTERS, cues, source } from "../content/cues.js";
import { gold } from "../ui/palette.js";
import {
  $,
  DURATION,
  HEIGHT,
  WIDTH,
  chapters,
  notes,
  overlay,
  reduced,
  stage,
} from "../shared/dom.js";
import {
  cueAudio,
  feedback,
  toggleSound,
  unlockSound,
} from "../audio/controller.js";
import {
  bindVisualControls,
  closeVisual,
  cueVisuals,
  focusBody,
  focusKeyboard,
  focusedVisual,
} from "../ui/visual-focus.js";
import {
  clearDetail,
  detailObject,
  routeDetails,
  refreshInspectTargets,
  registerDetails,
} from "../ui/details.js";
import {
  atlasTooltip,
  chooseState,
  showMapTooltip,
  bindMapExplorer,
  finder,
  updateMapForCue,
} from "../ui/map-explorer.js";
import { ease, interpolate, pct } from "../render/geometry.js";
import { buildWorld } from "../render/world.js";
const firstCues = CHAPTERS.map((_, i) => cues.findIndex((c) => c.ch === i));
const nav = CHAPTERS.map(([_, label], i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chapter";
  button.innerHTML = "<small>" + (i + 1) + "</small>" + label;
  button.addEventListener("click", () => go(firstCues[i], false, "chapter"));
  chapters.append(button);
  return button;
});

async function startPresentation() {
  if (started || starting) return;
  starting = true;
  const button = $("pause");
  button.textContent = "Starting…";
  await unlockSound();
  started = true;
  starting = false;
  button.removeAttribute("data-start");
  for (const control of [...nav, $("replay"), $("notes-button")])
    control.disabled = false;
  previousTime = 0;
  go(0, true);
  feedback("start");
}

let world;
let started = false,
  starting = false;
let current = 0,
  cueTime = 0,
  previousTime = 0,
  paused = false,
  dirty = true,
  wasPaused = false,
  activeMotion = [];
function go(index, replay = false, action) {
  if (index < 0 || index >= cues.length || (!replay && index === current))
    return;
  if (action && started) feedback(action);
  closeVisual({ restore: false, sound: false });
  clearDetail();
  const cue = cues[index];
  current = index;
  cueTime = 0;
  paused = false;
  dirty = true;
  cueAudio.begin(cue.legacyIndex == null ? 0 : cue.legacyIndex + 1);
  if (started) {
    $("pause").textContent = "Pause";
    $("pause").setAttribute("aria-pressed", "false");
  }
  $("presenter").textContent =
    cue.ch == null ? "India population atlas" : CHAPTERS[cue.ch].join("  /  ");
  const article = document.createElement("article");
  article.innerHTML =
    '<div class="heading ' +
    (cue.layout ?? "") +
    '"><p class="eyebrow" data-in="80">' +
    cue.tag +
    '</p><h1 data-in="140">' +
    cue.title +
    "</h1>" +
    (cue.lead ? '<p class="lead" data-in="335">' + cue.lead + "</p>" : "") +
    "</div>" +
    (cue.body?.() ?? "") +
    '<p class="source">' +
    cue.refs.map(source).join(" · ") +
    "</p>";
  overlay.replaceChildren(article);
  registerDetails(article, cue);
  activeMotion = [
    ...article.querySelectorAll(
      "[data-in],[data-count],[data-grow],[data-rise],[data-line],[data-zoom]",
    ),
  ].map((node) => {
    const [type] = ["in", "count", "grow", "rise", "line", "zoom"].filter(
      (name) => node.dataset[name] !== undefined,
    );
    return { node, type, start: Number(node.dataset[type]) };
  });
  world.set(cue.map, replay);
  updateMapForCue(cue.map);
  cueVisuals(article, cue.map);
  nav.forEach((button, i) => {
    if (cue.ch === i) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  $("prev").disabled = index === 0;
  $("next").disabled = !started || index === cues.length - 1;
  $("status").textContent = started
    ? "Cue " + (index + 1) + " / " + cues.length
    : "Ready to present";
  $("progress").style.width = (index / (cues.length - 1)) * 100 + "%";
  $("notes-title").textContent =
    (CHAPTERS[cue.ch]?.[0] ?? "India population atlas") +
    " · " +
    article.querySelector("h1").innerText.replace(/\s+/g, " ");
  $("notes-text").innerHTML =
    "<p>" + cue.notes + "</p><p>" + cue.refs.map(source).join("<br>") + "</p>";
  paint();
}
function paint() {
  const visualTime = !started || reduced.matches ? DURATION : cueTime;
  activeMotion.forEach(({ node, type, start }) => {
    if (type === "count") {
      const p = ease(pct(visualTime, 190, 930));
      node.textContent =
        (p * start).toLocaleString("en-US", {
          minimumFractionDigits: Number(node.dataset.dp),
          maximumFractionDigits: Number(node.dataset.dp),
        }) + node.dataset.tail;
      return;
    }
    const dur =
      type === "in" ? 450 : type === "line" ? 490 : type === "zoom" ? 920 : 650;
    const p = ease(pct(visualTime, start, dur));
    if (type === "in") {
      node.style.opacity = p;
      if (node.namespaceURI !== "http://www.w3.org/2000/svg")
        node.style.transform = "translateY(" + 14 * (1 - p) + "px)";
    } else if (type === "grow" || type === "rise")
      node.style.transform =
        (type === "grow" ? "scaleX(" : "scaleY(") + p + ")";
    else if (type === "line") {
      node.style.strokeDasharray = "1";
      node.style.strokeDashoffset = 1 - p;
      if (p === 1) {
        node.style.strokeDasharray =
          node.getAttribute("stroke") === gold ? "0.007 0.006" : "none";
      }
    } else if (type === "zoom") {
      node.style.opacity = p;
      node.style.transform =
        "translateX(" +
        -90 * (1 - p) +
        "px) scale(" +
        interpolate(0.68, 1, p) +
        ")";
    }
  });
  refreshInspectTargets(overlay, visualTime);
  if (focusedVisual) refreshInspectTargets(focusBody.parentElement, visualTime);
  world.draw(visualTime);
}
function tick(now) {
  const elapsed = previousTime === 0 ? 0 : Math.min(240, now - previousTime);
  previousTime = now;
  if (started && !paused && cueTime < DURATION) {
    cueTime = Math.min(DURATION, cueTime + elapsed);
    if (!reduced.matches) dirty = true;
  }
  if (dirty) {
    paint();
    dirty = false;
  }
  if (started) cueAudio.sync(cueTime, paused);
  requestAnimationFrame(tick);
}
function togglePause(withFeedback = true) {
  if (!started) {
    void startPresentation();
    return;
  }
  paused = !paused;
  if (withFeedback) feedback(paused ? "pause" : "resume");
  cueAudio.sync(cueTime, paused);
  $("pause").textContent = paused ? "Resume" : "Pause";
  $("focus-pause").textContent = paused ? "Resume" : "Pause";
  $("pause").setAttribute("aria-pressed", String(paused));
}
function showNotes() {
  if (notes.open) return;
  wasPaused = paused;
  if (!wasPaused) togglePause(false);
  feedback("notes");
  notes.showModal();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $("warning").textContent =
      "Use the browser’s full-screen shortcut (F11 on Windows).";
  }
}
function resize() {
  stage.style.setProperty(
    "--fit",
    Math.min(innerWidth / WIDTH, innerHeight / HEIGHT),
  );
}

function initializePresentation() {
  world = buildWorld({
    requestRedraw,
    selectRegion: chooseState,
    showRegionTooltip: showMapTooltip,
    hideRegionTooltip: () => {
      atlasTooltip.hidden = true;
    },
    configureRouteLabel: detailObject,
    routeDetails,
  });
  bindMapExplorer();
  bindVisualControls();
  notes.addEventListener("close", () => {
    if (!wasPaused && paused) togglePause(false);
    feedback("closeNotes");
  });

  document.addEventListener("fullscreenchange", () => {
    $("fullscreen").textContent = document.fullscreenElement
      ? "Exit full screen"
      : "Full screen";
    if (started) feedback(document.fullscreenElement ? "fullscreen" : "shrink");
  });
  $("prev").onclick = () => go(current - 1, false, "previous");
  $("next").onclick = () => go(current + 1, false, "next");
  $("pause").onclick = () => togglePause();
  $("replay").onclick = () => go(current, true, "replay");
  $("notes-button").onclick = showNotes;
  $("fullscreen").onclick = fullscreen;
  $("sound").onclick = toggleSound;
  document.addEventListener("visibilitychange", () => {
    previousTime = 0;
    if (document.hidden) cueAudio.silence();
    else if (started) cueAudio.sync(cueTime, paused);
  });
  reduced.addEventListener("change", () => {
    dirty = true;
  });
  document.addEventListener("keydown", (event) => {
    if (
      notes.open ||
      finder.open ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      event.target.closest?.("select")
    )
      return;
    if (focusKeyboard(event)) return;
    const key = event.code;
    if (key === "Escape") {
      clearDetail({ restore: true });
      atlasTooltip.hidden = true;
      world.preview(null);
      return;
    }
    if (key === "Space" && event.target.closest?.("[data-inspect]")) return;
    if (
      key === "Space" &&
      event.target.closest?.("button") &&
      event.target !== $("pause")
    )
      return;
    if (!started && !["Space", "KeyM", "KeyF"].includes(key)) return;
    const digits = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5"];
    const commands = {
      ArrowRight: () => go(current + 1, false, "next"),
      ArrowLeft: () => go(current - 1, false, "previous"),
      Space: togglePause,
      KeyR: () => go(current, true, "replay"),
      KeyF: fullscreen,
      KeyN: showNotes,
      KeyM: toggleSound,
      Home: () => go(0, false, "chapter"),
      End: () => go(cues.length - 1, false, "chapter"),
    };
    const action =
      commands[key] ??
      (digits.includes(key)
        ? () => go(firstCues[digits.indexOf(key)], false, "chapter")
        : null);
    if (action) {
      event.preventDefault();
      action();
    }
  });
  addEventListener("resize", resize);
  resize();
  go(0, true);
  for (const control of [...nav, $("replay"), $("notes-button")])
    control.disabled = true;
  requestAnimationFrame(tick);
}
function requestRedraw() {
  dirty = true;
}
function restartClock() {
  previousTime = 0;
}
export {
  cueTime,
  current,
  initializePresentation,
  paused,
  requestRedraw,
  started,
  togglePause,
  world,
};

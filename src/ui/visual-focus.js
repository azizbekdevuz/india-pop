import { globeMode } from "../render/geometry.js";
import { $, WIDTH, stage } from "../shared/dom.js";
import { atlasTooltip, mapElement, pointerPoint } from "./map-explorer.js";
import {
  current,
  paused,
  requestRedraw,
  started,
  togglePause,
  world,
} from "../presentation/controller.js";
import { feedback } from "../audio/controller.js";
import { clearDetail, pinnedDetail } from "./details.js";
import { cues } from "../content/cues.js";
const focusLayer = $("focus-view");
const focusBody = $("focus-body");
const focusBar = $("visual-controls");
const focusClose = $("focus-close");
let focusedVisual = null;
let drag = null;
let ignoreMapClick = false;

function supportsOrbit(mode) {
  return mode !== "team";
}

function cueVisuals(article, mode) {
  focusBar.replaceChildren();
  if (supportsOrbit(mode)) addControl(null, globeMode(mode) ? "Globe" : "Map");
  for (const [selector, label] of [
    [
      ".plot",
      article.querySelector('svg[aria-label*="pyramid"]') ? "Pyramid" : "Chart",
    ],
    [".bars", "Bar chart"],
    [".formula", "Calculation"],
    [".delhi-photo", "Delhi inset"],
    [".mapbody", "Figures"],
    [".chartside", "Key figures"],
    [".legend", "Legend"],
    [".team-roster", "Team roster"],
  ]) {
    for (const element of article.querySelectorAll(selector)) {
      if (selector === ".mapbody" && !element.querySelector(".metric"))
        continue;
      if (selector === ".chartside" && !element.querySelector(".metric, h2"))
        continue;
      addControl(element, label);
    }
  }
  if (supportsOrbit(mode)) {
    const reset = document.createElement("button");
    reset.type = "button";
    reset.textContent = "Reset 3D view";
    reset.title = "Restore the original map or globe orientation";
    reset.addEventListener("click", resetView);
    focusBar.append(reset);
  }
  mapElement.classList.toggle("interactive", supportsOrbit(mode));
  mapElement.tabIndex = supportsOrbit(mode) ? 0 : -1;
  mapElement.setAttribute("role", supportsOrbit(mode) ? "group" : "img");
  mapElement.setAttribute(
    "aria-label",
    "3D " +
      (globeMode(mode) ? "globe" : "map") +
      ". Use arrow keys to rotate, Shift and arrows to move, or 0 to reset.",
  );
  focusBar.hidden = !started;
  function addControl(node, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "⤢ " + label;
    button.setAttribute("aria-label", "Maximize " + label.toLowerCase());
    button.addEventListener("click", () =>
      maximizeVisual({ node, label, button, mode }),
    );
    focusBar.append(button);
  }
}

function resetView() {
  world.resetOrbit();
  feedback("state");
}

function maximizeVisual(control) {
  if (focusedVisual) return;
  clearDetail();
  atlasTooltip.hidden = true;
  focusedVisual = { ...control };
  $("focus-title").textContent =
    cues[current].title.replace(/<br>/g, " ") + " · " + control.label;
  focusLayer.hidden = false;
  const keep = new Set([focusLayer, $("object-detail"), atlasTooltip]);
  if (control.node) {
    const node = control.node;
    const style = node.getAttribute("style");
    const anchor = document.createComment("Original visual position");
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    const scale = Math.min(
      1360 / Math.max(width, 1),
      650 / Math.max(height, 1),
      3.1,
    );
    const anchorWidth = Math.min(1360, width * scale);
    const anchorHeight = Math.min(650, height * scale);
    node.before(anchor);
    focusBody.append(node);
    node.classList.add("enlarged-visual");
    node.style.setProperty("--enlarged-width", width + "px");
    node.style.setProperty("--enlarged-scale", scale);
    focusBody.style.width = anchorWidth + "px";
    focusBody.style.height = anchorHeight + "px";
    Object.assign(focusedVisual, { anchor, style });
  } else {
    for (const id of ["scene", "labels", "map-targets", "inspect"])
      keep.add($(id));
    stage.classList.add("focus-map");
    world.setFocus(true);
    // All DOM overlays stay projected against the live scene.
    $("focus-orbit").hidden = false;
    const legend = $("overlay").querySelector(".legend");
    if (legend) {
      const legendAnchor = document.createComment(
        "Original map legend position",
      );
      legend.before(legendAnchor);
      $("focus-map-key").append(legend);
      focusedVisual.legend = { node: legend, anchor: legendAnchor };
    }
  }
  for (const child of stage.children) {
    if (!keep.has(child) && !child.inert) {
      child.inert = true;
      (focusedVisual.inert ??= []).push(child);
    }
  }
  requestRedraw();
  $("focus-pause").textContent = paused ? "Resume" : "Pause";
  focusClose.focus({ preventScroll: true });
  feedback("fullscreen");
}

function closeVisual({ restore = true, sound = true } = {}) {
  if (!focusedVisual) return;
  clearDetail();
  const visual = focusedVisual;
  focusedVisual = null;
  if (visual.node) {
    visual.node.classList.remove("enlarged-visual");
    if (visual.style == null) visual.node.removeAttribute("style");
    else visual.node.setAttribute("style", visual.style);
    visual.anchor.replaceWith(visual.node);
  }
  if (visual.legend) visual.legend.anchor.replaceWith(visual.legend.node);
  visual.inert?.forEach((child) => (child.inert = false));
  stage.classList.remove("focus-map");
  world.setFocus(false);
  focusBody.replaceChildren();
  focusBody.removeAttribute("style");
  focusLayer.hidden = true;
  $("focus-orbit").hidden = true;
  $("focus-pan").setAttribute("aria-pressed", "false");
  atlasTooltip.hidden = true;
  requestRedraw();
  if (restore && visual.button.isConnected)
    visual.button.focus({ preventScroll: true });
  if (sound) feedback("shrink");
}

function focusKeyboard(event) {
  if (!focusedVisual) return false;
  if (event.key === "Escape") {
    if (pinnedDetail) clearDetail({ restore: true });
    else closeVisual();
    event.preventDefault();
    return true;
  }
  if (event.code === "KeyM" || event.code === "KeyF") return false;
  if (event.key === "Tab") {
    const selectors = 'button:not([disabled]), a[href], [tabindex="0"]';
    const root = focusedVisual.node
      ? [focusLayer, $("object-detail")]
      : [
          focusLayer,
          mapElement,
          $("labels"),
          $("map-targets"),
          $("inspect"),
          $("object-detail"),
        ];
    const candidates = [
      ...new Set(
        root.flatMap((node) => [
          ...(node.matches(selectors) ? [node] : []),
          ...node.querySelectorAll(selectors),
        ]),
      ),
    ].filter(
      (node) =>
        node.getClientRects().length &&
        node.tabIndex >= 0 &&
        !node.closest('[hidden],[inert],[aria-hidden="true"]'),
    );
    const index = candidates.indexOf(document.activeElement);
    if (
      candidates.length &&
      (index < 0 ||
        (!event.shiftKey && index === candidates.length - 1) ||
        (event.shiftKey && index === 0))
    ) {
      event.preventDefault();
      candidates[event.shiftKey ? candidates.length - 1 : 0].focus();
    }
    return true;
  }
  return true;
}

function bindVisualControls() {
  focusClose.onclick = () => closeVisual();
  $("focus-pause").onclick = () => togglePause();
  $("focus-reset").onclick = resetView;
  $("focus-pan").onclick = () => {
    const button = $("focus-pan");
    button.setAttribute(
      "aria-pressed",
      String(button.getAttribute("aria-pressed") !== "true"),
    );
  };

  mapElement.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.button !== 2) return;
    ignoreMapClick = false;
    if (
      !supportsOrbit(cues[current].map) ||
      !world.hitView(...pointerPoint(event))
    )
      return;
    drag = {
      id: event.pointerId,
      originX: event.clientX,
      originY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      moved: false,
      pan:
        event.button === 2 ||
        event.shiftKey ||
        (focusedVisual &&
          !focusedVisual.node &&
          $("focus-pan").getAttribute("aria-pressed") === "true"),
    };
  });
  mapElement.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    if (
      !drag.moved &&
      Math.hypot(event.clientX - drag.originX, event.clientY - drag.originY) < 5
    )
      return;
    if (!drag.moved) {
      drag.moved = true;
      mapElement.setPointerCapture(event.pointerId);
      mapElement.classList.add("is-dragging");
      atlasTooltip.hidden = true;
      world.preview(null);
    }
    const ratio = WIDTH / stage.getBoundingClientRect().width;
    world.orbit(
      (event.clientX - drag.x) * ratio,
      (event.clientY - drag.y) * ratio,
      drag.pan || event.shiftKey,
    );
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    if (drag.moved) ignoreMapClick = true;
    drag = null;
    mapElement.classList.remove("is-dragging");
  }
  mapElement.addEventListener("pointerup", endDrag);
  mapElement.addEventListener("pointercancel", endDrag);
  mapElement.addEventListener("lostpointercapture", endDrag);
  mapElement.addEventListener("contextmenu", (event) => {
    if (world.hitView(...pointerPoint(event))) event.preventDefault();
  });
  mapElement.addEventListener("keydown", (event) => {
    if (!focusedVisual && !mapElement.matches(":focus-visible")) return;
    const deltas = {
      ArrowLeft: [-26, 0],
      ArrowRight: [26, 0],
      ArrowUp: [0, -26],
      ArrowDown: [0, 26],
    };
    if (event.key === "0") resetView();
    else if (deltas[event.key])
      world.orbit(...deltas[event.key], event.shiftKey);
    else return;
    event.preventDefault();
    event.stopPropagation();
  });
}
function consumeMapClick() {
  const suppressed = ignoreMapClick;
  ignoreMapClick = false;
  return suppressed;
}
export {
  bindVisualControls,
  closeVisual,
  consumeMapClick,
  cueVisuals,
  drag,
  focusBody,
  focusKeyboard,
  focusedVisual,
};

import { $, HEIGHT, WIDTH, stage } from "../shared/dom.js";
import { DATA } from "../content/data.js";
import {
  mapValue,
  conceptMode,
  globeMode,
  interactionModes,
} from "../render/geometry.js";
import { cues } from "../content/cues.js";
import {
  current,
  paused,
  requestRedraw,
  togglePause,
  world,
} from "../presentation/controller.js";
import {
  clearDetail,
  mapConcept,
  routeDetails,
  toggleDetail,
} from "./details.js";
import { feedback } from "../audio/controller.js";
import { consumeMapClick, drag } from "./visual-focus.js";
const finder = $("map-finder"),
  findInput = $("state-query"),
  stateList = $("state-results");
const atlasLayer = $("map-targets"),
  mapElement = $("scene"),
  mapHint = $("map-hint");
const atlasTooltip = $("map-tooltip");
const mapDetail = $("map-detail");
const sortedStates = [...DATA.states].sort((a, b) =>
  a.name.localeCompare(b.name),
);
let exploredState = null,
  restoreMapPause = false;

function stateReading(state, mode) {
  const value = mapValue(state, mode);
  if (value == null) return "2011 figures use different boundaries";
  const format = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: mode === "total" ? 2 : 1,
  });
  return (
    format.format(value) +
    (mode === "density"
      ? " people/km²"
      : mode === "total"
        ? " million"
        : "% " + mode)
  );
}

function showReading(mode) {
  const active = interactionModes.has(mode);
  $("inspect").hidden = !active;
  atlasLayer.hidden = !active;
  mapElement.classList.toggle(
    "interactive",
    active || conceptMode(mode) || globeMode(mode),
  );
  atlasTooltip.hidden = true;
  mapDetail.hidden = !active || !exploredState;
  mapHint.textContent = exploredState
    ? "Select another area to compare"
    : "Click or tap an area on the map";
  if (active && exploredState) {
    $("map-state-name").textContent = exploredState.name;
    $("map-state-value").textContent = stateReading(exploredState, mode);
  }
}

function chooseState(state) {
  const mode = cues[current].map;
  if (!state || !interactionModes.has(mode)) return;
  clearDetail();
  exploredState = state;
  world.select(state);
  showReading(mode);
  feedback("state");
  requestRedraw();
}

function clearReading() {
  exploredState = null;
  world.select(null);
  showReading(cues[current].map);
  requestRedraw();
  $("map-find").focus({ preventScroll: true });
}

function showMapTooltip(state, x, y) {
  if (!state) {
    atlasTooltip.hidden = true;
    return;
  }
  atlasTooltip.textContent = state.name;
  atlasTooltip.hidden = false;
  atlasTooltip.style.left = Math.min(WIDTH - 70, x + 15) + "px";
  atlasTooltip.style.top = Math.min(HEIGHT - 130, y + 17) + "px";
  atlasTooltip.classList.toggle("align-right", x > WIDTH - 285);
}

function pointerPoint(event) {
  const rect = stage.getBoundingClientRect();
  return [
    ((event.clientX - rect.left) * WIDTH) / rect.width,
    ((event.clientY - rect.top) * HEIGHT) / rect.height,
  ];
}

function updateMapForCue(mode) {
  if (!interactionModes.has(mode) && mode !== "delhi") exploredState = null;
  if (exploredState && interactionModes.has(mode)) world.select(exploredState);
  showReading(mode);
}
let hoverFrame = 0,
  lastMapPointer;
function filterStates() {
  const query = findInput.value.trim().toLowerCase();
  let matches = 0;
  for (const button of stateList.children) {
    button.hidden = !button.textContent.toLowerCase().includes(query);
    if (!button.hidden) matches++;
  }
  $("map-results-status").textContent = matches
    ? matches + " matching regions"
    : "No matching regions";
}

function bindMapExplorer() {
  mapElement.addEventListener("click", (event) => {
    if (consumeMapClick()) return;
    const mode = cues[current].map;
    if (globeMode(mode)) {
      const route = world.pickRoute(...pointerPoint(event));
      if (route)
        toggleDetail({
          route,
          title: routeDetails[route][0],
          text: routeDetails[route][1],
          left: true,
        });
      return;
    }
    const state = world.pick(...pointerPoint(event));
    if (interactionModes.has(mode)) chooseState(state);
    else if (conceptMode(mode) && state) {
      const object = mapConcept(mode, state);
      if (object) toggleDetail(object);
    }
  });
  mapElement.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || drag?.moved) return;
    lastMapPointer = pointerPoint(event);
    if (hoverFrame) return;
    hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;
      if (!lastMapPointer || drag?.moved) return;
      const mode = cues[current].map;
      const route = globeMode(mode) ? world.pickRoute(...lastMapPointer) : null;
      const state = globeMode(mode) ? null : world.pick(...lastMapPointer);
      const name =
        route ??
        (state && (interactionModes.has(mode) || mapConcept(mode, state))
          ? state.name
          : null);
      mapElement.classList.toggle("over-region", !!name);
      world.preview(name);
      showMapTooltip(name ? { name } : null, ...lastMapPointer);
      atlasTooltip.classList.toggle("no-hover", !interactionModes.has(mode));
    });
  });
  mapElement.addEventListener("pointerleave", () => {
    lastMapPointer = null;
    setTimeout(() => {
      if (!lastMapPointer && !atlasTooltip.matches(":hover")) {
        atlasTooltip.hidden = true;
        world.preview(null);
        mapElement.classList.remove("over-region");
      }
    }, 160);
  });
  atlasTooltip.addEventListener("pointerleave", () => {
    if (!lastMapPointer) {
      atlasTooltip.hidden = true;
      world.preview(null);
    }
  });

  for (const state of sortedStates) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = state.name;
    button.addEventListener("click", () => {
      chooseState(state);
      finder.close();
    });
    stateList.append(button);
  }
  $("map-find").onclick = () => {
    restoreMapPause = !paused;
    if (restoreMapPause) togglePause(false);
    findInput.value = "";
    filterStates();
    finder.showModal();
    findInput.focus();
    feedback("notes");
  };
  $("map-clear").onclick = clearReading;
  findInput.addEventListener("input", filterStates);
  findInput.addEventListener("keydown", (event) => {
    if (!["Enter", "ArrowDown"].includes(event.key)) return;
    const first = stateList.querySelector("button:not([hidden])");
    if (!first) return;
    event.preventDefault();
    if (event.key === "Enter") first.click();
    else first.focus();
  });
  finder.addEventListener("close", () => {
    if (restoreMapPause && paused) togglePause(false);
  });
}
export {
  atlasLayer,
  atlasTooltip,
  bindMapExplorer,
  chooseState,
  finder,
  mapElement,
  pointerPoint,
  showMapTooltip,
  updateMapForCue,
};

import { palettes } from "../ui/palette.js";
function interpolate(a, b, p) {
  return a + (b - a) * p;
}
function pct(t, start, duration) {
  return Math.max(0, Math.min(1, (t - start) / duration));
}
function ease(p) {
  return 1 - Math.pow(1 - p, 3);
}
function point(lon, lat) {
  return [(lon - 82) * 0.255, (lat - 22) * 0.295];
}
const display = {
  team: [5.9, 0.05, 1.48, -0.51, 0.22, -0.4, -0.08],
  opening: [5.9, 0.05, 1.48, -0.51, 0.22, -0.4, -0.08],
  base: [5.2, -0.09, 1.46, -0.3, 0.13, -0.14, 0.02],
  density: [5.45, 0.1, 1.41, -0.13, 0.04, 0.01, 0.04],
  total: [5.25, 0.23, 1.39, -0.4, 0.04, -0.1, 0.14],
  delhi: [4.26, -3.32, 2.05, -0.09, 0.08, 0.01, 0.02],
  rural: [5.45, 0.09, 1.42, -0.17, 0.02, -0.028, 0.02],
  urban: [5.45, 0.09, 1.42, -0.17, 0.02, -0.028, 0.02],
  states: [5.23, 0.05, 1.47, -0.2, 0.08, -0.09, 0.02],
  mini: [13.25, -4.55, 0.21, -0.39, 0.18, -0.18, 0.02],
  outbound: [14.0, -5.48, 0.12, -0.39, 0.18, -0.18, 0.02],
  inbound: [14.0, -5.48, 0.12, -0.39, 0.18, -0.18, 0.02],
  closing: [6, 0.02, 1.53, -0.51, 0.26, 0.19, 0.09],
};
const modes = ["density", "total", "urban", "rural"];
function mapValue(state, mode) {
  if (mode === "rural") return 100 - state.urban;
  return state[mode];
}
function mapStyle(state, mode) {
  if (modes.includes(mode)) {
    const value = mapValue(state, mode);
    if (value == null) return { color: "#547087", depth: 0.08, rank: 0 };
    const thresholds =
      mode === "density"
        ? [150, 350, 600, 1000]
        : mode === "total"
          ? [10, 40, 80, 120]
          : [20, 40, 60, 80];
    const rank = thresholds.filter((mark) => value >= mark).length;
    const depth =
      mode === "total" ? 0.1 + Math.sqrt(value / 242.859) * 0.61 : 0.12;
    return { color: palettes[mode][rank], depth, rank };
  }
  const stateColors = {
    Bihar: "#8df2dc",
    Kerala: "#ffa2a0",
    Delhi: "#ffd185",
  };
  const color =
    mode === "states"
      ? stateColors[state.name]
      : mode === "delhi" && state.name === "Delhi"
        ? "#ffd185"
        : null;
  return { color: color ?? "#509bb3", depth: color ? 0.42 : 0.19, rank: 0 };
}
function markers(mode) {
  const make = (name, lon, lat, left = false) => ({
    name,
    xy: point(lon, lat),
    left,
    pin: true,
  });
  if (mode === "states")
    return [make("Bihar", 85.81, 25.69), make("Kerala", 76.52, 10.37, true)];
  if (mode === "delhi") return [make("Delhi", 77.09, 28.69, true)];
  if (mode === "total")
    return [
      make("Uttar Pradesh", 81, 26.72, true),
      make("Bihar", 85.81, 25.69),
      make("Maharashtra", 75.46, 19.47, true),
    ];
  if (mode === "density")
    return [
      make("Bihar", 85.81, 25.69, true),
      make("West Bengal", 87.73, 23.05),
      make("Arunachal Pradesh", 94.47, 28.4),
    ];
  if (mode === "rural")
    return [make("Bihar", 85.81, 25.69), make("Rajasthan", 73.85, 26.75, true)];
  if (mode === "urban")
    return [
      make("Delhi", 77.08, 28.69, true),
      make("Kerala", 76.52, 10.37, true),
      make("Tamil Nadu", 78.27, 11.02),
    ];
  return [];
}
function makeGlobeXYZ(lon, lat, r) {
  const l = THREE.MathUtils.degToRad(lon),
    p = THREE.MathUtils.degToRad(lat);
  return new THREE.Vector3(
    r * Math.cos(p) * Math.cos(l),
    r * Math.sin(p),
    -r * Math.cos(p) * Math.sin(l),
  );
}
const interactionModes = new Set(["density", "total", "rural", "urban"]);
const conceptMode = (mode) =>
  ["opening", "closing", "base", "delhi", "states"].includes(mode);
const globeMode = (mode) => mode === "outbound" || mode === "inbound";

export {
  conceptMode,
  globeMode,
  interactionModes,
  display,
  ease,
  interpolate,
  makeGlobeXYZ,
  mapStyle,
  mapValue,
  markers,
  modes,
  pct,
};

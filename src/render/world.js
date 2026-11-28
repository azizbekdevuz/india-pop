import { $, HEIGHT, WIDTH, labelBox } from "../shared/dom.js";
import { softwareRenderer } from "./software.js";
import { DATA } from "../content/data.js";
import {
  display,
  conceptMode,
  globeMode,
  interactionModes,
  ease,
  interpolate,
  makeGlobeXYZ,
  mapStyle,
  mapValue,
  markers,
  modes,
  pct,
} from "./geometry.js";
function buildWorld({
  requestRedraw,
  selectRegion,
  showRegionTooltip,
  hideRegionTooltip,
  configureRouteLabel,
  routeDetails,
}) {
  const atlasLayer = $("map-targets");
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, WIDTH / HEIGHT, 0.1, 110);
  camera.position.set(0, 0, 24.7);
  camera.updateMatrixWorld(true);
  let renderer, software;
  try {
    if (!window.WebGLRenderingContext && !window.WebGL2RenderingContext)
      throw Error("WebGL unavailable");
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(WIDTH, HEIGHT);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    $("scene").append(renderer.domElement);
  } catch {
    software = softwareRenderer($("scene"), camera);
  }
  function loseContext(event) {
    event.preventDefault();
    renderer.domElement.remove();
    renderer = null;
    software = softwareRenderer($("scene"), camera);
    if (earthImage.complete) software.capture(earthImage);
    requestRedraw();
  }
  renderer?.domElement.addEventListener("webglcontextlost", loseContext);
  const rim = new THREE.DirectionalLight(0xaadcff, 2.2);
  rim.position.set(-5, 8, 8);
  scene.add(rim, new THREE.AmbientLight(0xd6e6ff, 1.55));
  const back = new THREE.DirectionalLight(0x61dedb, 0.55);
  back.position.set(4, -8, 4);
  scene.add(back);
  const india = new THREE.Group();
  scene.add(india);
  const entries = DATA.states.map((state) => {
    const group = new THREE.Group();
    const top = new THREE.MeshLambertMaterial({
      color: 0x509bb3,
      emissive: 0x102a38,
      emissiveIntensity: 0.15,
    });
    const side = new THREE.MeshLambertMaterial({ color: 0x285c7b });
    const border = new THREE.LineBasicMaterial({
      color: 0xb2f0f5,
      transparent: true,
      opacity: 0.66,
    });
    state.polys.forEach((polygon) => {
      const [ring, ...holes] = polygon;
      const draw = (container, coords) => {
        coords.forEach(([x, y], i) =>
          i ? container.lineTo(x, y) : container.moveTo(x, y),
        );
        container.closePath();
      };
      const shape = new THREE.Shape();
      draw(shape, ring);
      holes.forEach((hole) => {
        const path = new THREE.Path();
        draw(path, hole);
        shape.holes.push(path);
      });
      group.add(
        new THREE.Mesh(
          new THREE.ExtrudeGeometry(shape, {
            depth: 1,
            bevelEnabled: false,
            curveSegments: 1,
          }),
          [top, side],
        ),
      );
      const pathPoints = ring.map(([x, y]) => new THREE.Vector3(x, y, 1.006));
      group.add(
        new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(pathPoints),
          border,
        ),
      );
    });
    group.scale.z = 0.15;
    india.add(group);
    return {
      state,
      group,
      top,
      side,
      border,
      rank: 0,
      targetDepth: 0.15,
      targetColor: top.color.clone(),
      fromDepth: 0.15,
      fromColor: top.color.clone(),
    };
  });
  const meshes = entries.flatMap((entry) =>
    entry.group.children
      .filter((child) => child.isMesh)
      .map((mesh) => {
        mesh.userData.state = entry.state;
        return mesh;
      }),
  );
  const raycaster = new THREE.Raycaster();
  const rayPoint = new THREE.Vector2();
  const highlight = new THREE.Color("#e1fefe");
  const markerOffsets = new Map([
    ["Chandigarh", [-24, -19]],
    ["Delhi", [15, -7]],
    ["Dadra and Nagar Haveli and Daman and Diu", [-27, -6]],
    ["Goa", [-25, 8]],
    ["Puducherry", [27, 4]],
    ["Lakshadweep", [-16, 10]],
    ["Andaman and Nicobar Islands", [20, -3]],
    ["Sikkim", [0, -22]],
  ]);
  const tinyMarkers = entries
    .filter(({ state }) => markerOffsets.has(state.name))
    .map((entry) => {
      const dot = document.createElement("button");
      const line = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "line",
      );
      dot.type = "button";
      dot.setAttribute("aria-label", entry.state.name);
      dot.addEventListener("click", () => selectRegion(entry.state));
      dot.addEventListener("pointerenter", () => {
        showRegionTooltip(
          entry.state,
          Number.parseFloat(dot.style.left),
          Number.parseFloat(dot.style.top),
        );
      });
      dot.addEventListener("pointerleave", () => {
        hideRegionTooltip();
      });
      atlasLayer.append(dot);
      $("map-leaders").append(line);
      return { entry, dot, line };
    });
  function anchor(state) {
    // Choose an interior point of the largest component, including scattered islands.
    let largest = null,
      biggest = 0;
    for (const polygon of state.polys) {
      const ring = polygon[0];
      const area = Math.abs(
        ring.reduce((sum, p, i) => {
          const q = ring[(i + 1) % ring.length];
          return sum + p[0] * q[1] - q[0] * p[1];
        }, 0),
      );
      if (area > biggest) {
        largest = polygon;
        biggest = area;
      }
    }
    if (!largest) return state.xy;
    const ys = largest[0].map((p) => p[1]),
      lo = Math.min(...ys),
      hi = Math.max(...ys);
    let best = state.xy,
      widest = 0;
    for (let i = 1; i < 12; i++) {
      const y = lo + ((hi - lo) * i) / 12;
      const edges = largest
        .flatMap((ring) =>
          ring.flatMap(([x1, y1], j) => {
            const [x2, y2] = ring[(j + 1) % ring.length];
            return y1 > y !== y2 > y
              ? [x1 + ((y - y1) * (x2 - x1)) / (y2 - y1)]
              : [];
          }),
        )
        .sort((a, b) => a - b);
      for (let j = 0; j + 1 < edges.length; j += 2) {
        const width = edges[j + 1] - edges[j];
        if (width > widest) {
          widest = width;
          best = [edges[j] + width / 2, y];
        }
      }
    }
    return best;
  }
  const byState = new Map(entries.map((entry) => [entry.state.name, entry]));
  const anchors = new Map(
    entries.map(({ state }) => [state.name, anchor(state)]),
  );
  function pick(x, y) {
    if (!interactionModes.has(mode) && !conceptMode(mode)) return null;
    rayPoint.set((x / WIDTH) * 2 - 1, 1 - (y / HEIGHT) * 2);
    raycaster.setFromCamera(rayPoint, camera);
    return (
      raycaster.intersectObjects(meshes, false)[0]?.object.userData.state ??
      null
    );
  }
  function drawTargets(t) {
    if (!interactionModes.has(mode)) return;
    for (const { entry, dot, line } of tinyMarkers) {
      const v = new THREE.Vector3(...anchors.get(entry.state.name), 1.018)
        .applyMatrix4(entry.group.matrixWorld)
        .project(camera);
      const x = ((v.x + 1) * WIDTH) / 2,
        y = ((1 - v.y) * HEIGHT) / 2;
      const [dx, dy] = markerOffsets.get(entry.state.name),
        px = x + dx,
        py = y + dy;
      const hidden =
        t < 700 || px < 24 || px > WIDTH - 24 || py < 105 || py > 780;
      dot.hidden = hidden;
      dot.style.left = px + "px";
      dot.style.top = py + "px";
      dot.setAttribute("aria-pressed", String(selected === entry.state));
      line.setAttribute("x1", x);
      line.setAttribute("y1", y);
      line.setAttribute("x2", px);
      line.setAttribute("y2", py);
      line.style.display = hidden ? "none" : "";
    }
  }
  const halo = new THREE.Group();
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x9ee8ff,
    transparent: true,
    opacity: 0.43,
    side: THREE.DoubleSide,
  });
  const haloDark = new THREE.MeshBasicMaterial({
    color: 0x0c304e,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const disk = new THREE.Mesh(new THREE.CircleGeometry(5.66, 100), haloDark);
  halo.add(
    disk,
    new THREE.Mesh(new THREE.RingGeometry(5.65, 5.67, 100), haloMat),
    new THREE.Mesh(new THREE.RingGeometry(5.85, 5.859, 100), haloMat),
  );
  halo.position.z = -0.16;
  india.add(halo);
  const globe = new THREE.Group();
  scene.add(globe);
  const globeTexture = new THREE.Texture();
  globeTexture.colorSpace = THREE.SRGBColorSpace;
  const earthImage = new Image();
  earthImage.onload = () => {
    globeTexture.image = earthImage;
    globeTexture.needsUpdate = true;
    software?.capture(earthImage);
    requestRedraw();
  };
  earthImage.src = DATA.earth;
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(4.7, 72, 42),
    new THREE.MeshLambertMaterial({ map: globeTexture, color: 0xdce9f3 }),
  );
  globe.add(planet);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.79, 4.82, 130),
    new THREE.MeshBasicMaterial({
      color: 0x98e7ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.47,
    }),
  );
  ring.position.set(0, 0, -0.06);
  scene.add(ring);
  const routes = [
    makeRoute("United States", 78.8, 22.3, -77.5, 37.5, "#8df8ea", false, 0.95),
    makeRoute("Saudi Arabia", 78.8, 22.3, 45.2, 24, "#aadeff", false, 0.58),
    makeRoute("Bangladesh", 90.4, 24.1, 78.8, 22.3, "#ffd185", true, 0.48),
  ];
  function makeRoute(name, l1, p1, l2, p2, color, inbound, lift) {
    const start = makeGlobeXYZ(l1, p1, 1),
      finish = makeGlobeXYZ(l2, p2, 1);
    const angle = start.angleTo(finish);
    const path = [];
    for (let i = 0; i <= 64; i++) {
      const u = i / 64;
      const a = Math.sin((1 - u) * angle) / Math.sin(angle);
      const b = Math.sin(u * angle) / Math.sin(angle);
      path.push(
        start
          .clone()
          .multiplyScalar(a)
          .addScaledVector(finish, b)
          .multiplyScalar(4.73 + Math.sin(Math.PI * u) * lift),
      );
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(path);
    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({ color }),
    );
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.095, 0.23, 12),
      new THREE.MeshBasicMaterial({ color }),
    );
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.079, 12, 8),
      new THREE.MeshBasicMaterial({ color }),
    );
    const arrow = path.at(-1).clone().sub(path.at(-4)).normalize();
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arrow);
    tip.position.copy(path.at(-1)).addScaledVector(arrow, -0.08);
    const tag = makeGlobeXYZ(inbound ? l1 : l2, inbound ? p1 : p2, 4.81);
    globe.add(line, tip, glow);
    return {
      name,
      path,
      geometry,
      line,
      tip,
      glow,
      tag,
      inbound,
      color: new THREE.Color(color),
    };
  }
  const pinMeshes = [];
  const pinMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd185,
    transparent: true,
  });
  const pinCore = new THREE.SphereGeometry(0.085, 14, 10);
  function syncPins(names) {
    pinMeshes.forEach((pin) => india.remove(pin));
    pinMeshes.length = 0;
    names.forEach((marker) => {
      const pin = new THREE.Mesh(pinCore, pinMaterial);
      pin.position.set(...marker.xy, 0.31);
      india.add(pin);
      pinMeshes.push(pin);
    });
  }
  const indiaTag = makeGlobeXYZ(78.8, 22.3, 4.83);
  let focused = false;
  const view = { yaw: 0, pitch: 0, x: 0, y: 0 };
  function resetOrbit() {
    Object.assign(view, { yaw: 0, pitch: 0, x: 0, y: 0 });
    requestRedraw();
  }
  function orbit(dx, dy, pan) {
    if (pan) {
      view.x = Math.max(-3.4, Math.min(3.4, view.x + dx * 0.012));
      view.y = Math.max(-2.35, Math.min(2.35, view.y - dy * 0.012));
    } else {
      view.yaw = isGlobe
        ? view.yaw + dx * 0.008
        : Math.max(-0.74, Math.min(0.74, view.yaw + dx * 0.0045));
      const limit = isGlobe ? 0.84 : 0.56;
      view.pitch = Math.max(-limit, Math.min(limit, view.pitch + dy * 0.0045));
    }
    requestRedraw();
  }
  function hitView(x, y) {
    const model = isGlobe ? globe : india;
    if (!model.visible) return false;
    const center = model.position.clone().project(camera);
    const rx = ((center.x + 1) * WIDTH) / 2,
      ry = ((1 - center.y) * HEIGHT) / 2;
    const radius = model.scale.x * (isGlobe ? 268 : 272);
    return Math.abs(x - rx) < radius * 1.12 && Math.abs(y - ry) < radius * 1.15;
  }
  function setFocus(enabled) {
    focused = enabled;
    requestRedraw();
  }
  let mode = "",
    tags = [],
    fromPose = [6.8, -0.2, 1.2, -0.72, 0.31, -0.9, -0.35],
    pose = fromPose.slice();
  let fromGlobe = [0.09, -2.6, 5.9, -0.4, 0.2],
    globePose = fromGlobe.slice(),
    targetGlobe = fromGlobe.slice(),
    isGlobe = false,
    wasGlobe = false;
  let selected = null,
    hovered = null,
    selectedRank = null,
    selectedRoute = null;
  function preview(name) {
    if (hovered !== name) {
      hovered = name;
      requestRedraw();
    }
  }
  function emphasizeRank(rank) {
    selectedRank = rank;
    requestRedraw();
  }
  function emphasizeRoute(name) {
    selectedRoute = name;
    requestRedraw();
  }
  function pickRoute(x, y) {
    if (!globeMode(mode)) return null;
    let best = null,
      minimum = 20;
    const visibleSide = camera.position.clone().sub(globe.position);
    const radius = 4.7 * globe.scale.x;
    for (const route of routes) {
      if (!route.line.visible) continue;
      for (
        let i = 0;
        i < Math.min(route.path.length, route.geometry.drawRange.count);
        i++
      ) {
        const point = route.path[i].clone().applyMatrix4(globe.matrixWorld);
        if (
          point.clone().sub(globe.position).dot(visibleSide) <
          radius * radius * 0.65
        )
          continue;
        point.project(camera);
        const distance = Math.hypot(
          ((point.x + 1) * WIDTH) / 2 - x,
          ((1 - point.y) * HEIGHT) / 2 - y,
        );
        if (distance < minimum) {
          minimum = distance;
          best = route.name;
        }
      }
    }
    return best;
  }
  const shortStateNames = {
    "Dadra and Nagar Haveli and Daman and Diu": "DNH & DD",
    "Andaman and Nicobar Islands": "Andaman & Nicobar",
    "Jammu and Kashmir": "J & K",
    "Arunachal Pradesh": "Arunachal P.",
    "Himachal Pradesh": "Himachal P.",
  };
  const showAllLabels = (m) =>
    m !== "team" && m !== "mini" && m !== "outbound" && m !== "inbound";
  function buildMapLabels(m, selectedState) {
    const places = markers(m).map((item) => ({ ...item }));
    if (
      selectedState &&
      !places.some((x) => x.name === selectedState.name) &&
      !markerOffsets.has(selectedState.name)
    )
      places.push({
        name: selectedState.name,
        xy: anchors.get(selectedState.name),
        pin: true,
      });
    if (showAllLabels(m)) {
      const seen = new Set(places.map((p) => p.name));
      const sorted = [...entries].sort(
        (a, b) => (b.state.total ?? 0) - (a.state.total ?? 0),
      );
      for (const { state } of sorted) {
        if (seen.has(state.name)) continue;
        places.push({
          name: state.name,
          label: shortStateNames[state.name] ?? state.name,
          xy: anchors.get(state.name),
          offset: markerOffsets.get(state.name),
          stateLabel: true,
        });
      }
    }
    return places;
  }
  function initTags(items) {
    labelBox.replaceChildren();
    return items.map((item) => {
      const node = document.createElement(
        routeDetails[item.name] && isGlobe ? "button" : "span",
      );
      node.className =
        "geo-label" +
        (item.pin ? " pin" : "") +
        (item.stateLabel ? " state-name" : "") +
        (item.left ? " left" : "");
      node.textContent = item.label ?? item.name;
      labelBox.append(node);
      if (node.tagName === "BUTTON") {
        node.type = "button";
        configureRouteLabel(node, ...routeDetails[item.name], {
          route: item.name,
          left: true,
          ready: 1500,
        });
      } else node.setAttribute("aria-hidden", "true");
      return { ...item, node };
    });
  }
  function set(next, replay = false) {
    resetOrbit();
    wasGlobe = isGlobe;
    mode = next;
    isGlobe = mode === "outbound" || mode === "inbound";
    fromPose = pose.slice();
    if (replay && mode === "opening")
      fromPose = [6.8, -0.3, 1.24, -0.72, 0.32, -0.91, -0.35];
    fromGlobe = globePose.slice();
    if (isGlobe && !wasGlobe) fromGlobe = [0.12, -2.7, 6, -0.3, 0.25];
    targetGlobe =
      mode === "inbound"
        ? [0.36, -2.97, 6.03, -0.37, 1.15]
        : [0.66, -1.76, 6.05, -0.48, 1.12];
    selected = null;
    hovered = null;
    selectedRank = null;
    selectedRoute = null;
    tags = initTags(
      isGlobe
        ? [
            { name: "India", position: indiaTag, left: true },
            ...routes
              .filter((r) => r.inbound === (mode === "inbound"))
              .map((r) => ({
                name: r.name,
                position: r.tag,
                left: !r.inbound,
              })),
          ]
        : buildMapLabels(mode, null),
    );
    syncPins(markers(mode));
    entries.forEach((e) => {
      const v = mapStyle(e.state, mode);
      e.fromColor = e.top.color.clone();
      e.fromDepth = e.group.scale.z;
      e.targetColor.set(v.color);
      e.targetDepth = v.depth;
      e.rank = v.rank;
    });
  }
  function select(state) {
    selected = state;
    const places = markers(mode);
    if (
      state &&
      !places.some((x) => x.name === state.name) &&
      !markerOffsets.has(state.name)
    )
      places.push({ name: state.name, xy: anchors.get(state.name), pin: true });
    tags = initTags(buildMapLabels(mode, state));
    syncPins(places);
  }
  function drawTags(t) {
    const placedBoxes = [];
    const overlaps = (box) =>
      placedBoxes.some(
        (b) =>
          box[0] < b[2] + 3 &&
          box[2] + 3 > b[0] &&
          box[1] < b[3] + 2 &&
          box[3] + 2 > b[1],
      );
    tags.forEach((tag, i) => {
      let p,
        visible = true;
      if (isGlobe) {
        p = tag.position.clone().applyMatrix4(globe.matrixWorld);
        visible =
          p
            .clone()
            .sub(globe.position)
            .dot(camera.position.clone().sub(globe.position)) >
          (4.7 * globe.scale.x) ** 2 * 0.72;
      } else {
        const e = byState.get(tag.name);
        const height = (e?.group.scale.z ?? 0.2) + 0.12;
        if (!tag.stateLabel && pinMeshes[i]) pinMeshes[i].position.z = height;
        p = new THREE.Vector3(...tag.xy, height).applyMatrix4(
          india.matrixWorld,
        );
      }
      p.project(camera);
      let left = ((p.x + 1) * WIDTH) / 2;
      let top =
        ((1 - p.y) * HEIGHT) / 2 +
        (isGlobe && tag.name === "India" ? 19 : 0);
      if (tag.stateLabel && tag.offset) {
        left += tag.offset[0] * 1.15;
        top += tag.offset[1] * 1.15;
      }
      const covered = mode === "delhi" && t > 1050;
      let opacity =
        visible && !covered
          ? ease(pct(t, isGlobe ? 1150 + i * 240 : 830, 350))
          : 0;
      if (visible && !covered) {
        const labelLen = (tag.label ?? tag.name).length;
        if (tag.stateLabel) {
          const w = labelLen * 6.1 + 8,
            h = 13;
          let box = [left - w / 2, top - h / 2, left + w / 2, top + h / 2];
          if (overlaps(box)) {
            const up = [left - w / 2, top - 12 - h / 2, left + w / 2, top - 12 + h / 2];
            const dn = [left - w / 2, top + 12 - h / 2, left + w / 2, top + 12 + h / 2];
            if (!overlaps(up)) {
              top -= 12;
              box = up;
            } else if (!overlaps(dn)) {
              top += 12;
              box = dn;
            } else {
              opacity = 0;
            }
          }
          if (opacity > 0) placedBoxes.push(box);
        } else {
          const w = labelLen * 9.5 + 18,
            h = 28;
          const x1 = tag.left ? left - w - 9 : left + 9;
          placedBoxes.push([x1, top - h / 2, x1 + w, top + h / 2]);
        }
      }
      tag.node.style.left = left + "px";
      tag.node.style.top = top + "px";
      tag.node.style.opacity = opacity;
      if (tag.node.tagName === "BUTTON") {
        const ready = opacity > 0.65;
        tag.node.classList.toggle("inspect-wait", !ready);
        tag.node.tabIndex = ready ? 0 : -1;
        tag.node.setAttribute("aria-hidden", String(!ready));
      }
    });
  }
  function draw(t) {
    const p = ease(pct(t, 0, mode === "opening" ? 1900 : 1430));
    pose = display[mode].map((target, i) =>
      interpolate(fromPose[i], target, p),
    );
    const [x, y, s, rx, ry, rz, z] = pose;
    india.position.set(
      (focused ? 0 : x) + view.x,
      (focused ? -0.36 : y) + view.y,
      z,
    );
    india.scale.setScalar(focused ? 1.65 : s);
    india.rotation.set(rx + view.pitch, ry + view.yaw, rz);
    india.visible =
      mode !== "team" && (focused ? !isGlobe : !isGlobe || p < 0.87);
    halo.visible = ["opening", "base", "closing"].includes(mode);
    entries.forEach((e, i) => {
      const start = modes.includes(mode)
        ? 820 + (mode === "density" ? 4 - e.rank : e.rank) * 168
        : 120 + i * 8;
      const at = ease(pct(t, start, 520));
      e.top.color.copy(e.fromColor).lerp(e.targetColor, at);
      e.side.color.copy(e.top.color).multiplyScalar(0.44);
      e.group.scale.z = interpolate(e.fromDepth, e.targetDepth, at);
      const burst =
        mode === "opening" ? 1 - ease(pct(t, 170 + i * 20, 1050)) : 0;
      e.group.position.set(
        e.state.xy[0] * burst * 0.22,
        e.state.xy[1] * burst * 0.22,
        burst * (0.6 + (i % 5) * 0.23),
      );
      const isSelected = selected === e.state;
      const inRange =
        selectedRank != null &&
        mapValue(e.state, mode) != null &&
        e.rank === selectedRank;
      const underPointer = hovered === e.state.name;
      const marked = isSelected || inRange || underPointer;
      if (marked) e.top.color.lerp(highlight, isSelected ? 0.35 : 0.19);
      else if (selectedRank != null) e.top.color.multiplyScalar(0.63);
      e.border.color.setHex(marked ? 0xffda8f : 0xb2f0f5);
      e.border.opacity = marked ? 1 : 0.66;
    });
    globe.visible = isGlobe || (!focused && wasGlobe && p < 0.7);
    ring.visible = globe.visible;
    if (globe.visible) {
      const want = isGlobe
        ? targetGlobe
        : [fromGlobe[0], fromGlobe[1] + 0.37, 10, -1, 0.01];
      globePose = want.map((v, i) =>
        interpolate(fromGlobe[i], v, ease(pct(t, 0, 1540))),
      );
      const [lat, lon, gx, gy, size] = globePose;
      const globeSize = focused ? 1.48 : size;
      globe.rotation.set(lat + view.pitch, lon + view.yaw, 0);
      globe.scale.setScalar(globeSize);
      globe.position.set(
        (focused ? 0 : gx) + view.x,
        (focused ? -0.18 : gy) + view.y,
        -0.08,
      );
      ring.position.set(globe.position.x, globe.position.y, -0.2);
      ring.scale.setScalar(globeSize);
    }
    routes.forEach((r) => {
      const isVisible = isGlobe && r.inbound === (mode === "inbound");
      const i = routes.indexOf(r);
      const amount = ease(pct(t, 960 + i * 220, 1130));
      const length = Math.floor(amount * 64);
      const emphasized = r.name === selectedRoute || r.name === hovered;
      const tint = emphasized ? 0xffd185 : null;
      r.line.userData.emphasized = emphasized;
      for (const part of [r.line, r.tip, r.glow]) {
        part.material.color.copy(r.color);
        if (tint) part.material.color.setHex(tint);
        else if (selectedRoute) part.material.color.multiplyScalar(0.53);
      }
      r.line.visible = isVisible;
      r.tip.visible = isVisible && length === 64;
      r.glow.visible = isVisible && length > 0 && length < 64;
      if (r.glow.visible) r.glow.position.copy(r.path[length]);
      r.geometry.setDrawRange(0, length + 1);
    });
    scene.updateMatrixWorld(true);
    drawTags(t);
    drawTargets(t);
    if (renderer) renderer.render(scene, camera);
    else software.draw(india, entries, halo, pinMeshes, globe, routes);
  }
  return {
    set,
    draw,
    select,
    pick,
    pickRoute,
    preview,
    emphasizeRank,
    emphasizeRoute,
    setFocus,
    resetOrbit,
    orbit,
    hitView,
  };
}
export { buildWorld };

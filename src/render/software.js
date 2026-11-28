import { HEIGHT, WIDTH } from "../shared/dom.js";
function softwareRenderer(sceneHost, camera) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  sceneHost.append(canvas);
  const ctx = canvas.getContext("2d", { alpha: true });
  const scratch = document.createElement("canvas");
  scratch.width = scratch.height = 360;
  const globeCtx = scratch.getContext("2d", { alpha: true });
  const globePixels = globeCtx.createImageData(360, 360);
  let tex = null;
  function capture(image) {
    const b = document.createElement("canvas");
    b.width = image.naturalWidth;
    b.height = image.naturalHeight;
    const tb = b.getContext("2d", { willReadFrequently: true });
    tb.drawImage(image, 0, 0);
    tex = {
      width: b.width,
      height: b.height,
      data: tb.getImageData(0, 0, b.width, b.height).data,
    };
  }
  const projection = camera.projectionMatrix.elements;
  function project(localX, localY, localZ, matrix) {
    const m = matrix.elements;
    const x = m[0] * localX + m[4] * localY + m[8] * localZ + m[12];
    const y = m[1] * localX + m[5] * localY + m[9] * localZ + m[13];
    const z = m[2] * localX + m[6] * localY + m[10] * localZ + m[14];
    const div = camera.position.z - z;
    return [
      WIDTH / 2 + (x * projection[0] * WIDTH) / (2 * div),
      HEIGHT / 2 - (y * projection[5] * HEIGHT) / (2 * div),
      z,
    ];
  }
  function outline(vertices) {
    if (!vertices.length) return;
    ctx.moveTo(vertices[0][0], vertices[0][1]);
    for (let i = 1; i < vertices.length; i++)
      ctx.lineTo(vertices[i][0], vertices[i][1]);
    ctx.closePath();
  }
  function disk(india) {
    ctx.beginPath();
    const m = india.matrixWorld;
    const coords = Array.from({ length: 96 }, (_, i) => {
      const a = (i * Math.PI) / 48;
      return project(5.66 * Math.cos(a), 5.66 * Math.sin(a), -0.18, m);
    });
    outline(coords);
    ctx.fillStyle = "#07193299";
    ctx.fill();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = "#9bdaf978";
    ctx.stroke();
    ctx.beginPath();
    outline(
      Array.from({ length: 96 }, (_, i) => {
        const a = (i * Math.PI) / 48;
        return project(5.86 * Math.cos(a), 5.86 * Math.sin(a), -0.2, m);
      }),
    );
    ctx.strokeStyle = "#9bdaf945";
    ctx.stroke();
  }
  const tones = [0.52, 0.67, 0.81];
  function map(india, entries, halo, pins) {
    if (halo.visible) disk(india);
    const sorted = entries
      .map((e) => [e, project(...e.state.xy, 0, e.group.matrixWorld)[2]])
      .sort((a, b) => a[1] - b[1]);
    sorted.forEach(([e]) => {
      const matrices = e.group.matrixWorld;
      const areas = e.state.polys.map((poly) =>
        poly.map((ring) => ring.map(([x, y]) => project(x, y, 1, matrices))),
      );
      const sides = Array.from({ length: 3 }, () => []);
      e.state.polys.forEach((poly, p) => {
        const ring = poly[0],
          top = areas[p][0];
        for (let i = 0; i < ring.length; i++) {
          const j = (i + 1) % ring.length,
            a = top[i],
            b = top[j];
          const c = project(...ring[j], 0, matrices),
            d = project(...ring[i], 0, matrices);
          const cross =
            (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
          if (cross > 0)
            sides[b[0] > a[0] ? 0 : b[1] > a[1] ? 2 : 1].push([a, b, c, d]);
        }
      });
      sides.forEach((quads, i) => {
        if (!quads.length) return;
        ctx.beginPath();
        quads.forEach(outline);
        ctx.fillStyle =
          "#" + e.top.color.clone().multiplyScalar(tones[i]).getHexString();
        ctx.fill();
      });
      ctx.beginPath();
      areas.forEach((poly) => poly.forEach(outline));
      ctx.fillStyle = "#" + e.top.color.getHexString();
      ctx.fill("evenodd");
      ctx.lineWidth = e.border.opacity === 1 ? 2.05 : 0.87;
      ctx.strokeStyle = e.border.opacity === 1 ? "#ffda8f" : "#b6f1ff92";
      ctx.stroke();
    });
    pins.forEach((pin) => {
      const p = project(...pin.position.toArray(), india.matrixWorld);
      ctx.beginPath();
      ctx.arc(p[0], p[1], 9, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd1854f";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#fff0c9";
      ctx.fill();
    });
  }
  function sphere(globe, routes) {
    const m = globe.matrixWorld,
      pos = globe.position,
      scale = globe.scale.x;
    const center = project(0, 0, 0, m);
    const dist = camera.position.z - pos.z,
      worldRadius = 4.7 * scale;
    const sx = (projection[0] * WIDTH) / 2,
      sy = (projection[5] * HEIGHT) / 2;
    const radius =
      (worldRadius * sy) / Math.sqrt(dist * dist - worldRadius * worldRadius);
    const w = 2 * radius * 1.2,
      h = 2 * radius * 1.2;
    const left = center[0] - w / 2,
      top = center[1] - h / 2;
    const spun = new THREE.Matrix4()
      .makeRotationFromEuler(globe.rotation)
      .transpose().elements;
    const sphereConstant =
      pos.x * pos.x + pos.y * pos.y + dist * dist - worldRadius * worldRadius;
    function nearHit(px, py) {
      const qx = (px - WIDTH / 2) / sx,
        qy = (HEIGHT / 2 - py) / sy;
      const a = qx * qx + qy * qy + 1,
        b = qx * pos.x + qy * pos.y + dist;
      const d = b * b - a * sphereConstant;
      return d >= 0 ? (b - Math.sqrt(d)) / a : Infinity;
    }
    if (tex && radius > 1) {
      const dst = globePixels.data;
      for (let row = 0; row < 360; row++) {
        const py = top + ((row + 0.5) * h) / 360,
          qy = (HEIGHT / 2 - py) / sy;
        for (let col = 0; col < 360; col++) {
          const px = left + ((col + 0.5) * w) / 360,
            qx = (px - WIDTH / 2) / sx;
          const ray = nearHit(px, py),
            i = 4 * (row * 360 + col);
          if (!Number.isFinite(ray)) {
            dst[i + 3] = 0;
            continue;
          }
          const x = (qx * ray - pos.x) / worldRadius,
            y = (qy * ray - pos.y) / worldRadius,
            z = (dist - ray) / worldRadius;
          const gx = spun[0] * x + spun[4] * y + spun[8] * z;
          const gy = spun[1] * x + spun[5] * y + spun[9] * z;
          const gz = spun[2] * x + spun[6] * y + spun[10] * z;
          const u = Math.atan2(-gz, gx) / (2 * Math.PI) + 0.5;
          const v = 0.5 - Math.asin(Math.max(-1, Math.min(1, gy))) / Math.PI;
          const j =
            (Math.min(tex.height - 1, Math.floor(v * tex.height)) * tex.width +
              Math.min(tex.width - 1, Math.floor(u * tex.width))) *
            4;
          const lit = Math.max(
            0.52,
            0.76 + (-0.27 * x + 0.36 * y + 0.5 * z) * 0.63,
          );
          dst[i] = tex.data[j] * lit;
          dst[i + 1] = tex.data[j + 1] * lit;
          dst[i + 2] = tex.data[j + 2] * lit;
          dst[i + 3] = 255;
        }
      }
      globeCtx.putImageData(globePixels, 0, 0);
      ctx.drawImage(scratch, left, top, w, h);
    } else {
      ctx.beginPath();
      ctx.arc(center[0], center[1], radius, 0, Math.PI * 2);
      ctx.fillStyle = "#23475f";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(
      center[0] + radius * 0.062,
      center[1],
      radius * 1.047 + 3,
      0,
      Math.PI * 2,
    );
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = "#94e3f969";
    ctx.stroke();
    routes
      .filter((route) => route.line.visible)
      .forEach((route) => {
        const n = route.geometry.drawRange.count;
        if (n < 2) return;
        const routePoints = route.path
          .slice(0, n)
          .map((v) => project(v.x, v.y, v.z, m));
        const front = (v) =>
          camera.position.z - v[2] <= nearHit(v[0], v[1]) + 0.035;
        ctx.beginPath();
        routePoints.forEach((v, i) => {
          if (front(v) && i && front(routePoints[i - 1]))
            ctx.lineTo(v[0], v[1]);
          else ctx.moveTo(v[0], v[1]);
        });
        const color = "#" + route.line.material.color.getHexString();
        ctx.strokeStyle = color;
        ctx.lineWidth = route.line.userData.emphasized ? 6.5 : 3.8;
        ctx.shadowBlur = 11;
        ctx.shadowColor = color;
        ctx.stroke();
        ctx.shadowBlur = 0;
        const tip = routePoints.at(-1);
        if (!front(tip)) return;
        ctx.fillStyle = color;
        if (n < 65) {
          ctx.beginPath();
          ctx.arc(tip[0], tip[1], 5, 0, 2 * Math.PI);
          ctx.fill();
          return;
        }
        const prev = routePoints.at(-4);
        const theta = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
        const angle1 = theta + 0.48,
          angle2 = theta - 0.48;
        ctx.beginPath();
        ctx.moveTo(tip[0], tip[1]);
        ctx.lineTo(
          tip[0] - 14 * Math.cos(angle1),
          tip[1] - 14 * Math.sin(angle1),
        );
        ctx.lineTo(
          tip[0] - 14 * Math.cos(angle2),
          tip[1] - 14 * Math.sin(angle2),
        );
        ctx.closePath();
        ctx.fill();
      });
  }
  return {
    capture,
    draw(india, entries, halo, pins, globe, routes) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      if (india.visible) map(india, entries, halo, pins);
      if (globe.visible) sphere(globe, routes);
    },
  };
}
export { softwareRenderer };

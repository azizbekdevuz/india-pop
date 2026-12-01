import { blue, cyan, gold, rose, violet } from "./palette.js";
import { numberText } from "../shared/numbers.js";
import { DATA } from "../content/data.js";
function metric(val, dp, tail, label, color = gold) {
  return (
    '<p class="metric" style="color:' +
    color +
    '" data-count="' +
    val +
    '" data-dp="' +
    dp +
    '" data-tail="' +
    tail +
    '">' +
    val.toFixed(dp) +
    tail +
    '</p><p class="metric-label" data-in="500">' +
    label +
    "</p>"
  );
}
function legend(items, desc = "") {
  return (
    '<div class="legend" data-in="750">' +
    items
      .map(
        ([c, t]) =>
          '<span><i style="background:' + c + '"></i>' + t + "</span>",
      )
      .join("") +
    (desc ? '<span class="wide">' + desc + "</span>" : "") +
    "</div>"
  );
}
function side(html) {
  return '<aside class="chartside" data-in="730">' + html + "</aside>";
}
function mapbody(html, cover = false) {
  return (
    '<div class="mapbody' + (cover ? " coverbody" : "") + '">' + html + "</div>"
  );
}
function bars(items, max, small = false, unit = "", caption = "") {
  const out = items
    .map(
      ([label, val, text, color], i) =>
        '<div class="item" data-in="' +
        (260 + i * 270) +
        '"><div class="barlabel"><span>' +
        label +
        "</span><strong>" +
        text +
        '</strong></div><div class="rail"><div class="fill" style="background:' +
        color +
        ";width:" +
        (100 * val) / max +
        '%" data-grow="' +
        (310 + i * 270) +
        '"></div></div></div>',
    )
    .join("");
  const digits = [0, max / 4, max / 2, (3 * max) / 4, max]
    .map((n) => "<span>" + n + unit + "</span>")
    .join("");
  return (
    '<div class="bars' +
    (small ? " small" : "") +
    '">' +
    out +
    '<div class="ticks">' +
    digits +
    "</div>" +
    (caption
      ? '<p class="axis-caption" data-in="900">' + caption + "</p>"
      : "") +
    "</div>"
  );
}
function series(points, opts) {
  const {
    min,
    max,
    ticks,
    unit,
    bar = false,
    tickEvery = 1,
    color = cyan,
    baseline,
  } = opts;
  const W = 1080,
    H = 485,
    l = 84,
    r = 50,
    t = 37,
    b = 70,
    span = W - l - r,
    hei = H - t - b;
  const xx = (i) =>
    l +
    (bar
      ? (i + 0.5) / points.length
      : (points[i][0] - points[0][0]) / (points.at(-1)[0] - points[0][0])) *
      span;
  const yy = (n) => t + hei * (1 - (n - min) / (max - min));
  const grid = ticks
    .map(
      (y) =>
        '<line class="grid" x1="' +
        l +
        '" x2="' +
        (W - r) +
        '" y1="' +
        yy(y) +
        '" y2="' +
        yy(y) +
        '"/><text class="lt" x="' +
        (l - 13) +
        '" y="' +
        (yy(y) + 6) +
        '" text-anchor="end">' +
        y +
        "</text>",
    )
    .join("");
  const axis =
    '<path class="axis" fill="none" data-line="80" pathLength="1" d="M' +
    l +
    "," +
    t +
    "V" +
    (H - b) +
    "H" +
    (W - r) +
    '"/>';
  const reference =
    baseline == null
      ? ""
      : '<path data-segment="Replacement level" data-description="The benchmark shown here is about 2.1 births per woman." data-line="520" pathLength="1" d="M' +
        l +
        "," +
        yy(baseline) +
        "H" +
        (W - r) +
        '" stroke="' +
        gold +
        '" fill="none" stroke-width="2"/><text x="' +
        (W - r - 9) +
        '" y="' +
        (yy(baseline) - 13) +
        '" text-anchor="end" style="fill:' +
        gold +
        '" data-in="900">2.1 replacement level</text>';
  const ink = bar
    ? ""
    : points
        .slice(1)
        .map(
          ([_, y], i) =>
            '<path data-segment="' +
            points[i][0] +
            "–" +
            points[i + 1][0] +
            '" data-description="' +
            numberText(points[i][1]) +
            " to " +
            numberText(y) +
            " · " +
            unit +
            '" class="curve" stroke="' +
            color +
            '" data-line="' +
            (550 + i * 410) +
            '" pathLength="1" d="M' +
            xx(i) +
            "," +
            yy(points[i][1]) +
            "L" +
            xx(i + 1) +
            "," +
            yy(y) +
            '"/>',
        )
        .join("");
  const labels = points
    .map(([yr, v], i) => {
      const x = xx(i),
        y = yy(v),
        time = bar ? 330 + i * 125 : 430 + i * 410;
      const xt = Number.isInteger(i / tickEvery) || i === points.length - 1;
      const label =
        opts.labels?.[i] ??
        (v >= 10 ? Math.round(v) : Number(v).toFixed(opts.dp ?? 1));
      const stamp =
        ' data-point="' +
        yr +
        '" data-description="' +
        numberText(v) +
        " · " +
        unit +
        '"';
      return (
        (bar
          ? "<rect" +
            stamp +
            ' x="' +
            (x - 27) +
            '" y="' +
            y +
            '" width="54" height="' +
            (H - b - y) +
            '" rx="4" fill="url(#bars-gradient)" data-rise="' +
            time +
            '" style="transform-origin:' +
            x +
            "px " +
            (H - b) +
            'px"/>'
          : "<circle" +
            stamp +
            ' cx="' +
            x +
            '" cy="' +
            y +
            '" r="6" fill="' +
            color +
            '" data-in="' +
            time +
            '"/>') +
        (opts.labelIndices && !opts.labelIndices.includes(i)
          ? ""
          : '<text data-peer="' +
            yr +
            '" class="vl" x="' +
            (i === 0 && !bar ? x + 23 : x) +
            '" y="' +
            (y - 15) +
            '" text-anchor="middle" data-in="' +
            (time + 175) +
            '">' +
            label +
            "</text>") +
        (xt
          ? '<text data-peer="' +
            yr +
            '" x="' +
            x +
            '" y="' +
            (H - b + 35) +
            '" text-anchor="middle" data-in="' +
            time +
            '">' +
            yr +
            "</text>"
          : "")
      );
    })
    .join("");
  return (
    '<div class="plot' +
    (bar ? " column-plot" : "") +
    '"><svg viewBox="0 0 1080 485" role="img" aria-label="' +
    unit +
    ' by year"><defs><linearGradient id="bars-gradient" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#b2ebff"/><stop offset="1" stop-color="#4879c2"/></linearGradient></defs><text class="lt" x="' +
    l +
    '" y="18">' +
    unit +
    "</text>" +
    grid +
    axis +
    reference +
    ink +
    labels +
    "</svg></div>"
  );
}
function pyramid(year, highlight) {
  const ages = DATA.pyramids[year],
    n = ages.length,
    step = 21,
    mid = 542,
    gap = 35,
    span = 424,
    max = 70;
  const members = ages
    .map(([age, m, f], i) => {
      const groups = i < 3 ? 0 : i < 10 ? 1 : 2;
      const active = highlight === undefined || highlight === groups;
      const y = 415 - i * step;
      const parts = [
        [mid - gap - (m / max) * span, m, blue, mid - gap],
        [mid + gap, f, violet, mid + gap],
      ];
      return (
        parts
          .map(
            ([x, v, c, origin]) =>
              '<rect x="' +
              x +
              '" y="' +
              y +
              '" width="' +
              (v / max) * span +
              '" height="16" rx="2" fill="' +
              c +
              '" opacity="' +
              (active ? 1 : 0.23) +
              '" ' +
              (highlight === undefined
                ? 'data-grow="' + (250 + i * 70) + '"'
                : "") +
              ' style="transform-origin:' +
              origin +
              "px " +
              y +
              'px"><title>' +
              age +
              " years: " +
              v +
              " million</title></rect>",
          )
          .join("") +
        '<text x="' +
        mid +
        '" y="' +
        (y + 14) +
        '" text-anchor="middle" opacity="' +
        (active ? 1 : 0.6) +
        '">' +
        age +
        "</text>"
      );
    })
    .join("");
  const marks = [0, 20, 40, 60]
    .flatMap((k) =>
      [mid - gap - (k / max) * span, mid + gap + (k / max) * span].map(
        (x) =>
          '<line class="grid" x1="' +
          x +
          '" x2="' +
          x +
          '" y1="41" y2="442"/><text class="lt" x="' +
          x +
          '" y="469" text-anchor="middle">' +
          k +
          "</text>",
      ),
    )
    .join("");
  return (
    '<div class="plot"><svg viewBox="0 0 1080 485" role="img" aria-label="' +
    year +
    ' population pyramid by age and sex, in millions"><text x="395" y="22" text-anchor="middle">Male · millions</text><text x="688" y="22" text-anchor="middle">Female · millions</text>' +
    marks +
    members +
    "</svg></div>"
  );
}
function dtm() {
  return (
    '<div class="plot"><svg viewBox="0 0 1080 485" role="img" aria-label="Stylized demographic transition, four stages with declining death and birth rates"><rect x="785" y="55" width="241" height="342" rx="6" fill="#8fe9cf24" data-in="1420"/><path d="M70 55V398H1025" class="axis" fill="none" data-line="70" pathLength="1"/><path d="M305 55V398 M545 55V398 M785 55V398" class="grid"/><text x="70" y="37">Birth and death rates</text><text class="lt" x="43" y="86">High</text><text class="lt" x="47" y="389">Low</text>' +
    [1, 2, 3, 4]
      .map(
        (i) =>
          '<text x="' +
          (184 + (i - 1) * 240) +
          '" y="429" text-anchor="middle">' +
          i +
          "</text>",
      )
      .join("") +
    '<text class="lt" x="540" y="461" text-anchor="middle">Time / DTM stage</text><path d="M71 111Q181 81 304 104C405 112 472 98 546 125S676 272 787 294Q890 297 1025 302" class="curve" data-segment="Birth-rate curve" data-description="The model shows birth rates falling after death rates. This line is schematic." stroke="' +
    cyan +
    '" data-line="420" pathLength="1"/><path d="M71 143Q180 112 300 161C375 193 394 263 467 299S679 331 786 334L1025 337" class="curve" data-segment="Death-rate curve" data-description="In the model, death rates fall before birth rates, widening natural increase in Stage 2." stroke="' +
    rose +
    '" data-line="740" pathLength="1"/><text x="994" y="286" text-anchor="end" data-in="1430" style="fill:' +
    cyan +
    '">Birth rate</text><text x="994" y="363" text-anchor="end" data-in="1540" style="fill:' +
    rose +
    '">Death rate</text><text x="900" y="99" text-anchor="middle" data-in="1510">Stage 4</text></svg></div>'
  );
}
export { bars, dtm, legend, mapbody, metric, pyramid, series, side };

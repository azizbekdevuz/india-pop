import { $, stage } from "../shared/dom.js";
import { numberText } from "../shared/numbers.js";
import { current, requestRedraw, world } from "../presentation/controller.js";
import { DATA } from "../content/data.js";
import { mapStyle, mapValue } from "../render/geometry.js";
import { cues } from "../content/cues.js";
const detailPanel = $("object-detail"),
  detailTitle = $("object-name"),
  detailText = $("object-value");
let pinnedDetail = null;
const regionRate = { Bihar: 20.8, India: 11.9, Kerala: 3.9 };
const routeDetails = {
  "United States": [
    "India to United States",
    "3.17 million people from India lived in the United States at mid-2024.",
  ],
  "Saudi Arabia": [
    "India to Saudi Arabia",
    "1.95 million people from India lived in Saudi Arabia at mid-2024.",
  ],
  Bangladesh: [
    "Bangladesh to India",
    "2.29 million people from Bangladesh lived in India at mid-2024.",
  ],
};
const stageDetails = [
  "High birth and death rates keep natural increase relatively low.",
  "Death rates fall ahead of birth rates, so natural increase widens.",
  "Birth rates fall and the gap between births and deaths narrows.",
  "Birth and death rates are lower. The placement of India here is the team’s national-level interpretation.",
];
const cueDetail = [
  "Read the atlas in five parts: the national picture, settlement, age structure, population change, and future projections.",
  "The UN medium projection refers to mid-2026. In Indian numbering, one crore is ten million.",
  "The annual percentage compares the UN’s 2025 and 2026 midyear population figures.",
  "Each label gives the total population in billions. The vertical axis starts at 1.25 billion to make the year-to-year differences easier to see.",
  "Density is population divided by land area. This layer uses Census 2011 boundaries where the figures can be matched.",
  "These are March 2026 government projections. The UN midyear projection shown earlier is a separate series.",
  "The density figure covers the full National Capital Territory. The inset shows Delhi Cantonment beside New Delhi.",
  "Rural share is calculated as 100% minus the projected urban share for the same region.",
  "Urban share reports the proportion of residents living in urban areas in the government projection.",
  "Each horizontal pair shows male and female population counts in the same age band, in millions.",
  "Ages 0–14 are highlighted to show the shape of the base in 1970.",
  "Ages 15–49 are the conventional demographic reporting group used here.",
  "Ages 50 and over are grouped here to compare the upper part of the pyramid.",
  "The 2026 comparison uses a UN medium projection and the same axis scale as 1970.",
  "Compare ages 0–14 with the wider middle of the 2026 pyramid.",
  "Ages 15–49 occupy a wider part of the 2026 population pyramid.",
  "Compare the upper age groups in 2026 with the corresponding age groups in 1970.",
  "The curves show a conceptual model. They have no measured time or population scale.",
  "Both crude rates are expressed per 1,000 population in 2024.",
  "Subtracting deaths from births gives the natural-increase rate. Net migration is a separate component.",
  "The national figure sits between the two selected state rates. All three use the same units and year.",
  "A stock counts people living in a location at a reference date. A flow counts moves over a period.",
  "The arcs connect origin and residence for selected migrant stocks. They are schematic links.",
  "This is the migrant stock living in India at mid-2024.",
  "The plotted values are total fertility rates. About 2.1 births per woman is the replacement benchmark shown here.",
  "Infant mortality counts deaths before age one per 1,000 live births.",
  "Under-five mortality includes infant deaths and covers the period before the fifth birthday.",
  "The Law of 70 assumes an approximately constant growth rate. It is a doubling-time estimate.",
  "The line connects selected UN medium-projection checkpoints. Its horizontal axis is spaced by year.",
  "Population distribution changes through births, deaths and migration, with different outcomes across places.",
];
const normalText = (node) => node.innerText?.trim() || node.textContent.trim();

function detailObject(node, title, text, options = {}) {
  if (!node || node.dataset.inspect) return null;
  if (node.matches("h1,h2")) {
    const trigger = document.createElement("span");
    trigger.append(...node.childNodes);
    node.append(trigger);
    node = trigger;
  }
  node.dataset.inspect = "";
  if (options.route) node.dataset.routeDetail = options.route;
  if (options.ready != null) node.dataset.inspectReady = options.ready;
  node.setAttribute("role", "button");
  node.setAttribute("aria-label", title + ". " + text);
  node.setAttribute("aria-pressed", "false");
  node.setAttribute("tabindex", options.ready == null ? "0" : "-1");
  if (options.ready != null) node.classList.add("inspect-wait");
  const object = { node, title, text, ...options };
  node.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!node.classList.contains("inspect-wait")) toggleDetail(object);
  });
  node.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.code !== "Space") return;
    event.preventDefault();
    event.stopPropagation();
    if (!node.classList.contains("inspect-wait")) toggleDetail(object);
  });
  return object;
}

function toggleDetail(object) {
  const same =
    pinnedDetail &&
    (pinnedDetail === object ||
      (object.route && object.route === pinnedDetail.route) ||
      (object.region &&
        object.region === pinnedDetail.region &&
        !object.node &&
        !pinnedDetail.node));
  clearDetail();
  if (same) return;
  pinnedDetail = object;
  object.node?.setAttribute("aria-pressed", "true");
  if (object.route) {
    const linked = [...stage.querySelectorAll("[data-route-detail]")].filter(
      (node) => node.dataset.routeDetail === object.route,
    );
    object = {
      ...object,
      peers: [...new Set([...(object.peers ?? []), ...linked])],
    };
    pinnedDetail = object;
  }
  object.peers?.forEach((peer) => peer.classList.add("inspect-peer"));
  detailTitle.textContent = object.title;
  detailText.textContent = object.text;
  const bounds = object.node?.getBoundingClientRect(),
    frame = stage.getBoundingClientRect();
  detailPanel.classList.toggle(
    "place-left",
    object.left ??
      (bounds
        ? bounds.left + bounds.width / 2 - frame.left > frame.width * 0.59
        : false),
  );
  detailPanel.hidden = false;
  if (object.rank != null) world.emphasizeRank(object.rank);
  if (object.route) world.emphasizeRoute(object.route);
  if (object.region)
    world.select(DATA.states.find((s) => s.name === object.region) || null);
  requestRedraw();
}

function clearDetail({ restore = false } = {}) {
  if (!pinnedDetail) return;
  const last = pinnedDetail;
  pinnedDetail = null;
  last.node?.setAttribute("aria-pressed", "false");
  last.peers?.forEach((peer) => peer.classList.remove("inspect-peer"));
  detailPanel.hidden = true;
  if (last.rank != null) world.emphasizeRank(null);
  if (last.route) world.emphasizeRoute(null);
  if (last.region) world.select(null);
  if (restore && last.node?.isConnected)
    last.node.focus({ preventScroll: true });
  requestRedraw();
}
$("object-clear").onclick = () => clearDetail({ restore: true });

function registerDetails(article, cue) {
  const index = cue.legacyIndex;
  const context = cueDetail[index] ?? cue.notes;
  detailObject(
    article.querySelector("h1"),
    cue.title.replace(/<br>/g, " "),
    context,
    { ready: 220 },
  );

  // Marks retain their original animation. Large invisible targets help with thin lines and small points.
  const plot = article.querySelector(".plot svg");
  if (plot) {
    plot.setAttribute("role", "group");
    const unit = plot.querySelector("text.lt")?.textContent;
    for (const mark of plot.querySelectorAll("[data-point]")) {
      const title = mark.dataset.point,
        text = mark.dataset.description;
      const peers = [...plot.querySelectorAll("[data-peer]")].filter(
        (el) => el.dataset.peer === title,
      );
      const ready = Number(mark.dataset.rise ?? mark.dataset.in ?? 0) + 140;
      const active = detailObject(mark, title, text, { peers, ready });
      if (mark.tagName.toLowerCase() === "circle") {
        const area = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "circle",
        );
        for (const attr of ["cx", "cy"])
          area.setAttribute(attr, mark.getAttribute(attr));
        area.setAttribute("r", "14");
        area.setAttribute("aria-hidden", "true");
        area.setAttribute("data-chart-hit", "");
        area.addEventListener("click", (event) => {
          event.stopPropagation();
          if (!mark.classList.contains("inspect-wait")) toggleDetail(active);
        });
        mark.before(area);
      }
      for (const label of peers) {
        label.classList.add("inspect-label");
        label.addEventListener("click", (event) => {
          event.stopPropagation();
          if (!mark.classList.contains("inspect-wait")) toggleDetail(active);
        });
      }
    }
    for (const line of plot.querySelectorAll("[data-segment]")) {
      detailObject(
        line,
        line.dataset.segment,
        line.dataset.description ?? context,
        { ready: Number(line.dataset.line ?? 0) + 420 },
      );
    }
    if (index === 17) {
      plot.querySelectorAll("text").forEach((el) => {
        const n = Number(el.textContent);
        if (n >= 1 && n <= 4)
          detailObject(el, "Stage " + n, stageDetails[n - 1], { ready: 450 });
      });
      const stageFour = plot.querySelector("rect");
      const boundaries = [70, 305, 545, 785];
      boundaries.slice(0, 3).forEach((x, i) => {
        const region = document.createElementNS(
          "http://www.w3.org/2000/svg",
          "rect",
        );
        region.setAttribute("x", x);
        region.setAttribute("y", "55");
        region.setAttribute("height", "342");
        region.setAttribute("width", boundaries[i + 1] - x);
        region.setAttribute("data-touch-shape", "");
        stageFour.before(region);
        detailObject(region, "Stage " + (i + 1), stageDetails[i], {
          ready: 450,
        });
        region.tabIndex = -1;
        region.setAttribute("aria-hidden", "true");
      });
      detailObject(
        stageFour,
        "Stage 4",
        "The shaded area marks the team’s interpretation. " + stageDetails[3],
        { ready: 1570 },
      );
    }
    if (index >= 9 && index <= 16) {
      const year = index < 13 ? "1970" : "2026";
      const ages = DATA.pyramids[year];
      const bars = [...plot.querySelectorAll("rect")];
      const ageText = [...plot.querySelectorAll("text")].slice(
        2 + 8,
        2 + 8 + ages.length,
      );
      ages.forEach(([age, m, f], i) => {
        const pair = bars.slice(i * 2, i * 2 + 2);
        const ready = index === 9 || index === 13 ? 390 + i * 70 : 0;
        pair.forEach((bar) => bar.querySelector("title")?.remove());
        ["Male", "Female"].forEach((sex, j) =>
          detailObject(
            pair[j],
            year + " · Ages " + age + " · " + sex,
            numberText(j ? f : m) + " million people.",
            { ready, peers: pair },
          ),
        );
        const label = ageText[i];
        if (label?.textContent === age)
          detailObject(
            label,
            year + " · Ages " + age,
            numberText(m + f) +
              " million total · " +
              numberText(m) +
              "M male · " +
              numberText(f) +
              "M female.",
            { ready, peers: pair },
          );
      });
      for (const label of [...plot.querySelectorAll("text")].slice(0, 2)) {
        const sex = label.textContent.startsWith("Male") ? 0 : 1;
        detailObject(
          label,
          label.textContent,
          "Bars on this side are counts in millions, grouped by five-year age band.",
          { peers: bars.filter((_, i) => i % 2 === sex) },
        );
      }
    }
    const unitLabel = plot.querySelector("text.lt");
    if (unitLabel && unit && [3, 24, 25, 26, 28].includes(index))
      detailObject(unitLabel, "Chart units", unit + ". " + context);
  }

  const captions = [...article.querySelectorAll(".metric-label")];
  article.querySelectorAll(".metric").forEach((node, i) => {
    const route =
      index === 22
        ? ["United States", "Saudi Arabia"][i]
        : index === 23
          ? "Bangladesh"
          : null;
    const caption = node.nextElementSibling?.matches(".metric-label")
      ? node.nextElementSibling
      : captions[i];
    const value =
      numberText(Number(node.dataset.count)) + (node.dataset.tail ?? "");
    const title = caption ? normalText(caption) : "Key figure";
    const obj = detailObject(
      node,
      route ? routeDetails[route][0] : title,
      route ? routeDetails[route][1] : value + " · " + context,
      { ready: 620, route, peers: caption ? [caption] : [] },
    );
    if (caption) {
      const item = detailObject(caption, obj.title, obj.text, {
        ready: 680,
        route,
        peers: [node],
      });
      if (item) obj.peers = [caption];
    }
  });
  article.querySelectorAll(".bars .item").forEach((node) => {
    const name = normalText(node.querySelector(".barlabel span"));
    const value = normalText(node.querySelector(".barlabel strong"));
    const region = index === 20 ? name : null;
    const detail =
      index === 20
        ? value + " per 1,000 people in 2024."
        : index === 18
          ? value + " per 1,000 people in 2024. " + context
          : value + " · " + context;
    detailObject(node, name, detail, {
      ready: Number(node.dataset.in) + 160,
      region,
    });
  });
  article
    .querySelectorAll(".legend > span:not(.wide)")
    .forEach((node, rank) => {
      const name = normalText(node),
        mode = cue.map;
      const count = DATA.states.filter(
        (s) => mapValue(s, mode) != null && mapStyle(s, mode).rank === rank,
      ).length;
      detailObject(
        node,
        name,
        count +
          " mapped " +
          (count === 1 ? "region" : "regions") +
          " in this range. " +
          context,
        { rank, ready: 940 },
      );
    });
  const legendNote = article.querySelector(".legend .wide");
  if (legendNote)
    detailObject(
      legendNote,
      "Census boundary coverage",
      normalText(legendNote),
      { ready: 940 },
    );

  const formulaParts = article.querySelectorAll(".formula > *");
  const formulaTexts =
    index === 19
      ? [
          ["Crude birth rate", "18.3 births per 1,000 population."],
          ["Crude death rate", "Subtract 6.4 deaths per 1,000 population."],
          [
            "Natural increase",
            "11.9 per 1,000 equals 1.19% before net migration.",
          ],
        ]
      : [
          [
            "The constant",
            "70 is the rounded numerator in this rule of thumb.",
          ],
          [
            "Annual growth rate",
            "Use 0.87 as a percentage number in the calculation.",
          ],
          [
            "Approximate doubling time",
            "About 80 years if the annual growth rate stays at 0.87%.",
          ],
        ];
  formulaParts.forEach((node, i) =>
    detailObject(node, ...formulaTexts[i], {
      ready: Number(node.dataset.in) + 170,
      peers: [...formulaParts].filter((el) => el !== node),
    }),
  );
  detailObject(
    article.querySelector(".delhi-photo"),
    "Delhi inset",
    cueDetail[6],
    { ready: 1260, left: true },
  );

  article
    .querySelectorAll(
      ".lead,.mapnote,.explain,.chartside h2,.chartside p:not(.metric),.chartside .chip",
    )
    .forEach((node) => {
      detailObject(
        node,
        node.matches("h2") ? normalText(node) : "How to read this",
        normalText(node) + " " + context,
        { ready: Math.max(500, Number(node.dataset.in ?? 0) + 150) },
      );
    });
}

function refreshInspectTargets(article, time) {
  for (const node of article.querySelectorAll("[data-inspect-ready]")) {
    if (!node.classList.contains("inspect-wait")) continue;
    if (time >= Number(node.dataset.inspectReady)) {
      node.classList.remove("inspect-wait");
      if (!node.hasAttribute("data-touch-shape"))
        node.setAttribute("tabindex", "0");
    }
  }
}

function mapConcept(mode, state) {
  const cue = cues[current];
  if (mode === "states" && regionRate[state?.name] != null)
    return {
      title: state.name,
      text:
        regionRate[state.name] +
        " natural increase per 1,000 population · India SRS 2024.",
      region: state.name,
      left: true,
    };
  if (["opening", "closing", "base", "delhi"].includes(mode) && state)
    return {
      title: mode === "delhi" ? "Delhi in the national map" : state.name,
      text:
        mode === "delhi"
          ? cueDetail[6]
          : (cueDetail[cue.legacyIndex] ?? cue.notes) +
            " Regional figures appear in the distribution chapter.",
      left: true,
      region: state.name,
    };
  return null;
}
export {
  clearDetail,
  detailObject,
  mapConcept,
  pinnedDetail,
  refreshInspectTargets,
  registerDetails,
  routeDetails,
  toggleDetail,
};

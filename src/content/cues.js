import { blue, cyan, gold, rose, violet, palettes } from "../ui/palette.js";
import {
  bars,
  dtm,
  legend,
  mapbody,
  metric,
  pyramid,
  series,
  side,
} from "../ui/charts.js";
import { DATA, TEAM } from "./data.js";
const T = {
  wpp: [
    "UN DESA · World Population Prospects 2024, medium variant",
    "https://population.un.org/wpp/",
  ],
  recent: [
    "World Bank WDI · India population, via FRED",
    "https://fred.stlouisfed.org/data/POPTOTINA647NWDB",
  ],
  density: [
    "Census 2011 · population density, RBI Table 8",
    "https://rbi.org.in/Scripts/PublicationsView.aspx?id=22796",
  ],
  ncp: [
    "National Commission on Population · 2011–2036 projections, Tables 8–9",
    "https://educationforallinindia.com/wp-content/uploads/2021/06/Population-Projection-Report-2011-2036-NATIONAL-COMMISSION-ON-POPULATION.pdf",
  ],
  srs: [
    "Registrar General of India · SRS Bulletin 2024, Table 1",
    "https://censusindia.mha.gov.in/nada/index.php/catalog/47150",
  ],
  srsReport: [
    "Registrar General of India · SRS Statistical Report 2024",
    "https://censusindia.mha.gov.in/nada/index.php/catalog/47152/study-description",
  ],
  nhm: [
    "National Health Mission · SRS mortality series",
    "https://nhm.gov.in/images/pdf/programmes/child-health/guidelines/index1.php?lang=1&level=2&lid=219&sublinkid=819",
  ],
  fertility: [
    "Ministry of Health and Family Welfare · Health and Family Welfare Statistics, Table B.2.5",
    "https://www.mohfw.gov.in/sites/default/files/Publication%20Health%20and%20Family%20Welfare%20Statistics%20in%20India%202023.pdf",
  ],
  migration: [
    "UN DESA · International Migrant Stock 2024",
    "https://www.un.org/development/desa/pd/content/International-migrant-stock",
  ],
  corridor: [
    "UN DESA · International Migrant Stock 2024, via PopulationPyramid.net",
    "https://www.populationpyramid.net/immigration-statistics/en/india/2024/",
  ],
  map: [
    "Natural Earth · generalized boundaries",
    "https://www.naturalearthdata.com/",
  ],
};
const chapterLabels = [
  "Overview",
  "Distribution",
  "Age & DTM",
  "Change & migration",
  "Future",
];
const CHAPTERS = TEAM.map(({ name, presenterLabel }, index) => [
  presenterLabel ?? name,
  chapterLabels[index],
]);
const hist = [
  [2015, 1.328],
  [2016, 1.3439],
  [2017, 1.3597],
  [2018, 1.3747],
  [2019, 1.389],
  [2020, 1.4026],
  [2021, 1.4142],
  [2022, 1.4254],
  [2023, 1.4381],
  [2024, 1.4509],
  [2025, 1.4639],
];
const forecast = [
  [2026, 1.476625576],
  [2030, 1.525138844],
  [2040, 1.622580039],
  [2050, 1.679589259],
  [2054, 1.692],
  [2100, 1.505],
];
function source(ref) {
  return (
    '<a href="' + ref[1] + '" target="_blank" rel="noopener">' + ref[0] + "</a>"
  );
}
const authoredCues = [
  {
    ch: 0,
    map: "opening",
    layout: "cover",
    tag: "A demographic profile",
    title: "India<br>Where people live",
    lead: "Population distribution and how it changes",
    refs: [T.map],
    notes:
      "Introduce the team. We’ll start with the national population, then look at where people live, how its age structure has changed and what drives future growth.",
  },
  {
    ch: 0,
    map: "base",
    layout: "map",
    tag: "Mid-2026 · UN projection",
    title: "India’s population",
    refs: [T.wpp, T.map],
    body: () =>
      mapbody(
        metric(1.4766, 3, "B", "About 147.66 crore people in mid-2026") +
          '<p class="mapnote" data-in="900">The map shows states and union territories. The national total uses the UN medium projection.</p>',
      ),
    notes:
      "The UN projects 1,476,625,576 people in mid-2026, or 147.66 crore. A crore is ten million.",
  },
  {
    ch: 0,
    map: "base",
    layout: "map",
    tag: "2025 to 2026 · UN projection",
    title: "Still growing",
    refs: [T.wpp, T.recent],
    body: () =>
      mapbody(
        metric(0.87, 2, "%", "Year-on-year population growth") +
          '<p class="mapnote" data-in="900">Around 12.76 million more people than in 2025.</p>',
      ),
    notes:
      "This is overall growth from about 1.464 billion in 2025 to 1.477 billion in 2026. Kaarim will show where that population is spread.",
  },

  {
    ch: 1,
    map: "mini",
    tag: "2015–2025 · India",
    title: "A decade of population growth",
    refs: [T.recent],
    body: () =>
      series(hist, {
        min: 0,
        max: 1.6,
        ticks: [0, 0.4, 0.8, 1.2, 1.6],
        unit: "Population (billions)",
        bar: true,
        dp: 2,
        labelIndices: [0, 3, 5, 8, 10],
      }) +
      side(
        '<p class="metric sm" data-count="135.84" data-dp="1" data-tail="M"></p><p>Increase from 2015 to 2025 (<b>+10.2%</b>).</p><p>2025 population: <b>1.46 billion</b>.</p><div class="chip">World grew +11.5% over 2015–2025 (7.38B → 8.23B).</div>',
      ),
    notes:
      "Read 1.33 billion in 2015 and 1.46 billion in 2025 (+135.8M, or +10.2% using (P2025 − P2015) / P2015 × 100). Over the same decade, world population grew about +11.5% (7.38B to 8.23B).",
  },
  {
    ch: 1,
    map: "density",
    layout: "map",
    tag: "2025 national · Census 2011 states",
    title: "Where is India crowded?",
    refs: [T.wpp, T.density, T.map],
    body: () =>
      mapbody(
        metric(492, 0, "", "People per km² nationwide in 2025") +
          legend(
            palettes.density.map((c, i) => [
              c,
              ["Under 150", "150–349", "350–599", "600–999", "1,000+"][i],
            ]),
            "States show Census 2011 density. Grey = boundaries differ.",
          ),
      ),
    notes:
      "Nationwide density reached about 492 people per km² of land area in 2025 (up from 382 in 2011). State colors show Census 2011 density: compare Bihar (1,106) and West Bengal (1,028) with Arunachal Pradesh (17).",
  },
  {
    ch: 1,
    map: "total",
    layout: "map",
    tag: "March 2026 · India government projection",
    title: "Which states have the most people?",
    refs: [T.ncp, T.map],
    body: () =>
      mapbody(
        metric(
          142.59,
          2,
          " cr",
          "National total in this government projection",
        ) +
          legend(
            palettes.total.map((c, i) => [
              c,
              ["Under 10M", "10–39.9M", "40–79.9M", "80–119.9M", "120M+"][i],
            ]),
          ) +
          '<p class="mapnote" data-in="1050">Uttar Pradesh 242.9M · Bihar 132.3M · Maharashtra 129.3M</p>',
      ),
    notes:
      "This government projection is based on Census 2011 and uses 1 March 2026 as the reference date. It is a different series from the UN midyear projection in Chapter 1. Show Uttar Pradesh, Bihar and Maharashtra. Next we zoom into Delhi.",
  },
  {
    ch: 1,
    map: "delhi",
    layout: "map",
    tag: "Delhi · Census 2011",
    title: "Zooming into Delhi",
    refs: [T.density, T.map],
    body: () =>
      mapbody(
        metric(
          11320,
          0,
          "",
          "People per km² in the National Capital Territory",
        ) +
          '<p class="mapnote" data-in="1100">The inset shows central New Delhi and nearby areas. Density is for the whole NCT.</p>',
      ) +
      '<img class="delhi-photo" data-zoom="700" src="' +
      DATA.delhi +
      '" alt="Delhi inset supplied by the team. Delhi Cantonment is highlighted beside New Delhi.">',
    notes:
      "The camera picks out Delhi from the all-India map. The team’s inset shows New Delhi in the capital territory. The 11,320 figure refers to the full National Capital Territory.",
  },
  {
    ch: 1,
    map: "rural",
    layout: "map",
    tag: "March 2026 · India government projection",
    title: "Most residents are rural",
    refs: [T.ncp, T.map],
    body: () =>
      mapbody(
        metric(
          100 - DATA.nationalUrban,
          2,
          "%",
          "Projected rural share nationwide",
        ) +
          legend(
            palettes.rural.map((c, i) => [
              c,
              ["Under 20%", "20–39%", "40–59%", "60–79%", "80%+"][i],
            ]),
          ) +
          '<p class="mapnote" data-in="1050">Bihar is projected to be about 87.5% rural.</p>',
      ),
    notes:
      "The colors show each state or territory’s projected rural share, calculated as total minus urban. Bihar is much more rural than Delhi.",
  },
  {
    ch: 1,
    map: "urban",
    layout: "map",
    tag: "March 2026 · India government projection",
    title: "Urbanization varies sharply",
    refs: [T.ncp, T.map],
    body: () =>
      mapbody(
        metric(
          DATA.nationalUrban,
          2,
          "%",
          "Projected urban share nationwide",
          cyan,
        ) +
          legend(
            palettes.urban.map((c, i) => [
              c,
              ["Under 20%", "20–39%", "40–59%", "60–79%", "80%+"][i],
            ]),
          ) +
          '<p class="mapnote" data-in="1050">Delhi is projected to be almost entirely urban.</p>',
      ),
    notes:
      "Rural and urban shares sum to 100% using the same source. Alam will now look at the age structure.",
  },

  ...["1970", "2026"].flatMap((year) => [
    {
      ch: 2,
      map: "mini",
      tag:
        year === "1970" ? "1970 · UN estimate" : "2026 · UN medium projection",
      title: "India’s population pyramid",
      refs: [
        T.wpp,
        [
          "Age-by-sex series via PopulationPyramid.net",
          "https://www.populationpyramid.net/india/" + year + "/",
        ],
      ],
      body: () =>
        pyramid(year) +
        side(
          "<h2>" +
            year +
            "</h2><p><b>" +
            (year === "1970" ? "545.9M" : "1,476.6M") +
            "</b> total population</p><p>" +
            (year === "1970"
              ? "Broad base: ages 0–14 made up about 41% of India.</p>" +
                '<div class="chip">Sex ratio: 106.7 · Dependency: 81.9 · Aged-child: 8.9</div>'
              : "The middle is wider. Ages 0–14 make up about 24%.</p><p>Both pyramids use the same scale.</p>" +
                '<div class="chip">Sex ratio: 106.4 · Dependency: 45.8 · Aged-child: 32.0</div>'),
        ),
      notes:
        year === "1970"
          ? "Describe the broad bottom and narrow top. Sex ratio is 106.7 males per 100 females; high dependency (81.9 per 100 workers) reflects the large youth share (0–14), calling for schools and child health."
          : "The absolute population is larger, while the share of younger people is smaller. The same horizontal scale makes the comparison meaningful. Dependency fell to 45.8 (more workers per dependent) while aged-child ratio rose from 8.9 to 32.0.",
    },
    ...[0, 1, 2].map((group) => ({
      ch: 2,
      map: "mini",
      tag: year + " · Population pyramid",
      title: [
        "Pre-reproductive ages",
        "Reproductive-age group",
        "Post-reproductive ages",
      ][group],
      refs: [T.wpp],
      body: () =>
        pyramid(year, group) +
        side(
          "<h2>" +
            ["Ages 0–14", "Ages 15–49", "Ages 50+"][group] +
            "</h2><p>" +
            [
              "Children entering later cohorts over time.",
              "The typical demographic reporting band for reproductive ages.",
              year === "1970"
                ? "The older age group makes up a significantly low number in 1970."
                : "Older age groups make up more of the pyramid in 2026.",
            ][group] +
            "</p>",
        ),
      notes:
        "Point out the highlighted band. These are illustrative age categories for reading the pyramid, and 15–49 is the usual reporting interval.",
    })),
  ]),
  {
    ch: 2,
    map: "mini",
    tag: "Demographic transition model",
    title: "India’s current stage",
    refs: [T.srs, T.srsReport],
    body: () =>
      dtm() +
      side(
        '<h2>Stage 4</h2><p>Birth and death rates are far lower than in the early transition.</p><p>Births still exceed deaths, so natural increase remains positive, but at a very slow rate.</p><div class="chip">The curves show a model. India’s states are at different points in the transition.</div>',
      ),
    notes:
      "The axes appear before the curves. This is our team’s national-level Stage 4 interpretation, not a formal UN designation. The next speaker will show actual 2024 rates and the differences between states.",
  },

  {
    ch: 3,
    map: "mini",
    tag: "India · 2024 vital rates",
    title: "Births outnumber deaths",
    refs: [T.srs],
    body: () =>
      bars(
        [
          ["Crude birth rate (CBR)", 18.3, "18.3", cyan],
          ["Crude death rate (CDR)", 6.4, "6.4", rose],
        ],
        20,
      ) +
      side(
        "<h2>Per 1,000 people</h2><p>Crude rates refer to the entire population in 2024.</p>",
      ),
    notes:
      "Start with the same year and denominator. Crude means the rates are not age-standardized.",
  },
  {
    ch: 3,
    map: "mini",
    tag: "India · 2024 natural increase",
    title: "The difference is natural increase",
    refs: [T.srs],
    body: () =>
      '<p class="formula"><span data-in="200">18.3</span> <span class="minus" data-in="510">− 6.4 = </span><b data-in="890">11.9</b></p><p class="explain" data-in="1060">That’s <strong>+1.19%</strong> from births and deaths alone.<br>Total population change also includes net migration.</p>',
    notes:
      "Births minus deaths equals 11.9 per thousand. Divide by 10 to write that as a percent.",
  },
  {
    ch: 3,
    map: "states",
    layout: "regional",
    tag: "India · 2024",
    title: "One country, different rates",
    refs: [T.srs, T.map],
    body: () =>
      bars(
        [
          ["Bihar", 20.8, "20.8", cyan],
          ["India", 11.9, "11.9", blue],
          ["Kerala", 3.9, "3.9", rose],
        ],
        25,
        true,
        "",
        "Natural increase per 1,000 population.",
      ),
    notes:
      "Use the published natural-growth column. Bihar and Kerala illustrate why a single national average cannot describe local change.",
  },
  {
    ch: 3,
    map: "mini",
    tag: "International migrant stocks · Mid-2024",
    title: "More emigrants than immigrants",
    refs: [T.migration],
    body: () =>
      bars(
        [
          ["Emigrants from India living abroad", 18.5, "18.5M", cyan],
          ["Immigrants living in India", 4.8, "4.8M", gold],
        ],
        20,
        false,
        "M",
      ) +
      side(
        '<p class="metric sm" data-count="3.9" data-dp="1" data-tail="×"></p><p>As many emigrants living abroad as immigrants in India.</p><div class="chip">A snapshot of where people lived at midyear.</div>',
      ),
    notes:
      "These stocks count people living outside their origin country at mid-2024, generally based on country of birth. Net migration is instead arrivals minus departures during a period.",
  },
  {
    ch: 3,
    map: "outbound",
    layout: "map",
    tag: "Selected emigrant stocks · Mid-2024",
    title: "From India to the world",
    refs: [T.corridor, T.map],
    body: () =>
      mapbody(
        '<p class="metric sm" data-count="3.17" data-dp="2" data-tail="M"></p><p class="metric-label" data-in="490">From India living in the United States</p><p class="metric sm" data-count="1.95" data-dp="2" data-tail="M" style="color:' +
          cyan +
          '"></p><p class="metric-label" data-in="720">From India living in Saudi Arabia</p>',
      ),
    notes:
      "The routes are representative origin-to-residence links. The curves do not show the path people traveled or movements during 2024.",
  },
  {
    ch: 3,
    map: "inbound",
    layout: "map",
    tag: "Selected immigrant stock · Mid-2024",
    title: "From Bangladesh to India",
    refs: [T.corridor, T.map],
    body: () =>
      mapbody(
        metric(2.29, 2, "M", "From Bangladesh living in India") +
          '<p class="mapnote" data-in="850">An example of migration within South Asia.</p>',
      ),
    notes:
      "The same distinction applies to the Bangladesh number. It is the size of the migrant population living in India. Santosh will look forward using fertility, mortality, and projections.",
  },

  {
    ch: 4,
    map: "mini",
    tag: "India · SRS fertility rates",
    title: "Fertility fell below replacement",
    refs: [T.fertility, T.srsReport],
    body: () =>
      series(
        [
          [2014, 2.3],
          [2020, 2],
          [2023, 1.9],
          [2024, 1.9],
        ],
        {
          min: 1.5,
          max: 2.55,
          ticks: [1.5, 1.75, 2, 2.25, 2.5],
          unit: "Births per woman",
          baseline: 2.1,
        },
      ) +
      side(
        '<h2>Total fertility rate</h2><p><b>1.9</b> births per woman in 2024.</p><div class="chip"><strong>RLF</strong> means replacement-level fertility, about 2.1 births per woman.</div>',
      ),
    notes:
      "The dashed line is the commonly used replacement benchmark of 2.1. Fertility below replacement can coexist with overall population growth because of age structure and population momentum.",
  },
  {
    ch: 4,
    map: "mini",
    tag: "India · SRS infant mortality",
    title: "More infants reach age one",
    refs: [T.nhm, T.srsReport],
    body: () =>
      series(
        [
          [2014, 39],
          [2018, 32],
          [2021, 27],
          [2023, 25],
          [2024, 24],
        ],
        {
          min: 0,
          max: 50,
          ticks: [0, 10, 20, 30, 40, 50],
          unit: "Infant deaths per 1,000 live births",
          color: blue,
        },
      ) +
      side(
        "<h2>Infant mortality rate</h2><p><b>39 → 24</b> deaths before age one per 1,000 live births, 2014–2024.</p>",
      ),
    notes:
      "Define IMR as deaths before the first birthday per 1,000 live births. Let the years and dots reveal before explaining the decline.",
  },
  {
    ch: 4,
    map: "mini",
    tag: "India · SRS under-five mortality",
    title: "Under-five mortality also fell",
    refs: [T.nhm, T.srsReport],
    body: () =>
      series(
        [
          [2014, 45],
          [2016, 39],
          [2021, 31],
          [2023, 29],
          [2024, 28],
        ],
        {
          min: 0,
          max: 50,
          ticks: [0, 10, 20, 30, 40, 50],
          unit: "Under-five deaths per 1,000 live births",
          color: violet,
        },
      ) +
      side(
        '<h2>Child mortality</h2><p><b>45 → 28</b> per 1,000 live births between 2014 and 2024.</p><div class="chip">Includes infant deaths.</div>',
      ),
    notes:
      "For this presentation child mortality refers to the under-five mortality rate. The chart includes the correct 2014 and 2016 values from the same SRS series.",
  },
  {
    ch: 4,
    map: "mini",
    tag: "Law of 70",
    title: "How long to double?",
    refs: [T.wpp, T.recent],
    body: () =>
      '<p class="formula"><span data-in="260">70</span> <span class="minus" data-in="580">÷ 0.87 ≈ </span><b data-in="900">80 years</b></p><p class="explain" data-in="1060">This estimate assumes <strong>0.87% annual growth</strong> continues. The UN projection allows growth to change over time.</p>',
    notes:
      "Use 0.87 as a percentage number, not 0.0087. This is a conditional approximation. Compare the result with the actual projection on the next cue.",
  },
  {
    ch: 4,
    map: "mini",
    tag: "UN medium projection",
    title: "Population growth slows",
    refs: [
      T.wpp,
      [
        "UN WPP 2024 Summary of Results · Figure 4.4",
        "https://population.un.org/wpp/assets/Files/WPP2024_Summary-of-Results.pdf",
      ],
    ],
    body: () =>
      series(forecast, {
        min: 1.4,
        max: 1.8,
        ticks: [1.4, 1.5, 1.6, 1.7, 1.8],
        unit: "Projected population (billions)",
        dp: 2,
        labels: ["1.48", "1.53", "1.62", "1.68", "1.69", "1.505"],
        labelIndices: [0, 2, 4, 5],
        tickEvery: 2,
      }) +
      side(
        '<h2>1.69 billion in 2054</h2><p>The medium projection falls to around <b>1.51 billion</b> by 2100.</p><div class="chip">2030: 1.53B · 2040: 1.62B · 2050: 1.68B</div>',
      ),
    notes:
      "The years shown are selected checkpoints. The line segments connect those checkpoints, rather than tracing every intervening year. India can keep growing for decades and still peak without doubling.",
  },
  {
    ch: 4,
    map: "closing",
    layout: "cover",
    tag: "India · Population distribution",
    title: "Where people live<br>keeps changing",
    lead: "Population growth varies by place. Age structure, births, deaths and migration shape how schools, healthcare, housing and jobs must adapt.",
    refs: [T.map],
    notes:
      "Summarize key findings and service-planning takeaways (schools for youth, jobs for working-age adults, healthcare for aging cohorts). If asked about dates, distinguish the 2011 census, 2024 vital and migrant estimates, 2025 density, and 2026–2100 projections.",
  },
];

const cues = [
  {
    ch: null,
    map: "team",
    layout: "team",
    tag: "India · Population distribution",
    title: "Meet the team",
    lead: "Five perspectives on where people live and how populations change.",
    body: () =>
      '<div class="team-roster">' +
      TEAM.map(
        ({ name, id, topic }, i) =>
          '<div class="roster-card" data-in="' +
          (130 + i * 110) +
          '"><strong>' +
          escapeText(name) +
          "</strong><span>" +
          escapeText(id || "Student ID pending") +
          "</span><p>" +
          escapeText(topic) +
          "</p></div>",
      ).join("") +
      "</div>",
    refs: [],
    notes:
      "Introduce each presenter and their part before moving to the atlas.",
  },
  ...authoredCues.map((cue, legacyIndex) => ({ ...cue, legacyIndex })),
  {
    ch: null,
    map: "closing",
    layout: "finale",
    tag: "India · Population distribution",
    title: "Thank you",
    body: () =>
      '<div class="finale-art" data-in="390"><strong>Five perspectives.<br>One population story.</strong><p>Questions and discussion</p><div class="finale-signal"><i></i> India population atlas</div></div>',
    refs: [T.map],
    notes: "Thank the audience and invite questions.",
  },
];
function escapeText(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}
export { CHAPTERS, cues, source };

const $ = (id) => document.getElementById(id);
const WIDTH = 1600,
  HEIGHT = 900,
  DURATION = 4600;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const stage = $("stage"),
  overlay = $("overlay"),
  labelBox = $("labels"),
  notes = $("notes");
const chapters = $("chapters");
export {
  $,
  DURATION,
  HEIGHT,
  WIDTH,
  chapters,
  labelBox,
  notes,
  overlay,
  reduced,
  stage,
};

import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS, cues } from "../src/content/cues.js";
import { TEAM } from "../src/content/data.js";

test("roster and finale bracket the original cues", () => {
  assert.equal(cues.length, 31);
  assert.equal(cues[0].title, "Meet the team");
  assert.equal(cues.at(-1).title, "Thank you");
  assert.deepEqual(
    cues.slice(1, -1).map((cue) => cue.legacyIndex),
    Array.from({ length: 30 }, (_, i) => i).filter((i) => i !== 6),
  );
  assert.equal(CHAPTERS[0][0], "Husanboy");
  const roster = [
    ["Husanboy", "24013204"],
    ["Kaarim", "22013186"],
    ["Alam", "26014346"],
    ["Azizbek", "22013143"],
    ["Santosh", "26013928"],
  ];
  assert.deepEqual(TEAM.map(({ name, id }) => [name, id]), roster);
  for (const [name, id] of roster) {
    assert.ok(cues[0].body().includes(`<strong>${name}</strong><span>${id}</span>`));
  }
  assert.equal(TEAM.length, CHAPTERS.length);
});

test("the remaining team review cues retain their content", () => {
  const authoredCue = (index) => cues.find(({ legacyIndex }) => legacyIndex === index);
  assert.match(authoredCue(4).body(), /492/);
  assert.doesNotMatch(authoredCue(9).body(), /Both pyramids use the same scale/);
  assert.match(authoredCue(12).body(), /significantly low number in 1970/);
  assert.match(authoredCue(13).body(), /Both pyramids use the same scale/);
  const stageCue = authoredCue(17);
  assert.equal(stageCue.title, "India’s current stage");
  assert.match(stageCue.body(), /<h2>Stage 4<\/h2>/);
  assert.match(stageCue.body(), /at a very slow rate/);
});

test("the population chart labels all eleven columns and shows its baseline", () => {
  const body = cues.find(({ title }) => title === "A decade of population growth").body();
  const labels = Array.from(
    body.matchAll(/data-peer="(\d+)" class="vl"[^>]*>(\d+\.\d{2})<\/text>/g),
    ([, year, value]) => [Number(year), value],
  );
  assert.deepEqual(labels.map(([year]) => year), Array.from({ length: 11 }, (_, i) => 2015 + i));
  assert.equal(labels[0][1], "1.33");
  assert.equal(labels.at(-1)[1], "1.46");
  assert.match(body, /class="lt"[^>]*>1\.25<\/text>/);
});

test("the natural-increase unit caption follows the ticks inside the bar chart", () => {
  const body = cues.find(({ legacyIndex }) => legacyIndex === 20).body();
  assert.match(
    body,
    /class="bars small"[\s\S]*class="ticks"[\s\S]*class="axis-caption"[^>]*>Natural increase per 1,000 population\.<\/p><\/div>$/,
  );
  assert.doesNotMatch(body, /top:560px/);
});

test("all authored cues can render their body and source links", () => {
  for (const cue of cues) {
    assert.ok(cue.title && cue.map && cue.notes);
    assert.ok(Array.isArray(cue.refs));
    if (cue.body) assert.doesNotMatch(cue.body(), /undefined|NaN/);
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { CHAPTERS, cues } from "../src/content/cues.js";
import { TEAM } from "../src/content/data.js";

test("roster and finale bracket the original cues", () => {
  assert.equal(cues.length, 32);
  assert.equal(cues[0].title, "Meet the team");
  assert.equal(cues.at(-1).title, "Thank you");
  assert.deepEqual(
    cues.slice(1, -1).map((cue) => cue.legacyIndex),
    Array.from({ length: 30 }, (_, i) => i),
  );
  assert.equal(CHAPTERS[0][0], "Khusanboy");
  assert.equal(TEAM.find(({ name }) => name === "Alam").id, "26014346");
  assert.equal(TEAM.find(({ name }) => name === "Azizbek").id, "22013143");
  assert.match(cues[0].body(), /22013143/);
  assert.match(cues[0].body(), /26014346/);
  assert.equal(TEAM.length, CHAPTERS.length);
});

test("team review updates on cues 6, 11, 14, 15, and 19", () => {
  assert.match(cues[5].body(), /492/);
  assert.doesNotMatch(cues[10].body(), /Both pyramids use the same scale/);
  assert.match(cues[13].body(), /significantly low number in 1970/);
  assert.match(cues[14].body(), /Both pyramids use the same scale/);
  assert.equal(cues[18].title, "India’s current stage");
  assert.match(cues[18].body(), /<h2>Stage 4<\/h2>/);
  assert.match(cues[18].body(), /at a very slow rate/);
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

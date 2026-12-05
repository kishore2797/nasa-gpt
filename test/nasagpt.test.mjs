import test from "node:test";
import assert from "node:assert/strict";

import {
  NasaDocumentIndex,
  formatCitation,
  tokenize,
} from "../backend/lib/retrieval.js";
import {
  SAMPLE_DOCS,
  answerQuery,
  clearQueryHistory,
  getDocument,
  getQueryHistory,
  indexDocument,
  listDocuments,
  search,
} from "../backend/data/nasagpt.js";

test("tokenize normalizes punctuation, removes stopwords, and preserves fallback tokens", () => {
  assert.deepEqual(tokenize(""), []);
  assert.deepEqual(tokenize("   ---   "), []);
  assert.deepEqual(
    tokenize("What is the Mars-Rover autonomous navigation for 2022?"),
    ["mars", "rover", "autonomous", "navigation", "2022"]
  );
  // When every token is a stopword, fallback retains raw tokens instead of returning empty
  assert.deepEqual(tokenize("to be or in"), ["to", "be", "or", "in"]);
});

test("NasaDocumentIndex validates, upserts, removes, and preserves accurate corpus statistics", () => {
  const idx = new NasaDocumentIndex([
    {
      id: "DOC-1",
      title: "Lunar Regolith Sintering",
      type: "technical",
      year: 2023,
      tags: ["lunar", "regolith"],
      summary: "Microwave sintering produces structural bricks on the lunar south pole.",
    },
  ]);

  assert.equal(idx.size, 1);

  // Re-indexing existing DOC-1 updates in-place without inflating document count
  idx.addDocument({
    id: "DOC-1",
    title: "Lunar Ice Extraction",
    type: "technical",
    year: 2024,
    tags: ["lunar", "water"],
    summary: "Thermal drills extract subsurface ice from permanently shadowed craters.",
  });
  assert.equal(idx.size, 1);
  assert.equal(idx.search("sintering").length, 0);
  assert.equal(idx.search("shadowed craters").length, 1);

  assert.equal(idx.removeDocument("DOC-1"), true);
  assert.equal(idx.removeDocument("DOC-1"), false);
  assert.equal(idx.size, 0);

  assert.throws(() => idx.addDocument({ id: "", title: "x" }), /non-empty string/);
  assert.throws(() => idx.addDocument({ id: "D2", title: "" }), /non-empty string/);
  assert.throws(
    () => idx.addDocument({ id: "D3", title: "Valid", year: 1800 }),
    /Invalid document year/
  );
});

test("BM25 ranking is deterministic, favors title/tag matches, and supports exact ID lookup", () => {
  const idx = new NasaDocumentIndex([
    {
      id: "A-100",
      title: "Deep Space Optical Communications",
      type: "technical",
      year: 2022,
      summary: "Laser downlink system tested alongside Mars telemetry relays.",
    },
    {
      id: "A-200",
      title: "Mars Rover Autonomous Navigation",
      type: "technical",
      year: 2022,
      tags: ["mars", "rover", "navigation"],
      summary: "Stereo hazard avoidance during Mars surface traversal.",
    },
  ]);

  const firstRun = idx.search("Mars navigation");
  const secondRun = idx.search("Mars navigation");
  assert.deepEqual(firstRun, secondRun);
  assert.equal(firstRun[0].id, "A-200");
  assert.equal(firstRun[0].relevance, 100);
  assert.ok(firstRun[0].score > firstRun[1].score);

  const byId = idx.search("A-100");
  assert.equal(byId.length, 1);
  assert.equal(byId[0].id, "A-100");
});

test("filtering by type, year range, and limit works cleanly with citation formatting", () => {
  const idx = new NasaDocumentIndex(SAMPLE_DOCS);

  const earthOnly = idx.search("satellite", {
    type: "earth_science",
    yearFrom: 2022,
    yearTo: 2023,
    limit: 5,
  });
  assert.ok(earthOnly.length >= 2);
  assert.ok(
    earthOnly.every(
      (hit) =>
        hit.type === "earth_science" && hit.year >= 2022 && hit.year <= 2023
    )
  );

  const limited = idx.search("mars", { limit: 1 });
  assert.equal(limited.length, 1);

  const expectedCitation = formatCitation(limited[0]);
  assert.deepEqual(limited[0].citation, expectedCitation);
  assert.match(limited[0].citation.tag, /^\[NTRS-\d+\]$/);
  assert.match(
    limited[0].citation.url,
    /^https:\/\/ntrs\.nasa\.gov\/citations\/NTRS-/
  );
});

test("answerQuery synthesizes grounded summaries with inline citations and handles misses", () => {
  const idx = new NasaDocumentIndex(SAMPLE_DOCS);

  const hitPayload = idx.answerQuery("volcano thermal monitoring");
  assert.ok(hitPayload.totalHits >= 1);
  assert.equal(hitPayload.results[0].id, "NTRS-005");
  assert.match(hitPayload.groundedSummary, /\[NTRS-005\]/);
  assert.equal(hitPayload.citations[0].id, "NTRS-005");

  const missPayload = idx.answerQuery("quantum warp drive propulsion");
  assert.equal(missPayload.totalHits, 0);
  assert.deepEqual(missPayload.citations, []);
  assert.match(missPayload.groundedSummary, /No matching NASA Technical Reports/);
});

test("nasagpt data module preserves compatibility API, query history, and edge cases", () => {
  clearQueryHistory();

  // Empty & whitespace queries return [] without crashing
  assert.deepEqual(search(""), []);
  assert.deepEqual(search("   "), []);
  assert.deepEqual(search(null), []);
  assert.throws(() => search(12345), /query must be a string/);

  const marsHits = search("Mars rover");
  assert.ok(marsHits.length >= 1);
  assert.equal(marsHits[0].id, "NTRS-001");
  assert.equal(typeof marsHits[0].relevance, "number");
  assert.ok(marsHits[0].relevance >= 1 && marsHits[0].relevance <= 100);
  assert.ok(marsHits[0].snippet.length > 0);

  const queryRes = answerQuery("SWOT river hydrology");
  assert.equal(queryRes.results[0].id, "NTRS-006");
  assert.match(queryRes.groundedSummary, /\[NTRS-006\]/);

  // Indexing a custom document via compatibility export
  const added = indexDocument({
    id: "NTRS-999",
    title: "Europa Clipper Ice-Penetrating Radar",
    type: "technical",
    year: 2024,
    tags: ["europa", "radar", "ice"],
    summary: "Dual-frequency radar sounder probing Europa subsurface ocean shells.",
  });
  assert.equal(added.id, "NTRS-999");
  assert.equal(getDocument("NTRS-999")?.title, "Europa Clipper Ice-Penetrating Radar");
  assert.ok(listDocuments().some((d) => d.id === "NTRS-999"));

  const customHits = search("Europa radar");
  assert.equal(customHits[0].id, "NTRS-999");

  const history = getQueryHistory();
  assert.ok(history.length >= 4);
  assert.equal(history[0].query, "Europa radar");
  assert.equal(history[0].topId, "NTRS-999");
});

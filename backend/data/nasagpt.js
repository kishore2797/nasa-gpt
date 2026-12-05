import { NasaDocumentIndex } from "../lib/retrieval.js";

export const SAMPLE_DOCS = [
  {
    id: "NTRS-001",
    title: "Mars Rover Autonomous Navigation",
    type: "technical",
    year: 2022,
    section: "Autonomy & Path Planning",
    tags: ["mars", "rover", "autonomy", "navigation", "stereo-vision"],
    summary:
      "Enhanced AutoNav stereo-vision hazard avoidance and real-time path planning for Mars surface rover traversal across rocky terrain.",
  },
  {
    id: "NTRS-002",
    title: "PIXL Spectrometer Calibration",
    type: "technical",
    year: 2021,
    section: "Instrumentation & Calibration",
    tags: ["pixl", "xrf", "spectrometer", "calibration", "perseverance"],
    summary:
      "Micro-focus X-ray fluorescence spectrometer radiometric and geometric calibration procedures for fine-scale Mars rock geochemistry.",
  },
  {
    id: "NTRS-003",
    title: "Earth Observation Climate Data",
    type: "earth_science",
    year: 2023,
    section: "Climate Telemetry & Archives",
    tags: ["earth", "climate", "satellite", "modis", "temperature", "precipitation"],
    summary:
      "Multi-decadal satellite Earth observation datasets combining sea surface temperature, aerosol optical depth, and global precipitation anomalies.",
  },
  {
    id: "NTRS-004",
    title: "AEGIS Target Selection Algorithm",
    type: "technical",
    year: 2020,
    section: "Onboard Science Autonomy",
    tags: ["aegis", "chemcam", "autonomous", "targeting", "computer-vision"],
    summary:
      "Autonomous Exploration for Gathering Increased Science (AEGIS) computer-vision rock detection and ChemCam laser target prioritization.",
  },
  {
    id: "NTRS-005",
    title: "SensorWeb Volcano Monitoring",
    type: "earth_science",
    year: 2022,
    section: "Hazard Response & Thermal Sensing",
    tags: ["volcano", "thermal", "sensorweb", "satellite", "eo-1", "eruption"],
    summary:
      "Autonomous space-to-ground SensorWeb alerting linking thermal anomaly detections to rapid satellite tasking over active volcanoes.",
  },
  {
    id: "NTRS-006",
    title: "SWOT Global Surface Water Hydrology",
    type: "earth_science",
    year: 2024,
    section: "Hydrology & Altimetry",
    tags: ["swot", "hydrology", "altimetry", "rivers", "lakes", "water"],
    summary:
      "Ka-band radar interferometry measurements of global river discharge, lake storage changes, and coastal ocean surface topography.",
  },
  {
    id: "NTRS-007",
    title: "JWST NIRCam Wavefront Sensing Pipeline",
    type: "technical",
    year: 2023,
    section: "Optical Alignment",
    tags: ["jwst", "nircam", "wavefront", "mirror", "optics"],
    summary:
      "Phase retrieval algorithms and primary mirror segment actuation workflows maintaining diffraction-limited infrared imaging.",
  },
];

const MAX_HISTORY_ENTRIES = 100;

export const defaultIndex = new NasaDocumentIndex(SAMPLE_DOCS);
let queries = [];

/**
 * Deterministic BM25 search over the NASA document index.
 * Preserves array return shape for UI compatibility while recording query history.
 *
 * @param {string} query
 * @param {object} [options]
 * @returns {Array<object>}
 */
export function search(query, options = {}) {
  const results = defaultIndex.search(query, options);
  queries.unshift({
    query: typeof query === "string" ? query : "",
    results: results.length,
    topId: results[0]?.id ?? null,
    timestamp: new Date().toISOString(),
  });
  if (queries.length > MAX_HISTORY_ENTRIES) {
    queries = queries.slice(0, MAX_HISTORY_ENTRIES);
  }
  return results;
}

/**
 * Run full grounded retrieval + citation synthesis query pipeline.
 *
 * @param {string} query
 * @param {object} [options]
 */
export function answerQuery(query, options = {}) {
  const payload = defaultIndex.answerQuery(query, options);
  queries.unshift({
    query: payload.query,
    results: payload.totalHits,
    topId: payload.results[0]?.id ?? null,
    timestamp: new Date().toISOString(),
  });
  if (queries.length > MAX_HISTORY_ENTRIES) {
    queries = queries.slice(0, MAX_HISTORY_ENTRIES);
  }
  return payload;
}

export function indexDocument(doc) {
  return defaultIndex.addDocument(doc);
}

export function getDocument(id) {
  return defaultIndex.getDocument(id);
}

export function listDocuments() {
  return defaultIndex.listDocuments();
}

export function getQueryHistory() {
  return [...queries];
}

export function clearQueryHistory() {
  queries = [];
}

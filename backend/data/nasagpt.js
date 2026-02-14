const SAMPLE_DOCS = [
  { id: 'NTRS-001', title: 'Mars Rover Autonomous Navigation', type: 'technical', year: 2022 },
  { id: 'NTRS-002', title: 'PIXL Spectrometer Calibration', type: 'technical', year: 2021 },
  { id: 'NTRS-003', title: 'Earth Observation Climate Data', type: 'earth_science', year: 2023 },
  { id: 'NTRS-004', title: 'AEGIS Target Selection Algorithm', type: 'technical', year: 2020 },
  { id: 'NTRS-005', title: 'SensorWeb Volcano Monitoring', type: 'earth_science', year: 2022 },
];
let queries = [];

export function search(query) {
  const q = query?.toLowerCase() || '';
  const results = SAMPLE_DOCS.filter(d =>
    d.title.toLowerCase().includes(q) || d.type.includes(q)
  ).map(d => ({ ...d, relevance: 70 + Math.floor(Math.random() * 30) }));
  queries.unshift({ query, results: results.length, timestamp: new Date().toISOString() });
  return results;
}

export function getQueryHistory() { return queries; }

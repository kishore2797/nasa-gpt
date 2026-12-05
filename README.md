# NASA-GPT / Earth Copilot

> **NASA-inspired** retrieval and citation search engine for NASA Technical Reports (NTRS) and Earth Science datasets. Ask natural-language questions and receive deterministic BM25-ranked documents, highlighted snippets, and canonical NTRS citations.

[![NASA](https://img.shields.io/badge/NASA-Inspired-0B3D91?style=flat-square)](https://www.nasa.gov)
[![Full Stack](https://img.shields.io/badge/Full%20Stack-React%20%2B%20Node.js-61DAFB?style=flat-square)](https://react.dev)

---

## Architecture

```mermaid
flowchart LR
  UI["React Search UI<br/>(frontend/src/App.jsx)"] -- "POST /api/nasagpt/search" --> API["Express Router<br/>(backend/routes/nasagpt.js)"]
  API --> Data["Corpus & Query History<br/>(backend/data/nasagpt.js)"]
  Data --> Engine["NasaDocumentIndex<br/>(backend/lib/retrieval.js)"]
  Engine --> Tok["Tokenizer & Stopword Filter"]
  Engine --> BM25["Multi-Field BM25 Scorer<br/>(title · tags · section · summary · type)"]
  Engine --> Cite["Snippet & [NTRS-xxx] Citation Builder"]
```

### Retrieval & Query Pipeline (`backend/lib/retrieval.js`)
- **Zero-dependency deterministic BM25**: Weighted multi-field scoring (`title` 3.0, `tags` 2.5, `section` 1.5, `summary` 1.2, `type` 1.0) with smoothed IDF, phrase match boost, and query-term coverage normalization (`relevance` 1–100%).
- **Grounded Citation Synthesis (`answerQuery`)**: Produces structured `[NTRS-xxx]` citations (`https://ntrs.nasa.gov/citations/...`) alongside an extractive summary of top hits.
- **Dynamic Document Indexing**: Supports upserting/re-indexing documents at runtime via `NasaDocumentIndex.addDocument()` or `POST /api/nasagpt/documents` while maintaining accurate document frequencies.
- **Metadata Filtering**: Filter by `type` (`technical`, `earth_science`), `yearFrom`, `yearTo`, and `limit`.

---

## Project Structure

```
nasa-gpt/
├── .github/workflows/ci.yml   # Node 24 automated CI workflow
├── README.md
├── USER_STORY.md
├── package.json               # Root scripts (test, backend, frontend)
├── backend/
│   ├── server.js              # Express API server (:3010)
│   ├── routes/nasagpt.js      # /search, /query, /documents, /history
│   ├── data/nasagpt.js        # Corpus, compatibility wrappers, bounded history
│   └── lib/retrieval.js       # Zero-dependency BM25 index & citation builder
├── frontend/
│   └── src/App.jsx            # Search UI and relevance cards
└── test/
    └── nasagpt.test.mjs       # Deterministic offline node:test suite
```

---

## Quick Start

### Prerequisites
- **Node.js** 20+ (CI runs on Node 24)

### Install & Run (Full Stack)

```bash
npm run install:all
npm run backend    # API at http://localhost:3010
npm run frontend   # UI  at http://localhost:5182
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/nasagpt/search` | Ranked document list (`{ query, type?, yearFrom?, yearTo?, limit? }`) |
| `POST` | `/api/nasagpt/query` | Full grounded retrieval payload with `citations` and `groundedSummary` |
| `GET` | `/api/nasagpt/documents` | List all indexed documents |
| `GET` | `/api/nasagpt/documents/:id` | Fetch a single document by ID |
| `POST` | `/api/nasagpt/documents` | Index or update a document (`{ id, title, type, year, summary, tags }`) |
| `GET` | `/api/nasagpt/history` | Recent search history (bounded to 100 entries) |
| `GET` | `/api/health` | Service health check |

---

## Sample Query Transcript

```json
POST /api/nasagpt/query
{ "query": "volcano thermal monitoring", "type": "earth_science" }

Response 200 OK:
{
  "query": "volcano thermal monitoring",
  "normalizedTerms": ["volcano", "thermal", "monitoring"],
  "totalHits": 1,
  "results": [
    {
      "id": "NTRS-005",
      "title": "SensorWeb Volcano Monitoring",
      "type": "earth_science",
      "year": 2022,
      "rank": 1,
      "relevance": 100,
      "citation": {
        "id": "NTRS-005",
        "tag": "[NTRS-005]",
        "label": "[NTRS-005] SensorWeb Volcano Monitoring (2022, earth_science)",
        "url": "https://ntrs.nasa.gov/citations/NTRS-005",
        "section": "Hazard Response & Thermal Sensing"
      }
    }
  ],
  "groundedSummary": "[NTRS-005] Autonomous space-to-ground SensorWeb alerting linking thermal anomaly detections to rapid satellite tasking over active volcanoes."
}
```

---

## Running Tests

Tests run completely offline with zero external dependencies or API keys:

```bash
npm test
# or directly:
node --test test/nasagpt.test.mjs
```

---

## License

Educational project inspired by NASA-GPT and Earth Copilot. Not affiliated with NASA.

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "how",
  "in",
  "into",
  "is",
  "it",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "was",
  "what",
  "when",
  "where",
  "which",
  "who",
  "with",
]);

/**
 * Tokenize text into normalized lowercase search terms.
 * Preserves technical identifiers and numbers while removing common stopwords
 * (unless every token in the input is a stopword).
 *
 * @param {string} text
 * @returns {string[]}
 */
export function tokenize(text) {
  if (typeof text !== "string" || text.trim().length === 0) {
    return [];
  }

  const rawTokens = text
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .match(/[a-z0-9]+/g);

  if (!rawTokens || rawTokens.length === 0) {
    return [];
  }

  const filtered = rawTokens.filter((token) => !STOPWORDS.has(token));
  return filtered.length > 0 ? filtered : rawTokens;
}

/**
 * Format a canonical NTRS-style citation for a document hit.
 *
 * @param {object} doc
 * @param {string} [section]
 * @returns {{ id: string, tag: string, label: string, url: string, type: string, year: number, section: string }}
 */
export function formatCitation(doc, section = doc.section || "Abstract") {
  const tag = `[${doc.id}]`;
  const url = doc.url || `https://ntrs.nasa.gov/citations/${encodeURIComponent(doc.id)}`;
  const label = `${tag} ${doc.title} (${doc.year}, ${doc.type})`;
  return {
    id: doc.id,
    tag,
    label,
    url,
    type: doc.type,
    year: doc.year,
    section,
  };
}

function buildSnippet(doc, queryTerms) {
  const source = doc.summary || doc.title;
  if (!source) {
    return "";
  }
  if (queryTerms.length === 0) {
    return source.slice(0, 160);
  }

  const lower = source.toLowerCase();
  let earliest = -1;
  for (const term of queryTerms) {
    const idx = lower.indexOf(term);
    if (idx !== -1 && (earliest === -1 || idx < earliest)) {
      earliest = idx;
    }
  }

  if (earliest <= 40) {
    return source.length > 180 ? `${source.slice(0, 177)}...` : source;
  }

  const start = Math.max(0, earliest - 35);
  const end = Math.min(source.length, start + 175);
  const prefix = start > 0 ? "..." : "";
  const suffix = end < source.length ? "..." : "";
  return `${prefix}${source.slice(start, end).trim()}${suffix}`;
}

function countTermFrequencies(tokens) {
  const counts = new Map();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}

/**
 * Deterministic BM25 multi-field document index for NASA technical reports and
 * Earth Science datasets.
 */
export class NasaDocumentIndex {
  #docs = new Map();
  #indexedEntries = new Map();
  #docFreq = new Map();
  #avgFieldLengths = { title: 1, tags: 1, section: 1, summary: 1, type: 1 };

  /**
   * @param {Array<object>} [initialDocs=[]]
   */
  constructor(initialDocs = []) {
    if (Array.isArray(initialDocs) && initialDocs.length > 0) {
      this.indexDocuments(initialDocs);
    }
  }

  /**
   * Validate and add or update a document in the index.
   *
   * @param {object} doc
   * @returns {object} Normalized document record
   */
  addDocument(doc) {
    if (!doc || typeof doc !== "object") {
      throw new Error("Document must be an object");
    }
    if (typeof doc.id !== "string" || doc.id.trim().length === 0) {
      throw new Error("Document id must be a non-empty string");
    }
    if (typeof doc.title !== "string" || doc.title.trim().length === 0) {
      throw new Error("Document title must be a non-empty string");
    }

    const year = doc.year ?? new Date().getUTCFullYear();
    if (!Number.isInteger(year) || year < 1950 || year > 2100) {
      throw new Error(`Invalid document year: ${year}`);
    }

    const normalized = {
      id: doc.id.trim(),
      title: doc.title.trim(),
      type:
        typeof doc.type === "string" && doc.type.trim().length > 0
          ? doc.type.trim()
          : "technical",
      year,
      summary: typeof doc.summary === "string" ? doc.summary.trim() : "",
      section: typeof doc.section === "string" ? doc.section.trim() : "Abstract",
      tags: Array.isArray(doc.tags)
        ? doc.tags.map((t) => String(t).trim()).filter(Boolean)
        : [],
      url:
        typeof doc.url === "string" && doc.url.trim().length > 0
          ? doc.url.trim()
          : `https://ntrs.nasa.gov/citations/${encodeURIComponent(doc.id.trim())}`,
    };

    this.#docs.set(normalized.id, normalized);
    this.#rebuildInvertedIndex();
    return { ...normalized, tags: [...normalized.tags] };
  }

  /**
   * Index multiple documents cleanly in a single rebuild pass.
   *
   * @param {Array<object>} docs
   */
  indexDocuments(docs) {
    if (!Array.isArray(docs)) {
      throw new Error("docs must be an array");
    }
    for (const doc of docs) {
      if (!doc || typeof doc !== "object") {
        throw new Error("Each document must be an object");
      }
      if (typeof doc.id !== "string" || !doc.id.trim()) {
        throw new Error("Document id must be a non-empty string");
      }
      if (typeof doc.title !== "string" || !doc.title.trim()) {
        throw new Error("Document title must be a non-empty string");
      }
      const year = doc.year ?? new Date().getUTCFullYear();
      if (!Number.isInteger(year) || year < 1950 || year > 2100) {
        throw new Error(`Invalid document year: ${year}`);
      }
      const id = doc.id.trim();
      this.#docs.set(id, {
        id,
        title: doc.title.trim(),
        type:
          typeof doc.type === "string" && doc.type.trim()
            ? doc.type.trim()
            : "technical",
        year,
        summary: typeof doc.summary === "string" ? doc.summary.trim() : "",
        section: typeof doc.section === "string" ? doc.section.trim() : "Abstract",
        tags: Array.isArray(doc.tags)
          ? doc.tags.map((t) => String(t).trim()).filter(Boolean)
          : [],
        url:
          typeof doc.url === "string" && doc.url.trim()
            ? doc.url.trim()
            : `https://ntrs.nasa.gov/citations/${encodeURIComponent(id)}`,
      });
    }
    this.#rebuildInvertedIndex();
  }

  removeDocument(id) {
    if (typeof id !== "string" || !id.trim()) {
      return false;
    }
    const deleted = this.#docs.delete(id.trim());
    if (deleted) {
      this.#rebuildInvertedIndex();
    }
    return deleted;
  }

  getDocument(id) {
    if (typeof id !== "string") {
      return null;
    }
    const doc = this.#docs.get(id.trim());
    return doc ? { ...doc, tags: [...doc.tags] } : null;
  }

  listDocuments() {
    return [...this.#docs.values()]
      .map((doc) => ({ ...doc, tags: [...doc.tags] }))
      .sort((a, b) => b.year - a.year || a.id.localeCompare(b.id));
  }

  get size() {
    return this.#docs.size;
  }

  #rebuildInvertedIndex() {
    this.#indexedEntries.clear();
    this.#docFreq.clear();

    const totals = { title: 0, tags: 0, section: 0, summary: 0, type: 0 };

    for (const [id, doc] of this.#docs) {
      const fields = {
        title: tokenize(doc.title),
        tags: tokenize(doc.tags.join(" ")),
        section: tokenize(doc.section),
        summary: tokenize(doc.summary),
        type: tokenize(doc.type),
      };

      const tf = {
        title: countTermFrequencies(fields.title),
        tags: countTermFrequencies(fields.tags),
        section: countTermFrequencies(fields.section),
        summary: countTermFrequencies(fields.summary),
        type: countTermFrequencies(fields.type),
      };

      const uniqueTerms = new Set([
        ...fields.title,
        ...fields.tags,
        ...fields.section,
        ...fields.summary,
        ...fields.type,
        ...tokenize(doc.id),
      ]);

      for (const term of uniqueTerms) {
        this.#docFreq.set(term, (this.#docFreq.get(term) ?? 0) + 1);
      }

      for (const key of Object.keys(totals)) {
        totals[key] += fields[key].length;
      }

      this.#indexedEntries.set(id, { doc, fields, tf, uniqueTerms });
    }

    const n = Math.max(1, this.#docs.size);
    for (const key of Object.keys(totals)) {
      this.#avgFieldLengths[key] = Math.max(1, totals[key] / n);
    }
  }

  /**
   * Search indexed documents using weighted multi-field BM25 ranking.
   *
   * @param {string} query
   * @param {object} [options]
   * @param {string} [options.type]
   * @param {number} [options.yearFrom]
   * @param {number} [options.yearTo]
   * @param {number} [options.limit=10]
   * @returns {Array<object>}
   */
  search(query, options = {}) {
    if (query !== undefined && query !== null && typeof query !== "string") {
      throw new Error("query must be a string");
    }

    const rawQuery = (query ?? "").trim();
    if (!rawQuery) {
      return [];
    }

    const {
      type = null,
      yearFrom = null,
      yearTo = null,
      limit = 10,
    } = options;

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new Error("limit must be an integer between 1 and 100");
    }

    const queryTerms = [...new Set(tokenize(rawQuery))];
    if (queryTerms.length === 0) {
      return [];
    }

    const lowerRaw = rawQuery.toLowerCase();
    const totalDocs = Math.max(1, this.#docs.size);
    const k1 = 1.2;
    const b = 0.75;
    const fieldWeights = {
      title: 3.0,
      tags: 2.5,
      section: 1.5,
      summary: 1.2,
      type: 1.0,
    };

    const scored = [];

    for (const entry of this.#indexedEntries.values()) {
      const { doc, fields, tf } = entry;

      if (type && doc.type !== type) {
        continue;
      }
      if (Number.isInteger(yearFrom) && doc.year < yearFrom) {
        continue;
      }
      if (Number.isInteger(yearTo) && doc.year > yearTo) {
        continue;
      }

      let bm25Score = 0;
      const matchedTerms = [];

      // Exact document ID match gets a strong deterministic boost
      if (doc.id.toLowerCase() === lowerRaw) {
        bm25Score += 8.0;
        matchedTerms.push(doc.id.toLowerCase());
      }

      for (const term of queryTerms) {
        const df = this.#docFreq.get(term) ?? 0;
        if (df === 0) {
          continue;
        }
        // Standard Lucene/BM25+ smoothed non-negative IDF
        const idf = Math.log(1 + (totalDocs - df + 0.5) / (df + 0.5));
        let termScore = 0;

        for (const [fieldName, weight] of Object.entries(fieldWeights)) {
          const freq = tf[fieldName].get(term) ?? 0;
          if (freq === 0) {
            continue;
          }
          const dl = fields[fieldName].length;
          const avgDl = this.#avgFieldLengths[fieldName];
          const norm = freq + k1 * (1 - b + b * (dl / avgDl));
          termScore += weight * idf * ((freq * (k1 + 1)) / norm);
        }

        if (termScore > 0) {
          bm25Score += termScore;
          matchedTerms.push(term);
        }
      }

      if (bm25Score <= 0) {
        continue;
      }

      // Bonus when multi-word phrase appears verbatim in title or summary
      if (queryTerms.length > 1) {
        if (doc.title.toLowerCase().includes(lowerRaw)) {
          bm25Score += 2.5;
        } else if (doc.summary.toLowerCase().includes(lowerRaw)) {
          bm25Score += 1.0;
        }
      }

      // Coverage bonus for matching a higher fraction of query terms
      const coverage = matchedTerms.length / queryTerms.length;
      bm25Score *= 0.65 + 0.35 * coverage;

      scored.push({
        doc,
        score: Number(bm25Score.toFixed(6)),
        matchedTerms: [...new Set(matchedTerms)],
        coverage,
      });
    }

    scored.sort(
      (a, b) =>
        b.score - a.score ||
        b.doc.year - a.doc.year ||
        a.doc.id.localeCompare(b.doc.id)
    );

    const topResults = scored.slice(0, limit);
    const maxScore = topResults[0]?.score ?? 1;

    return topResults.map(({ doc, score, matchedTerms, coverage }, index) => {
      // Map top score + coverage to deterministic 1..100 integer percentage
      const relative = maxScore > 0 ? score / maxScore : 0;
      const relevance = Math.max(
        1,
        Math.min(100, Math.round(relative * 70 + coverage * 30))
      );

      return {
        id: doc.id,
        title: doc.title,
        type: doc.type,
        year: doc.year,
        section: doc.section,
        summary: doc.summary,
        tags: [...doc.tags],
        url: doc.url,
        rank: index + 1,
        score,
        relevance,
        matchedTerms,
        snippet: buildSnippet(doc, matchedTerms),
        citation: formatCitation(doc),
      };
    });
  }

  /**
   * Execute the full retrieval + grounded citation synthesis pipeline.
   *
   * @param {string} query
   * @param {object} [options]
   */
  answerQuery(query, options = {}) {
    const normalizedTerms = tokenize(query ?? "");
    const results = this.search(query, options);
    const citations = results.map((hit) => hit.citation);

    const groundedSummary =
      results.length === 0
        ? `No matching NASA Technical Reports or Earth Science records found for "${(query ?? "").trim()}".`
        : results
            .slice(0, 3)
            .map((hit) => `${hit.citation.tag} ${hit.snippet}`)
            .join(" ");

    return {
      query: (query ?? "").trim(),
      normalizedTerms,
      totalHits: results.length,
      results,
      citations,
      groundedSummary,
    };
  }
}

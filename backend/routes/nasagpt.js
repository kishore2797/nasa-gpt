import { Router } from "express";
import {
  answerQuery,
  getDocument,
  getQueryHistory,
  indexDocument,
  listDocuments,
  search,
} from "../data/nasagpt.js";

const router = Router();

router.post("/search", (req, res) => {
  try {
    const { query, type, yearFrom, yearTo, limit } = req.body ?? {};
    const results = search(query, { type, yearFrom, yearTo, limit });
    return res.json(results);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

router.post("/query", (req, res) => {
  try {
    const { query, type, yearFrom, yearTo, limit } = req.body ?? {};
    const payload = answerQuery(query, { type, yearFrom, yearTo, limit });
    return res.json(payload);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

router.get("/documents", (req, res) => {
  return res.json(listDocuments());
});

router.get("/documents/:id", (req, res) => {
  const doc = getDocument(req.params.id);
  if (!doc) {
    return res.status(404).json({ error: `Document not found: ${req.params.id}` });
  }
  return res.json(doc);
});

router.post("/documents", (req, res) => {
  try {
    const created = indexDocument(req.body);
    return res.status(201).json(created);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
});

router.get("/history", (req, res) => res.json(getQueryHistory()));

export default router;

import { Router } from 'express';
import { search, getQueryHistory } from '../data/nasagpt.js';
const router = Router();

router.post('/search', (req, res) => res.json(search(req.body.query)));
router.get('/history', (req, res) => res.json(getQueryHistory()));

export default router;

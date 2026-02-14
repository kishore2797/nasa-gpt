import express from 'express';
import cors from 'cors';
import nasagptRoutes from './routes/nasagpt.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/nasagpt', nasagptRoutes);
app.get('/api/health', (req, res) => res.json({ status: 'ok', service: 'NASA-GPT API' }));

app.listen(process.env.PORT || 3010, () => console.log('🔍 NASA-GPT API :3010'));

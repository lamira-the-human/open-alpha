import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(__dirname, '..', '.env') });

import authRoutes from './routes/auth.js';
import tutorRoutes from './routes/tutor.js';
import coachRoutes from './routes/coach.js';
import progressRoutes from './routes/progress.js';
import parentRoutes from './routes/parent.js';
import { handleFractionPractice } from './services/fraction-handler.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Let the shared practice handler parse the original JSON. Express's global
// parser would otherwise discard its formatting and return unrelated errors.
const fractionPath = '/api/fractions/practice';
const fractionBodyError: express.ErrorRequestHandler = (error, _req, res, next) => {
  if (error.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request too large' });
    return;
  }
  next(error);
};
app.post(fractionPath, express.raw({ type: () => true, limit: 1024 }), fractionBodyError);
app.all(fractionPath, async (req, res, next) => {
  try {
    const response = await handleFractionPractice(new Request('http://localhost/api/fractions/practice', {
      method: req.method,
      ...(Buffer.isBuffer(req.body) ? { body: req.body.toString('utf8') } : {}),
    }));
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.status(response.status).send(await response.text());
  } catch (error) {
    next(error);
  }
});

app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/tutor', tutorRoutes);
app.use('/api/coach', coachRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/parent', parentRoutes);

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Open Alpha backend running on port ${PORT}`);
});

export default app;

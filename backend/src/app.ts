import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { db } from './config/db';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/health/db', async (_req, res) => {
  try {
    await db.raw('SELECT 1');
    res.json({ db: 'connected' });
  } catch {
    res.status(500).json({ db: 'failed' });
  }
});

app.use('/api', routes);

app.use(errorHandler);

export default app;
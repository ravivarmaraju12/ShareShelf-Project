import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { ITEM_IMAGE_URL_PREFIX } from './common/constants';
import { env } from './config/env';
import { db } from './config/db';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());
app.use(morgan('dev'));

// Item images are public files with random names. KYC documents are NEVER served like this.
app.use(
  ITEM_IMAGE_URL_PREFIX,
  (_req, res, next) => {
    // helmet sets same-origin by default, which would stop the Angular app (another origin) from showing the images.
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(path.resolve(env.ITEM_IMAGE_DIR), {
    dotfiles: 'deny',
    index: false,
    maxAge: '7d',
    immutable: true,
  }),
);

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
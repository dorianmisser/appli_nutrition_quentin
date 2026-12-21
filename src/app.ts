import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import authRouter from './routes/auth.routes';
import meRouter from './routes/me.routes';
import productsRouter from './routes/products.routes';

/** Application Express, sans démarrage du serveur : utilisée par index.ts et par les tests. */
export function createApp() {
  const app = express();
  app.set('trust proxy', 'loopback');
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.use('/api/products', productsRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/me', meRouter);

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(error);
    res.status(500).json({ message: 'Erreur du serveur. Réessayez dans un instant.' });
  });

  return app;
}

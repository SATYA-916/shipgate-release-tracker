import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import releasesRouter from './routes/releases.js';
import incidentsRouter from './routes/incidents.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Build and configure the Express application without binding a network port.
 */
export function createApp({ clientOrigin } = {}) {
  const app = express();

  app.use(
    cors({
      origin: clientOrigin || true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const dbConnected = mongoose.connection.readyState === 1;
    res.json({
      status: dbConnected ? 'ok' : 'degraded',
      service: 'shipgate-api',
      database: dbConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/releases', releasesRouter);
  app.use('/api/incidents', incidentsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

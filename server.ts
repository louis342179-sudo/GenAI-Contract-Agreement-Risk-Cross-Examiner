import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import auditHandler from './api/audit.ts';
import healthHandler from './api/health.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (req, res) => {
    healthHandler(req, res);
  });

  app.post('/api/audit', async (req, res) => {
    try {
      await auditHandler(req, res);
    } catch (error) {
      console.error('Unhandled error in /api/audit:', error);
      if (!res.headersSent) {
        res.status(500).json({
          errorCode: 'INTERNAL_ERROR',
          message: 'Server failed to process contract audit.',
        });
      }
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ClauseShield India server listening on http://0.0.0.0:${port}`);
  });
}

startServer();

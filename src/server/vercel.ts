import "dotenv/config";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import compression from "compression";

import fs from "fs";
import path from "path";
import apiRouter from './api';
import { renderSeoHtml } from './seoHtml';

const app = express();

// Compress JSON/API payloads for faster mobile network delivery
app.use(compression({ level: 6, threshold: 1024 }));

// Enable CORS for all domains (Cross-origin frontends, Vercel, Custom Domains, etc.)
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
}));

app.use(cookieParser());
app.use(express.json({
  limit: '20mb',
  verify: (req: any, _res, buf) => {
    req.rawBody = buf;
  },
}));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

app.get("/api/health", (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.json({ status: "ok", time: new Date() });
});

// Mount router under /api
app.use('/api', apiRouter);

// Browser HTML page navigation SSR SEO injector (preserves API JSON endpoints)
app.get('*', async (req, res, next) => {
  const p = (req.originalUrl || req.path || '/').split('?')[0];
  const accept = String(req.headers.accept || '');
  const wantsHtml = !accept || accept.includes('text/html') || accept.includes('*/*');
  if (
    p === '/api' ||
    p.startsWith('/api/') ||
    p === '/sitemap.xml' ||
    p === '/robots.txt' ||
    /\.[a-zA-Z0-9]{1,8}$/.test(p) ||
    !wantsHtml
  ) {
    return next();
  }

  const candidatePaths = [
    path.join(process.cwd(), 'dist', 'index.html'),
    path.join(process.cwd(), 'index.html'),
  ];
  const templatePath = candidatePaths.find((candidate) => fs.existsSync(candidate));
  if (!templatePath) {
    return next();
  }

  try {
    const templateHtml = fs.readFileSync(templatePath, 'utf-8');
    const { statusCode, noIndex, html } = await renderSeoHtml(req, templateHtml);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    if (noIndex) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    res.status(statusCode).send(html);
  } catch (err) {
    next(err);
  }
});

// Fallback mount under / for relative serverless routing
app.use('/', (req, res, next) => {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return next();
  }
  next();
}, apiRouter);

// Catch-all for undefined /api/* routes
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `API route ${req.method} ${req.path} not found.` });
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[Vercel Serverless Error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

export default app;

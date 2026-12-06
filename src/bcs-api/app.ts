import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import multer from 'multer';
import { BcsDatabase } from './db.js';
import { CsvValidationError } from './csvParser.js';
import { createBcsApiRouter } from './routes.js';

export interface BcsApiServerInstance {
  app: Express;
  db: BcsDatabase;
}

export function createBcsApiApp(dbPath?: string): BcsApiServerInstance {
  const db = new BcsDatabase(dbPath);
  const app = express();

  app.disable('x-powered-by');

  const allowedOriginsEnv = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: allowedOriginsEnv.length > 0 ? allowedOriginsEnv : '*',
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept'],
    })
  );

  // Enforce UTF-8 JSON charset on every JSON response so Bengali text renders cleanly everywhere
  app.use((_req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json.bind(res);
    res.json = ((body?: unknown) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return originalJson(body);
    }) as Response['json'];
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
      service: 'BCS Preliminary MCQ REST API',
      runtime: 'Node.js + Express + SQLite',
      totalQuestions: db.getTotalQuestionsCount(),
      endpoints: [
        { method: 'GET', path: '/api/health', description: 'API and SQLite health status' },
        { method: 'POST', path: '/api/upload-csv', description: 'Upload and bulk-upsert BCS MCQ CSV file' },
        { method: 'GET', path: '/api/subjects', description: 'List unique subjects with question counts' },
        {
          method: 'GET',
          path: '/api/questions',
          description: 'Paginated questions for FlatList (page, limit, subject, search, mode=practice|exam)',
        },
        {
          method: 'POST',
          path: '/api/exam/submit',
          description: 'Score BCS exam (+1 correct, -0.5 wrong, 0 skipped) with review & Markdown explanations',
        },
      ],
    });
  });

  app.use('/api', createBcsApiRouter(db));

  // 404 handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: 'Endpoint not found.',
      path: req.originalUrl,
      method: req.method,
    });
  });

  // Centralized error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof CsvValidationError) {
      res.status(err.statusCode).json({
        success: false,
        error: err.message,
        ...(err.details.length > 0 ? { details: err.details } : {}),
      });
      return;
    }

    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'CSV file is too large. Maximum allowed file size is 15 MB.'
          : err.field || err.message || 'Invalid file upload.';
      res.status(status).json({
        success: false,
        error: message,
      });
      return;
    }

    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({
        success: false,
        error: 'Malformed JSON request body.',
      });
      return;
    }

    console.error('[BCS API Error]:', err);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
    });
  });

  return { app, db };
}

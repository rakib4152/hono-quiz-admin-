import 'dotenv/config';
import { createBcsApiApp } from './src/bcs-api/app.js';

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const { app, db } = createBcsApiApp();

const server = app.listen(PORT, HOST, () => {
  console.log(`[BCS MCQ API] Listening on http://${HOST}:${PORT}`);
});

function shutdown(signal: string) {
  console.log(`[BCS MCQ API] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

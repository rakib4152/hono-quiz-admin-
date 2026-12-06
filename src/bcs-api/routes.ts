import path from 'node:path';
import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { BcsDatabase, type QuestionRow } from './db.js';
import { parseBcsCsv } from './csvParser.js';

const MAX_CSV_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_CSV_MIME_TYPES = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'text/plain',
  'application/octet-stream',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_CSV_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();
    if (ext !== '.csv' && !ALLOWED_CSV_MIME_TYPES.has(mime)) {
      cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'Only .csv files are accepted.'));
      return;
    }
    cb(null, true);
  },
});

const QuestionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  subject: z.string().trim().max(200).optional(),
  search: z.string().trim().max(200).optional(),
  mode: z.enum(['practice', 'exam']).default('practice'),
});

const ExamAnswerItemSchema = z.object({
  id: z.coerce.number().int().positive(),
  selectedOption: z.union([z.string(), z.null(), z.undefined()]).optional(),
});

const ExamSubmitBodySchema = z.union([
  z.array(ExamAnswerItemSchema).min(1, 'At least one answer item is required.').max(500),
  z.object({
    answers: z.array(ExamAnswerItemSchema).min(1, 'At least one answer item is required.').max(500),
  }),
]);

function normalizeSelectedOption(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const trimmed = raw.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed : null;
}

export function createBcsApiRouter(db: BcsDatabase): Router {
  const router = Router();

  // Health & stats probe
  router.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      status: 'ok',
      database: 'sqlite',
      totalQuestions: db.getTotalQuestionsCount(),
      timestamp: new Date().toISOString(),
    });
  });

  /**
   * POST /api/upload-csv
   * Accepts a `.csv` file via multipart/form-data (`file` or `csv` field),
   * parses UTF-8 Bengali/English rows preserving Markdown newlines, and bulk-upserts into SQLite.
   */
  router.post(
    '/upload-csv',
    upload.fields([
      { name: 'file', maxCount: 1 },
      { name: 'csv', maxCount: 1 },
    ]),
    (req: Request, res: Response, next: NextFunction) => {
      try {
        const filesMap = req.files as Record<string, Express.Multer.File[]> | undefined;
        const uploadedFile = filesMap?.file?.[0] || filesMap?.csv?.[0];

        if (!uploadedFile) {
          res.status(400).json({
            success: false,
            error: 'Missing CSV file. Send a multipart/form-data upload under the "file" field.',
          });
          return;
        }

        const ext = path.extname(uploadedFile.originalname || '').toLowerCase();
        if (ext && ext !== '.csv') {
          res.status(400).json({
            success: false,
            error: 'Invalid file extension. Please upload a .csv file.',
          });
          return;
        }

        const parsed = parseBcsCsv(uploadedFile.buffer);
        const totalInserted = db.upsertQuestionsBulk(parsed.rows);

        res.status(200).json({
          success: true,
          totalInserted,
          ...(parsed.errors.length > 0
            ? {
                skippedRows: parsed.errors.length,
                rowErrors: parsed.errors.slice(0, 25),
              }
            : {}),
        });
      } catch (err) {
        next(err);
      }
    }
  );

  /**
   * GET /api/subjects
   * Returns all unique Subject values along with total question count per subject.
   */
  router.get('/subjects', (_req: Request, res: Response, next: NextFunction) => {
    try {
      const subjects = db.getSubjectsSummary();
      const totalQuestions = subjects.reduce((sum, s) => sum + s.questionCount, 0);

      res.status(200).json({
        success: true,
        data: subjects,
        totalSubjects: subjects.length,
        totalQuestions,
      });
    } catch (err) {
      next(err);
    }
  });

  /**
   * GET /api/questions
   * Optimized for mobile FlatList infinite scroll.
   * Query params: page (default 1), limit (default 20, max 100), subject, search, mode ('practice' | 'exam').
   * When mode=exam, omits correct_option, correct_answer, and detailed_explanation.
   */
  router.get('/questions', (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsedQuery = QuestionsQuerySchema.safeParse({
        page: req.query.page,
        limit: req.query.limit,
        subject: typeof req.query.subject === 'string' && req.query.subject.trim() !== '' ? req.query.subject : undefined,
        search: typeof req.query.search === 'string' && req.query.search.trim() !== '' ? req.query.search : undefined,
        mode: typeof req.query.mode === 'string' && req.query.mode.trim() !== '' ? req.query.mode.trim().toLowerCase() : undefined,
      });

      if (!parsedQuery.success) {
        res.status(400).json({
          success: false,
          error: 'Invalid query parameters.',
          details: parsedQuery.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }

      const result = db.queryQuestionsPaginated(parsedQuery.data);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  /**
   * POST /api/exam/submit
   * Accepts [{ "id": 1, "selectedOption": "B" }, ...] (or { "answers": [...] }).
   * Calculates BCS score (+1 correct, -0.5 wrong, 0 skipped) and returns summary + full review.
   */
  router.post('/exam/submit', (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsedBody = ExamSubmitBodySchema.safeParse(req.body);
      if (!parsedBody.success) {
        res.status(400).json({
          success: false,
          error: 'Invalid submission payload. Expected an array of { id, selectedOption } objects.',
          details: parsedBody.error.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        });
        return;
      }

      const rawAnswers = Array.isArray(parsedBody.data)
        ? parsedBody.data
        : parsedBody.data.answers;

      // Deduplicate submitted question IDs while preserving submission order (last answer wins)
      const submittedMap = new Map<number, string | null>();
      const orderedIds: number[] = [];
      for (const item of rawAnswers) {
        if (!submittedMap.has(item.id)) {
          orderedIds.push(item.id);
        }
        submittedMap.set(item.id, normalizeSelectedOption(item.selectedOption));
      }

      const foundQuestions = db.getQuestionsByIds(orderedIds);
      const questionById = new Map<number, QuestionRow>(foundQuestions.map((q) => [q.id, q]));

      let correctCount = 0;
      let wrongCount = 0;
      let skippedCount = 0;
      const notFoundIds: number[] = [];

      const review: Array<{
        id: number;
        sl: number;
        subject: string;
        question: string;
        option_a: string;
        option_b: string;
        option_c: string;
        option_d: string;
        selectedOption: string | null;
        correct_option: 'A' | 'B' | 'C' | 'D';
        correct_answer: string;
        detailed_explanation: string;
        status: 'correct' | 'wrong' | 'skipped';
        scoreDelta: number;
      }> = [];

      for (const qId of orderedIds) {
        const question = questionById.get(qId);
        if (!question) {
          notFoundIds.push(qId);
          continue;
        }

        const selectedOption = submittedMap.get(qId) ?? null;
        let status: 'correct' | 'wrong' | 'skipped';
        let scoreDelta: number;

        if (!selectedOption) {
          status = 'skipped';
          scoreDelta = 0;
          skippedCount++;
        } else if (selectedOption === question.correct_option) {
          status = 'correct';
          scoreDelta = 1;
          correctCount++;
        } else {
          status = 'wrong';
          scoreDelta = -0.5;
          wrongCount++;
        }

        review.push({
          id: question.id,
          sl: question.sl,
          subject: question.subject,
          question: question.question,
          option_a: question.option_a,
          option_b: question.option_b,
          option_c: question.option_c,
          option_d: question.option_d,
          selectedOption,
          correct_option: question.correct_option,
          correct_answer: question.correct_answer,
          detailed_explanation: question.detailed_explanation,
          status,
          scoreDelta,
        });
      }

      const totalScore = Number((correctCount * 1 - wrongCount * 0.5).toFixed(2));
      const answeredCount = correctCount + wrongCount;
      const accuracy =
        answeredCount > 0 ? Number(((correctCount / answeredCount) * 100).toFixed(2)) : 0;

      res.status(200).json({
        success: true,
        totalScore,
        correctCount,
        wrongCount,
        skippedCount,
        accuracy,
        summary: {
          totalScore,
          correctCount,
          wrongCount,
          skippedCount,
          answeredCount,
          totalSubmitted: review.length,
          accuracy,
        },
        ...(notFoundIds.length > 0 ? { notFoundIds } : {}),
        review,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

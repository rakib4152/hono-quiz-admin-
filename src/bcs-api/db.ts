import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

export interface QuestionRow {
  id: number;
  sl: number;
  subject: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'A' | 'B' | 'C' | 'D';
  correct_answer: string;
  detailed_explanation: string;
  created_at: string;
}

export type ExamQuestionRow = Omit<
  QuestionRow,
  'correct_option' | 'correct_answer' | 'detailed_explanation'
>;

export interface ParsedQuestionInput {
  sl: number;
  subject: string;
  question: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: 'A' | 'B' | 'C' | 'D';
  correct_answer: string;
  detailed_explanation: string;
}

export interface SubjectSummary {
  subject: string;
  questionCount: number;
}

export interface QuestionsQueryParams {
  page: number;
  limit: number;
  subject?: string;
  search?: string;
  mode: 'practice' | 'exam';
}

export interface PaginatedQuestionsResult {
  data: QuestionRow[] | ExamQuestionRow[];
  pagination: {
    currentPage: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
  };
}

function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function resolveSqliteDbPath(customPath?: string): string {
  const configured = customPath?.trim() || process.env.SQLITE_DB_PATH?.trim() || 'data/bcs_questions.sqlite';
  if (configured === ':memory:') {
    return ':memory:';
  }
  const baseDir = path.resolve(process.cwd());
  const resolved = path.resolve(baseDir, configured);
  if (resolved !== baseDir && !resolved.startsWith(baseDir + path.sep)) {
    throw new Error('SQLITE_DB_PATH must resolve inside the application workspace.');
  }
  return resolved;
}

export class BcsDatabase {
  private readonly db: Database.Database;

  constructor(dbPath?: string) {
    const resolvedPath = resolveSqliteDbPath(dbPath);
    if (resolvedPath !== ':memory:') {
      fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    }

    this.db = new Database(resolvedPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    this.initializeSchema();
  }

  private initializeSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sl INTEGER NOT NULL UNIQUE,
        subject TEXT NOT NULL,
        question TEXT NOT NULL,
        option_a TEXT NOT NULL,
        option_b TEXT NOT NULL,
        option_c TEXT NOT NULL,
        option_d TEXT NOT NULL,
        correct_option TEXT NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
        correct_answer TEXT NOT NULL,
        detailed_explanation TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );

      CREATE INDEX IF NOT EXISTS idx_questions_subject ON questions(subject);
      CREATE INDEX IF NOT EXISTS idx_questions_sl ON questions(sl);
    `);
  }

  public upsertQuestionsBulk(rows: ParsedQuestionInput[]): number {
    if (rows.length === 0) return 0;

    const stmt = this.db.prepare(`
      INSERT INTO questions (
        sl,
        subject,
        question,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        correct_answer,
        detailed_explanation
      ) VALUES (
        @sl,
        @subject,
        @question,
        @option_a,
        @option_b,
        @option_c,
        @option_d,
        @correct_option,
        @correct_answer,
        @detailed_explanation
      )
      ON CONFLICT(sl) DO UPDATE SET
        subject = excluded.subject,
        question = excluded.question,
        option_a = excluded.option_a,
        option_b = excluded.option_b,
        option_c = excluded.option_c,
        option_d = excluded.option_d,
        correct_option = excluded.correct_option,
        correct_answer = excluded.correct_answer,
        detailed_explanation = excluded.detailed_explanation
    `);

    const runTx = this.db.transaction((items: ParsedQuestionInput[]) => {
      let count = 0;
      for (const item of items) {
        stmt.run(item);
        count++;
      }
      return count;
    });

    return runTx(rows);
  }

  public getSubjectsSummary(): SubjectSummary[] {
    const stmt = this.db.prepare(`
      SELECT
        subject,
        COUNT(*) AS questionCount
      FROM questions
      GROUP BY subject
      ORDER BY subject COLLATE NOCASE ASC
    `);

    return stmt.all() as SubjectSummary[];
  }

  public getTotalQuestionsCount(): number {
    const row = this.db.prepare(`SELECT COUNT(*) AS count FROM questions`).get() as { count: number };
    return Number(row?.count ?? 0);
  }

  public queryQuestionsPaginated(params: QuestionsQueryParams): PaginatedQuestionsResult {
    const conditions: string[] = [];
    const bindings: unknown[] = [];

    if (params.subject) {
      conditions.push(`LOWER(subject) = LOWER(?)`);
      bindings.push(params.subject);
    }

    if (params.search) {
      const escaped = `%${escapeLikePattern(params.search)}%`;
      conditions.push(`(
        question LIKE ? ESCAPE '\\'
        OR option_a LIKE ? ESCAPE '\\'
        OR option_b LIKE ? ESCAPE '\\'
        OR option_c LIKE ? ESCAPE '\\'
        OR option_d LIKE ? ESCAPE '\\'
        OR subject LIKE ? ESCAPE '\\'
      )`);
      bindings.push(escaped, escaped, escaped, escaped, escaped, escaped);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = this.db
      .prepare(`SELECT COUNT(*) AS total FROM questions ${whereClause}`)
      .get(...bindings) as { total: number };

    const totalItems = Number(countRow?.total ?? 0);
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / params.limit);
    const offset = (params.page - 1) * params.limit;

    const selectColumns =
      params.mode === 'exam'
        ? `id, sl, subject, question, option_a, option_b, option_c, option_d, created_at`
        : `id, sl, subject, question, option_a, option_b, option_c, option_d, correct_option, correct_answer, detailed_explanation, created_at`;

    const rows = this.db
      .prepare(
        `SELECT ${selectColumns}
         FROM questions
         ${whereClause}
         ORDER BY sl ASC, id ASC
         LIMIT ? OFFSET ?`
      )
      .all(...bindings, params.limit, offset) as QuestionRow[] | ExamQuestionRow[];

    return {
      data: rows,
      pagination: {
        currentPage: params.page,
        limit: params.limit,
        totalItems,
        totalPages,
        hasNextPage: params.page < totalPages,
      },
    };
  }

  public getQuestionsByIds(ids: number[]): QuestionRow[] {
    if (ids.length === 0) return [];
    const placeholders = ids.map(() => '?').join(', ');
    const stmt = this.db.prepare(`
      SELECT
        id,
        sl,
        subject,
        question,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        correct_answer,
        detailed_explanation,
        created_at
      FROM questions
      WHERE id IN (${placeholders})
    `);

    return stmt.all(...ids) as QuestionRow[];
  }

  public close(): void {
    this.db.close();
  }
}

/**
 * Centralized Live API Service for JobExamBD Admin Panel
 * Production Base URL: https://api.jobexambd.com (Cloudflare Workers Hono + Hostinger MySQL / Drizzle ORM)
 *
 * - Automatically attaches Clerk Bearer JWT (`Authorization: Bearer <token>`) and `X-Clerk-User-Id`
 * - Zero hardcoded mock data or local fallback simulation
 * - Full CRUD coverage across System, Catalog, Quizzes, Questions, Users/Devices, Attempts/Bookmarks, Payments, and Analytics
 */

export const PRODUCTION_API_ORIGIN = 'https://api.jobexambd.com';
export const PRODUCTION_API_BASE_URL = `${PRODUCTION_API_ORIGIN}/api/v1`;

// ============================================================================
// DTO INTERFACES
// ============================================================================

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data: T;
  raw?: any;
  isLiveBackend: boolean;
  error?: string;
}

export type LiveApiResponse<T> = ApiResponse<T>;

export interface QuestionOptionDTO {
  id: string;
  textEn: string;
  textBn: string;
  isCorrect: boolean;
  position?: number;
  imageUrl?: string | null;
}

export interface QuestionDTO {
  id: string;
  code: string;
  type: 'MCQ_SINGLE' | 'MCQ_MULTIPLE' | 'TRUE_FALSE';
  titleEn: string;
  titleBn: string;
  categoryId: string;
  examId: string;
  subjectId: string;
  topicId?: string | null;
  chapterId?: string | null;
  categoryName?: string;
  subjectName?: string;
  topicName?: string | null;
  chapterName?: string | null;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  positiveMarks: number;
  negativeMarks: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  options: QuestionOptionDTO[];
  explanationEn?: string;
  explanationBn?: string;
  tags: string[];
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDTO {
  id: string;
  nameEn: string;
  nameBn: string;
  slug: string;
  description?: string;
  examsCount: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface ExamDTO {
  id: string;
  categoryId: string;
  categoryName: string;
  nameEn: string;
  nameBn: string;
  code: string;
  slug?: string;
  description?: string | null;
  totalMarks?: number;
  durationMinutes?: number;
  quizzesCount: number;
  subjectsCount: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface SubjectDTO {
  id: string;
  examId: string;
  examName: string;
  nameEn: string;
  nameBn: string;
  code: string;
  slug?: string;
  marksWeightage: number;
  topicsCount: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface TopicDTO {
  id: string;
  subjectId?: string | null;
  subjectName?: string | null;
  nameEn: string;
  nameBn: string;
  code: string;
  slug?: string;
  chaptersCount: number;
  questionsCount: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface ChapterDTO {
  id: string;
  topicId?: string | null;
  topicName?: string | null;
  subjectId?: string | null;
  subjectName?: string | null;
  nameEn: string;
  nameBn: string;
  code: string;
  slug?: string;
  questionsCount: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface QuizDTO {
  id: string;
  titleEn: string;
  titleBn: string;
  slug: string;
  examId: string;
  examName: string;
  categoryId?: string | null;
  topicId?: string | null;
  chapterId?: string | null;
  description?: string | null;
  totalMarks: number;
  passMarks: number;
  passPercentage?: number;
  negativeMark?: number;
  durationMinutes: number;
  totalQuestions: number;
  isPaid: boolean;
  priceBdt: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedAt?: string;
}

export interface UserDTO {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'EXAMINER' | 'USER' | 'STUDENT';
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  createdAt: string;
  quizzesTaken: number;
  totalSpendBdt: number;
}

export interface DeviceDTO {
  id: string;
  userId: string;
  deviceKey: string;
  platform: string;
  userAgent?: string | null;
  lastSeenAt: string;
  createdAt: string;
}

export interface AttemptAnswerDTO {
  id: string;
  attemptId: string;
  questionId: string;
  selectedOptionId: string | null;
  isCorrect: boolean | null;
  marksAwarded: number;
  timeTakenSeconds: number | null;
  answeredAt: string;
}

export interface AttemptDTO {
  id: string;
  quizId: string;
  quizTitle: string;
  userId: string;
  userName?: string | null;
  userEmail: string;
  score: number;
  totalMarks: number;
  percentage: number;
  status: 'SUBMITTED' | 'COMPLETED' | 'IN_PROGRESS' | 'EXPIRED' | 'ABANDONED';
  startedAt: string;
  submittedAt?: string;
  timeTakenSeconds: number;
  correctCount: number;
  incorrectCount: number;
  skippedCount: number;
  answers?: AttemptAnswerDTO[];
}

export interface BookmarkDTO {
  userId: string;
  questionId: string;
  note?: string | null;
  createdAt: string;
  question?: {
    id: string;
    body: string;
    marks: number;
    difficulty: number;
  } | null;
}

export interface SavedQuizDTO {
  userId: string;
  quizId: string;
  createdAt: string;
  quiz?: {
    id: string;
    title: string;
    slug?: string;
    status?: string;
    price?: number;
  } | null;
}

export interface OrderPaymentDTO {
  id: string;
  orderNumber: string;
  userId?: string;
  quizId?: string;
  quizTitle?: string;
  userEmail: string;
  amountBdt: number;
  currency?: string;
  gateway: string;
  transactionId: string;
  status: 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED' | 'CANCELLED';
  createdAt: string;
  paidAt?: string | null;
}

export interface PaymentRecordDTO {
  id: string;
  orderId: string;
  provider: string;
  providerReference: string | null;
  status: string;
  amount: number;
  currency: string;
  userEmail?: string | null;
  quizTitle?: string | null;
  createdAt: string;
  paidAt?: string | null;
}

export interface QuizAccessDTO {
  id: string;
  userId: string;
  quizId: string;
  orderId: string | null;
  userEmail?: string | null;
  quizTitle?: string | null;
  grantedAt: string;
  expiresAt: string | null;
}

export interface LeaderboardEntryDTO {
  rank: number;
  userId: string;
  userName?: string;
  score: number;
  percentage: number;
  attemptsCount?: number;
  quizTitle?: string | null;
  completedAt?: string | null;
  updatedAt?: string | null;
}

export interface BadgeDTO {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  earnedAt?: string | null;
}

export interface SystemHealthDTO {
  status: string;
  service?: string;
  version?: string;
  uptimeSeconds?: number;
  timestamp?: string;
  environment?: string;
  bindings?: Record<string, boolean>;
}

export interface DbHealthDTO {
  connected: boolean;
  latencyMs?: number;
  targetDatabase?: string;
  database?: string;
  error?: string;
}

export interface DashboardStatsDTO {
  totalUsers: number;
  activeLiveTakers: number;
  totalAttempts: number;
  totalQuestions: number;
  totalQuizzes: number;
  totalCategories: number;
  totalExams: number;
  totalSubjects: number;
  totalTopics: number;
  totalChapters: number;
  totalOrders: number | null;
  totalRevenueBdt: number | null;
  revenueRestricted: boolean;
  roleCounts: Record<string, number> | null;
  attemptsSeries: { label: string; attempts: number }[];
  revenueSeries: { label: string; revenue: number; orders: number }[];
  recentAttempts: {
    id: string;
    quizId: string;
    quizTitle: string;
    userName: string | null;
    userEmail: string | null;
    status: string;
    score: number;
    maxScore: number;
    percentage: number;
    startedAt: string;
    submittedAt: string | null;
  }[];
  generatedAt: string;
}

// ============================================================================
// BASE URL CONFIGURATION
// ============================================================================

function normalizeApiBaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return PRODUCTION_API_BASE_URL;
  if (trimmed === '/api/v1' || trimmed.endsWith('/api/v1')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    return `${trimmed}/api/v1`;
  }
  return trimmed;
}

function resolveDefaultApiBaseUrl(): string {
  const rawEnv =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL?.trim()) || '';

  if (rawEnv && !/^https?:\/\/(localhost|127\.0\.0\.1):8787(\/api\/v1)?\/?$/i.test(rawEnv)) {
    return normalizeApiBaseUrl(rawEnv);
  }

  return PRODUCTION_API_BASE_URL;
}

export const DEFAULT_API_BASE_URL = resolveDefaultApiBaseUrl();

export function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('API_BASE_URL');
    if (saved && saved.trim()) {
      const normalized = normalizeApiBaseUrl(saved);
      // Avoid stale dead localhost:8787 entries saved from older sessions
      if (!/^https?:\/\/(localhost|127\.0\.0\.1):8787/i.test(normalized)) {
        return normalized;
      }
    }
  }
  return DEFAULT_API_BASE_URL;
}

export function getApiOrigin(): string {
  const base = getApiBaseUrl();
  return base.replace(/\/api\/v1\/?$/i, '') || PRODUCTION_API_ORIGIN;
}

export function setApiBaseUrl(url: string): void {
  if (typeof window !== 'undefined') {
    const trimmed = url.trim();
    if (!trimmed) {
      localStorage.removeItem('API_BASE_URL');
    } else {
      localStorage.setItem('API_BASE_URL', normalizeApiBaseUrl(trimmed));
    }
  }
}

// ============================================================================
// CLERK AUTH TOKEN BRIDGE
// ============================================================================

let clerkTokenGetter: (() => Promise<string | null>) | null = null;
let clerkUserIdGetter: (() => string | null) | null = null;
const authListeners = new Set<() => void>();

export function registerClerkAuthContext(
  getters: {
    getToken: () => Promise<string | null>;
    getUserId: () => string | null;
  } | null
): void {
  clerkTokenGetter = getters ? getters.getToken : null;
  clerkUserIdGetter = getters ? getters.getUserId : null;
  authListeners.forEach((cb) => {
    try {
      cb();
    } catch {
      // Ignore listener errors
    }
  });
}

export function subscribeClerkAuthChange(listener: () => void): () => void {
  authListeners.add(listener);
  return () => {
    authListeners.delete(listener);
  };
}

// ============================================================================
// DRIZZLE / MYSQL RESPONSE MAPPERS
// ============================================================================

export function mapDrizzleCategory(cat: any): CategoryDTO {
  return {
    id: String(cat.id || ''),
    nameEn: cat.nameEn || cat.name || 'Untitled Category',
    nameBn: cat.nameBn || cat.name || '',
    slug: cat.slug || '',
    description: cat.description || '',
    examsCount: Number(cat.examsCount ?? cat._count?.exams ?? (Array.isArray(cat.exams) ? cat.exams.length : 0)),
    status: cat.status || (cat.isActive === false ? 'INACTIVE' : 'ACTIVE'),
    createdAt: cat.createdAt ? new Date(cat.createdAt).toISOString() : new Date().toISOString(),
  };
}
export const mapPrismaCategory = mapDrizzleCategory;

export function mapDrizzleExam(exam: any): ExamDTO {
  return {
    id: String(exam.id || ''),
    categoryId: exam.categoryId || '',
    categoryName: exam.categoryName || exam.category?.name || exam.category?.nameEn || 'General',
    nameEn: exam.nameEn || exam.name || 'Untitled Exam',
    nameBn: exam.nameBn || exam.name || '',
    code: exam.code || exam.slug || `EXAM-${String(exam.id || '').slice(-4)}`,
    slug: exam.slug || '',
    description: exam.description ?? null,
    totalMarks: exam.totalMarks ?? 100,
    durationMinutes: exam.durationMinutes ?? 60,
    quizzesCount: Number(exam.quizzesCount ?? exam._count?.quizzes ?? (Array.isArray(exam.quizzes) ? exam.quizzes.length : 0)),
    subjectsCount: Number(exam.subjectsCount ?? exam._count?.subjects ?? 0),
    status: exam.status || (exam.isActive === false ? 'INACTIVE' : 'ACTIVE'),
    createdAt: exam.createdAt ? new Date(exam.createdAt).toISOString() : new Date().toISOString(),
  };
}
export const mapPrismaExam = mapDrizzleExam;

export function mapDrizzleSubject(sub: any): SubjectDTO {
  return {
    id: String(sub.id || ''),
    examId: sub.examId || '',
    examName: sub.examName || sub.exam?.name || 'All Exams',
    nameEn: sub.nameEn || sub.name || 'Untitled Subject',
    nameBn: sub.nameBn || sub.name || '',
    code: sub.code || sub.slug || `SUB-${String(sub.id || '').slice(-4)}`,
    slug: sub.slug || '',
    marksWeightage: Number(sub.marksWeightage ?? 0),
    topicsCount: Number(sub.topicsCount ?? sub._count?.topics ?? (Array.isArray(sub.topics) ? sub.topics.length : 0)),
    status: sub.status || 'ACTIVE',
    createdAt: sub.createdAt ? new Date(sub.createdAt).toISOString() : new Date().toISOString(),
  };
}
export const mapPrismaSubject = mapDrizzleSubject;

export function mapDrizzleTopic(top: any): TopicDTO {
  return {
    id: String(top.id || ''),
    subjectId: top.subjectId ?? null,
    subjectName: top.subjectName ?? top.subject?.name ?? top.subject?.nameEn ?? null,
    nameEn: top.nameEn || top.name || 'Untitled Topic',
    nameBn: top.nameBn || top.name || '',
    code: top.code || top.slug || `TOP-${String(top.id || '').slice(-4)}`,
    slug: top.slug || '',
    chaptersCount: Number(top.chaptersCount ?? top._count?.chapters ?? 0),
    questionsCount: Number(top.questionsCount ?? top._count?.questions ?? (Array.isArray(top.questions) ? top.questions.length : 0)),
    status: top.status || 'ACTIVE',
    createdAt: top.createdAt ? new Date(top.createdAt).toISOString() : new Date().toISOString(),
  };
}
export const mapPrismaTopic = mapDrizzleTopic;

export function mapDrizzleChapter(ch: any): ChapterDTO {
  return {
    id: String(ch.id || ''),
    topicId: ch.topicId ?? null,
    topicName: ch.topicName ?? ch.topic?.name ?? ch.topic?.nameEn ?? null,
    subjectId: ch.subjectId ?? null,
    subjectName: ch.subjectName ?? ch.subject?.name ?? null,
    nameEn: ch.nameEn || ch.name || 'Untitled Chapter',
    nameBn: ch.nameBn || ch.name || '',
    code: ch.code || ch.slug || `CH-${String(ch.id || '').slice(-4)}`,
    slug: ch.slug || '',
    questionsCount: Number(ch.questionsCount ?? ch._count?.questions ?? 0),
    status: ch.status || 'ACTIVE',
    createdAt: ch.createdAt ? new Date(ch.createdAt).toISOString() : new Date().toISOString(),
  };
}
export const mapPrismaChapter = mapDrizzleChapter;

export function mapDrizzleQuiz(quiz: any): QuizDTO {
  const durationMin =
    quiz.durationMinutes ??
    (quiz.durationSeconds ? Math.round(Number(quiz.durationSeconds) / 60) : 60);

  const priceVal = Number(quiz.priceBdt ?? quiz.price ?? 0);
  const isPaidVal = Boolean(quiz.isPaid ?? priceVal > 0);
  const totalMarksVal = Number(quiz.totalMarks ?? 100);
  const passPct = quiz.passPercentage != null ? Number(quiz.passPercentage) : 50;

  return {
    id: String(quiz.id || ''),
    titleEn: quiz.titleEn || quiz.title || 'Untitled Quiz',
    titleBn: quiz.titleBn || quiz.title || '',
    slug: quiz.slug || '',
    examId: quiz.examId || '',
    examName: quiz.examName || quiz.exam?.name || quiz.exam?.nameEn || 'Exam',
    categoryId: quiz.categoryId ?? null,
    topicId: quiz.topicId ?? null,
    chapterId: quiz.chapterId ?? null,
    description: quiz.description ?? null,
    totalMarks: totalMarksVal,
    passMarks: Number(quiz.passMarks ?? Math.round((passPct / 100) * totalMarksVal)),
    passPercentage: passPct,
    negativeMark: Number(quiz.negativeMark ?? 0),
    durationMinutes: durationMin,
    totalQuestions: Number(
      quiz.totalQuestions ??
        quiz._count?.quizQuestions ??
        (Array.isArray(quiz.quizQuestions) ? quiz.quizQuestions.length : 0)
    ),
    isPaid: isPaidVal,
    priceBdt: priceVal,
    status: quiz.status || 'DRAFT',
    publishedAt: quiz.publishedAt ? new Date(quiz.publishedAt).toISOString() : undefined,
  };
}
export const mapPrismaQuiz = mapDrizzleQuiz;

export function mapDrizzleQuestion(
  q: any,
  lookups?: {
    subjects?: SubjectDTO[];
    topics?: TopicDTO[];
    chapters?: ChapterDTO[];
  }
): QuestionDTO {
  const diffNum = Number(q.difficulty);
  const difficulty: 'EASY' | 'MEDIUM' | 'HARD' =
    q.difficulty === 'EASY' || q.difficulty === 'MEDIUM' || q.difficulty === 'HARD'
      ? q.difficulty
      : diffNum >= 3
        ? 'HARD'
        : diffNum === 2
          ? 'MEDIUM'
          : 'EASY';

  const subjectObj = lookups?.subjects?.find((s) => s.id === q.subjectId);
  const topicObj = q.topicId ? lookups?.topics?.find((t) => t.id === q.topicId) : undefined;
  const chapterObj = q.chapterId ? lookups?.chapters?.find((c) => c.id === q.chapterId) : undefined;

  const rawOpts = Array.isArray(q.options) ? q.options : [];

  return {
    id: String(q.id || ''),
    code: q.code || String(q.id || '').toUpperCase(),
    type: q.type || 'MCQ_SINGLE',
    titleEn: q.titleEn || q.body || '',
    titleBn: q.titleBn || '',
    categoryId: q.categoryId || '',
    examId: q.examId || '',
    subjectId: q.subjectId || '',
    topicId: q.topicId ?? null,
    chapterId: q.chapterId ?? null,
    categoryName: q.categoryName || '',
    subjectName: q.subjectName || subjectObj?.nameEn || q.subjectId || 'Unassigned',
    topicName: q.topicName ?? topicObj?.nameEn ?? (q.topicId ? q.topicId : null),
    chapterName: q.chapterName ?? chapterObj?.nameEn ?? (q.chapterId ? q.chapterId : null),
    difficulty,
    positiveMarks: Number(q.positiveMarks ?? q.marks ?? 1.0),
    negativeMarks: Number(q.negativeMarks ?? 0.25),
    status: q.status || 'PUBLISHED',
    options: rawOpts.map((opt: any, idx: number) => ({
      id: String(opt.id || `opt-${idx + 1}`),
      textEn: opt.textEn ?? opt.text ?? '',
      textBn: opt.textBn ?? '',
      isCorrect: Boolean(opt.isCorrect),
      position: opt.position ?? idx + 1,
      imageUrl: opt.imageUrl ?? null,
    })),
    explanationEn: q.explanationEn ?? q.explanation ?? '',
    explanationBn: q.explanationBn ?? '',
    tags: Array.isArray(q.tags) ? q.tags : [],
    imageUrl: q.imageUrl || '',
    createdAt: q.createdAt ? new Date(q.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: q.updatedAt ? new Date(q.updatedAt).toISOString() : new Date().toISOString(),
  };
}

export function mapDrizzleUser(u: any): UserDTO {
  return {
    id: String(u.id || ''),
    fullName: u.fullName || u.name || u.email || 'Unnamed User',
    email: u.email || '',
    phoneNumber: u.phoneNumber || undefined,
    role: (u.role || 'USER') as UserDTO['role'],
    status: u.status || (u.isActive === false ? 'SUSPENDED' : 'ACTIVE'),
    createdAt: u.createdAt ? new Date(u.createdAt).toISOString() : new Date().toISOString(),
    quizzesTaken: Number(u.quizzesTaken ?? 0),
    totalSpendBdt: Number(u.totalSpendBdt ?? 0),
  };
}

export function mapDrizzleAttempt(a: any): AttemptDTO {
  const statusRaw = String(a.status || 'IN_PROGRESS').toUpperCase();
  const status = (statusRaw === 'SUBMITTED' ? 'COMPLETED' : statusRaw) as AttemptDTO['status'];
  return {
    id: String(a.id || ''),
    quizId: String(a.quizId || ''),
    quizTitle: a.quizTitle || a.quiz?.title || a.quizId || 'Quiz',
    userId: String(a.userId || ''),
    userName: a.userName || null,
    userEmail: a.userEmail || a.userName || a.userId || 'Unknown',
    score: Number(a.score ?? 0),
    totalMarks: Number(a.maxScore ?? a.totalMarks ?? 0),
    percentage: Number(a.percentage ?? 0),
    status,
    startedAt: a.startedAt ? new Date(a.startedAt).toISOString() : new Date().toISOString(),
    submittedAt: a.submittedAt ? new Date(a.submittedAt).toISOString() : undefined,
    timeTakenSeconds: Number(a.timeTakenSeconds ?? 0),
    correctCount: Number(a.correctCount ?? 0),
    incorrectCount: Number(a.wrongCount ?? a.incorrectCount ?? 0),
    skippedCount: Number(a.unansweredCount ?? a.skippedCount ?? 0),
    answers: Array.isArray(a.answers) ? a.answers : undefined,
  };
}

export function mapDrizzleOrder(o: any): OrderPaymentDTO {
  return {
    id: String(o.id || ''),
    orderNumber: o.orderNumber || String(o.id || '').toUpperCase(),
    userId: o.userId || undefined,
    quizId: o.quizId || undefined,
    quizTitle: o.quizTitle || undefined,
    userEmail: o.userEmail || o.userName || o.userId || 'Unknown',
    amountBdt: Number(o.amountBdt ?? o.amount ?? 0),
    currency: o.currency || 'BDT',
    gateway: String(o.gateway || o.provider || 'SSLCOMMERZ').toUpperCase(),
    transactionId: o.transactionId || o.providerReference || o.paymentId || '—',
    status: (o.status || 'PENDING') as OrderPaymentDTO['status'],
    createdAt: o.createdAt ? new Date(o.createdAt).toISOString() : new Date().toISOString(),
    paidAt: o.paidAt ? new Date(o.paidAt).toISOString() : null,
  };
}

// ============================================================================
// CORE HTTP FETCH ENGINE (LIVE ONLY — NO MOCK FALLBACK)
// ============================================================================

export async function apiFetch<T = any>(
  path: string,
  options: {
    method?: string;
    body?: any;
    token?: string;
    headers?: Record<string, string>;
    useRootOrigin?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<ApiResponse<T>> {
  const rootBase = options.useRootOrigin ? getApiOrigin() : getApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const fullUrl = `${rootBase.replace(/\/+$/, '')}${cleanPath}`;
  const method = (options.method || 'GET').toUpperCase();

  const resolvedToken =
    options.token ?? (clerkTokenGetter ? await clerkTokenGetter().catch(() => null) : null);
  const resolvedClerkUserId = clerkUserIdGetter ? clerkUserIdGetter() : null;

  const reqHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  if (resolvedToken) {
    reqHeaders['Authorization'] = `Bearer ${resolvedToken}`;
  }
  if (resolvedClerkUserId) {
    reqHeaders['X-Clerk-User-Id'] = resolvedClerkUserId;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);

  try {
    const response = await fetch(fullUrl, {
      method,
      headers: reqHeaders,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let parsed: any = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { rawText: text };
      }
    }

    const payload =
      parsed && typeof parsed === 'object' && parsed.data !== undefined ? parsed.data : parsed;

    return {
      ok: response.ok,
      status: response.status,
      data: payload as T,
      raw: parsed,
      isLiveBackend: true,
      error: response.ok
        ? undefined
        : parsed?.error || parsed?.message || `Request failed with HTTP ${response.status}`,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);
    const isAbort = err?.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      data: null as any,
      raw: null,
      isLiveBackend: false,
      error: isAbort
        ? `Request timed out connecting to ${fullUrl}`
        : err?.message || `Network error contacting ${fullUrl}`,
    };
  }
}

/**
 * Direct live worker request wrapper used by the Live API Runner playground
 */
export async function executeWorkerApi(
  path: string,
  method: string = 'GET',
  body?: any,
  token?: string
) {
  const res = await apiFetch(path, { method, body, token });
  return {
    status: res.status,
    ok: res.ok,
    data: res.raw ?? res.data ?? { error: res.error },
    error: res.error,
  };
}

// ============================================================================
// DOMAIN API MODULES
// ============================================================================

export const systemApi = {
  getRootHealth: () => apiFetch<SystemHealthDTO>('/health', { useRootOrigin: true }),
  getHealth: () => apiFetch<SystemHealthDTO>('/health'),
  getDbHealth: () => apiFetch<DbHealthDTO>('/db-health'),
  getPocDbCheck: () => apiFetch<any>('/poc/db-check'),
  getOpenApi: () => apiFetch<any>('/openapi.json'),
};

export const categoriesApi = {
  list: async () => {
    const res = await apiFetch<any[]>('/categories');
    return { ...res, data: Array.isArray(res.data) ? res.data.map(mapDrizzleCategory) : [] };
  },
  get: (id: string) => apiFetch<any>(`/categories/${encodeURIComponent(id)}`),
  create: (payload: { name: string; slug?: string }) =>
    apiFetch<any>('/categories', { method: 'POST', body: payload }),
  update: (id: string, payload: { name?: string; slug?: string }) =>
    apiFetch<any>(`/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id: string) =>
    apiFetch<any>(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const examsApi = {
  list: async () => {
    const res = await apiFetch<any[]>('/exams');
    return { ...res, data: Array.isArray(res.data) ? res.data.map(mapDrizzleExam) : [] };
  },
  get: (id: string) => apiFetch<any>(`/exams/${encodeURIComponent(id)}`),
  create: (payload: { categoryId: string; name: string; slug?: string; description?: string | null }) =>
    apiFetch<any>('/exams', { method: 'POST', body: payload }),
  update: (
    id: string,
    payload: { categoryId?: string; name?: string; slug?: string; description?: string | null }
  ) => apiFetch<any>(`/exams/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id: string) => apiFetch<any>(`/exams/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const subjectsApi = {
  list: async () => {
    const res = await apiFetch<any[]>('/subjects');
    return { ...res, data: Array.isArray(res.data) ? res.data.map(mapDrizzleSubject) : [] };
  },
  create: (payload: { name: string; slug?: string }) =>
    apiFetch<any>('/subjects', { method: 'POST', body: payload }),
  update: (id: string, payload: { name?: string; slug?: string }) =>
    apiFetch<any>(`/subjects/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id: string) =>
    apiFetch<any>(`/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const topicsApi = {
  list: async () => {
    const res = await apiFetch<any[]>('/topics');
    return { ...res, data: Array.isArray(res.data) ? res.data.map(mapDrizzleTopic) : [] };
  },
  create: (payload: { subjectId?: string | null; name: string; slug?: string }) =>
    apiFetch<any>('/topics', { method: 'POST', body: payload }),
  update: (id: string, payload: { subjectId?: string | null; name?: string; slug?: string }) =>
    apiFetch<any>(`/topics/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id: string) => apiFetch<any>(`/topics/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const chaptersApi = {
  list: async () => {
    const res = await apiFetch<any[]>('/chapters');
    return { ...res, data: Array.isArray(res.data) ? res.data.map(mapDrizzleChapter) : [] };
  },
  create: (payload: {
    topicId?: string | null;
    subjectId?: string | null;
    name: string;
    slug?: string;
  }) => apiFetch<any>('/chapters', { method: 'POST', body: payload }),
  update: (
    id: string,
    payload: { topicId?: string | null; subjectId?: string | null; name?: string; slug?: string }
  ) => apiFetch<any>(`/chapters/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id: string) =>
    apiFetch<any>(`/chapters/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const quizzesApi = {
  list: async () => {
    const res = await apiFetch<any[]>('/quizzes');
    return { ...res, data: Array.isArray(res.data) ? res.data.map(mapDrizzleQuiz) : [] };
  },
  get: (id: string) => apiFetch<any>(`/quizzes/${encodeURIComponent(id)}`),
  create: (payload: {
    examId: string;
    categoryId?: string | null;
    topicId?: string | null;
    chapterId?: string | null;
    title: string;
    slug?: string;
    description?: string | null;
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    price?: number;
    currency?: string;
    durationSeconds?: number;
    passPercentage?: number;
    negativeMark?: number;
  }) => apiFetch<any>('/quizzes', { method: 'POST', body: payload }),
  update: (
    id: string,
    payload: {
      title?: string;
      description?: string | null;
      topicId?: string | null;
      chapterId?: string | null;
      status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
      price?: number;
      durationSeconds?: number;
      passPercentage?: number;
      negativeMark?: number;
    }
  ) => apiFetch<any>(`/quizzes/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id: string) => apiFetch<any>(`/quizzes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  linkQuestion: (quizId: string, payload: { questionId: string; position?: number; marks?: number }) =>
    apiFetch<any>(`/quizzes/${encodeURIComponent(quizId)}/questions`, {
      method: 'POST',
      body: payload,
    }),
  getOfflinePackage: (quizId: string) =>
    apiFetch<any>(`/quizzes/${encodeURIComponent(quizId)}/offline-package`),
};

export const questionsApi = {
  list: async (lookups?: {
    subjects?: SubjectDTO[];
    topics?: TopicDTO[];
    chapters?: ChapterDTO[];
  }) => {
    const res = await apiFetch<any[]>('/questions');
    return {
      ...res,
      data: Array.isArray(res.data) ? res.data.map((q) => mapDrizzleQuestion(q, lookups)) : [],
    };
  },
  create: (payload: {
    subjectId: string;
    topicId?: string | null;
    chapterId?: string | null;
    body: string;
    explanation?: string | null;
    difficulty?: number;
    marks?: number;
    options: { text: string; isCorrect: boolean; position?: number; imageUrl?: string | null }[];
  }) => apiFetch<any>('/questions', { method: 'POST', body: payload }),
  update: (
    id: string,
    payload: {
      subjectId?: string;
      topicId?: string | null;
      chapterId?: string | null;
      body?: string;
      explanation?: string | null;
      difficulty?: number;
      marks?: number;
      options?: { id?: string; text: string; isCorrect: boolean; position?: number; imageUrl?: string | null }[];
    }
  ) => apiFetch<any>(`/questions/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  remove: (id: string) =>
    apiFetch<any>(`/questions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const authUsersApi = {
  me: () => apiFetch<{ user: UserDTO }>('/auth/me'),
  syncClerk: (payload: {
    clerkUserId: string;
    email: string;
    name?: string | null;
    avatarUrl?: string | null;
  }) => apiFetch<any>('/auth/clerk-sync', { method: 'POST', body: payload }),
  listUsers: async () => {
    const res = await apiFetch<any[]>('/users');
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.users)
        ? res.raw.users
        : [];
    return { ...res, data: rawList.map(mapDrizzleUser) };
  },
  toggleUserStatus: (id: string, isActive: boolean) =>
    apiFetch<any>(`/users/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { isActive },
    }),
  listDevices: async () => {
    const res = await apiFetch<DeviceDTO[]>('/devices');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.devices)
        ? res.raw.devices
        : [];
    return { ...res, data: list };
  },
  registerDevice: (payload: { deviceKey?: string; platform?: string; userAgent?: string }) =>
    apiFetch<any>('/devices/register', { method: 'POST', body: payload }),
  revokeDevice: (id: string) =>
    apiFetch<any>(`/devices/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const attemptsApi = {
  list: async () => {
    const res = await apiFetch<any[]>('/attempts');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.attempts)
        ? res.raw.attempts
        : [];
    return { ...res, data: list.map(mapDrizzleAttempt) };
  },
  get: async (id: string) => {
    const res = await apiFetch<any>(`/attempts/${encodeURIComponent(id)}`);
    const rawAttempt = res.raw?.attempt || res.raw?.result || res.data;
    return { ...res, data: rawAttempt ? mapDrizzleAttempt(rawAttempt) : null };
  },
  start: (quizId: string, payload?: { requestId?: string; deviceType?: string }) =>
    apiFetch<any>(`/quizzes/${encodeURIComponent(quizId)}/start`, {
      method: 'POST',
      body: payload || {},
    }),
  saveAnswer: (
    attemptId: string,
    payload: { questionId: string; selectedOptionId: string | null; timeSpentSeconds?: number }
  ) =>
    apiFetch<any>(`/attempts/${encodeURIComponent(attemptId)}/answers`, {
      method: 'POST',
      body: payload,
    }),
  submit: (attemptId: string, payload?: { completedAt?: string }) =>
    apiFetch<any>(`/attempts/${encodeURIComponent(attemptId)}/submit`, {
      method: 'POST',
      body: payload || {},
    }),
  syncBatch: (payload: { batchId?: string; attempts: any[] }) =>
    apiFetch<any>('/sync/attempts', { method: 'POST', body: payload }),
};

export const bookmarksApi = {
  listBookmarks: async () => {
    const res = await apiFetch<BookmarkDTO[]>('/bookmarks');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.bookmarks)
        ? res.raw.bookmarks
        : [];
    return { ...res, data: list };
  },
  toggleBookmark: (questionId: string, note?: string) =>
    apiFetch<any>('/bookmarks/toggle', { method: 'POST', body: { questionId, note } }),
  listSavedQuizzes: async () => {
    const res = await apiFetch<SavedQuizDTO[]>('/saved-quizzes');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.savedQuizzes)
        ? res.raw.savedQuizzes
        : [];
    return { ...res, data: list };
  },
  toggleSavedQuiz: (quizId: string) =>
    apiFetch<any>('/saved-quizzes/toggle', { method: 'POST', body: { quizId } }),
};

export const paymentsApi = {
  listOrders: async () => {
    const res = await apiFetch<any[]>('/orders');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.orders)
        ? res.raw.orders
        : [];
    return { ...res, data: list.map(mapDrizzleOrder) };
  },
  createOrder: (payload: {
    quizId: string;
    amount?: number;
    currency?: string;
    provider?: string;
    idempotencyKey?: string;
  }) => apiFetch<any>('/orders', { method: 'POST', body: payload }),
  listPayments: async () => {
    const res = await apiFetch<PaymentRecordDTO[]>('/payments');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.payments)
        ? res.raw.payments
        : [];
    return { ...res, data: list };
  },
  initiatePayment: (payload: { orderId: string; provider?: string }) =>
    apiFetch<any>('/payments/initiate', { method: 'POST', body: payload }),
  verifyPayment: (payload: {
    orderId: string;
    paymentId?: string;
    status?: string;
    provider?: string;
  }) => apiFetch<any>('/payments/verify', { method: 'POST', body: payload }),
  listQuizAccess: async () => {
    const res = await apiFetch<QuizAccessDTO[]>('/quiz-access');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.grants)
        ? res.raw.grants
        : [];
    return { ...res, data: list };
  },
  checkQuizAccess: (quizId: string) =>
    apiFetch<any>(`/quiz-access/${encodeURIComponent(quizId)}`),
};

export const analyticsApi = {
  getDashboardStats: async () => {
    const res = await apiFetch<DashboardStatsDTO>('/analytics/stats');
    const stats = res.raw?.stats || res.data || null;
    return { ...res, data: stats as DashboardStatsDTO | null };
  },
  getGlobalLeaderboard: async () => {
    const res = await apiFetch<LeaderboardEntryDTO[]>('/leaderboards');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.leaderboard)
        ? res.raw.leaderboard
        : [];
    return { ...res, data: list };
  },
  getQuizLeaderboard: async (quizId: string) => {
    const res = await apiFetch<LeaderboardEntryDTO[]>(
      `/leaderboards/${encodeURIComponent(quizId)}`
    );
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.leaderboard)
        ? res.raw.leaderboard
        : [];
    return { ...res, data: list };
  },
  listBadges: async () => {
    const res = await apiFetch<BadgeDTO[]>('/badges');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.badges)
        ? res.raw.badges
        : [];
    return { ...res, data: list };
  },
  getMyBadges: async () => {
    const res = await apiFetch<BadgeDTO[]>('/badges/my');
    const list = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.raw?.badges)
        ? res.raw.badges
        : [];
    return { ...res, data: list };
  },
};

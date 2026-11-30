import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Toaster, toast } from 'sonner';
import { AdminSidebar } from './components/admin/layout/AdminSidebar.js';
import { AdminHeader } from './components/admin/layout/AdminHeader.js';
import { DashboardPage } from './components/admin/pages/DashboardPage.js';
import { QuestionsPage } from './components/admin/pages/QuestionsPage.js';
import { QuestionEditor } from './components/admin/questions/QuestionEditor.js';
import { CatalogPage } from './components/admin/pages/CatalogPage.js';
import { QuizzesPage } from './components/admin/pages/QuizzesPage.js';
import { ImportsPage } from './components/admin/pages/ImportsPage.js';
import { UsersPage } from './components/admin/pages/UsersPage.js';
import { AttemptsResultsPage } from './components/admin/pages/AttemptsResultsPage.js';
import { PaymentsSubscriptionsPage } from './components/admin/pages/PaymentsSubscriptionsPage.js';
import { GamificationPage } from './components/admin/pages/GamificationPage.js';
import { RolesAuditSettingsPage } from './components/admin/pages/RolesAuditSettingsPage.js';

import {
  QuestionDTO,
  QuizDTO,
  UserDTO,
  DeviceDTO,
  AttemptDTO,
  BookmarkDTO,
  SavedQuizDTO,
  OrderPaymentDTO,
  PaymentRecordDTO,
  QuizAccessDTO,
  CategoryDTO,
  ExamDTO,
  SubjectDTO,
  TopicDTO,
  ChapterDTO,
  LeaderboardEntryDTO,
  BadgeDTO,
  SystemHealthDTO,
  DbHealthDTO,
  DashboardStatsDTO,
  systemApi,
  categoriesApi,
  examsApi,
  subjectsApi,
  topicsApi,
  chaptersApi,
  quizzesApi,
  questionsApi,
  authUsersApi,
  attemptsApi,
  bookmarksApi,
  paymentsApi,
  analyticsApi,
  executeWorkerApi,
  getApiBaseUrl,
  setApiBaseUrl,
  subscribeClerkAuthChange,
  mapDrizzleUser,
} from './lib/api.js';

import {
  Server,
  Terminal,
  Play,
  RotateCcw,
  Database,
} from 'lucide-react';

function difficultyToNumber(diff: 'EASY' | 'MEDIUM' | 'HARD'): number {
  if (diff === 'EASY') return 1;
  if (diff === 'HARD') return 3;
  return 2;
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>('/admin/dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'admin' | 'api-playground'>('admin');
  const [authVersion, setAuthVersion] = useState<number>(0);

  // Live System & Analytics State
  const [apiUrl, setApiUrlState] = useState<string>(getApiBaseUrl());
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);
  const [systemHealth, setSystemHealth] = useState<SystemHealthDTO | null>(null);
  const [dbHealth, setDbHealth] = useState<DbHealthDTO | null>(null);
  const [pocCheck, setPocCheck] = useState<any>(null);
  const [openApiSpec, setOpenApiSpec] = useState<any>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStatsDTO | null>(null);
  const [currentUser, setCurrentUser] = useState<UserDTO | null>(null);

  // Live Catalog & Curriculum State
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [exams, setExams] = useState<ExamDTO[]>([]);
  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const [topics, setTopics] = useState<TopicDTO[]>([]);
  const [chapters, setChapters] = useState<ChapterDTO[]>([]);

  // Live Quiz & Question Bank State
  const [quizzes, setQuizzes] = useState<QuizDTO[]>([]);
  const [questions, setQuestions] = useState<QuestionDTO[]>([]);
  const [editingQuestion, setEditingQuestion] = useState<QuestionDTO | null>(null);

  // Live Users, Devices, Attempts & Bookmarks State
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [devices, setDevices] = useState<DeviceDTO[]>([]);
  const [attempts, setAttempts] = useState<AttemptDTO[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkDTO[]>([]);
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuizDTO[]>([]);

  // Live Finance & Payments State
  const [orders, setOrders] = useState<OrderPaymentDTO[]>([]);
  const [payments, setPayments] = useState<PaymentRecordDTO[]>([]);
  const [quizAccessList, setQuizAccessList] = useState<QuizAccessDTO[]>([]);

  // Live Gamification State
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntryDTO[]>([]);
  const [selectedLeaderboardQuizId, setSelectedLeaderboardQuizId] = useState<string>('GLOBAL');
  const [badges, setBadges] = useState<BadgeDTO[]>([]);
  const [myBadges, setMyBadges] = useState<BadgeDTO[]>([]);

  // Section Loading & Error State
  const [isLoadingSection, setIsLoadingSection] = useState<boolean>(true);
  const [sectionError, setSectionError] = useState<string | null>(null);

  // API Playground State
  const [selectedApiTest, setSelectedApiTest] = useState<string>('analytics_stats');
  const [apiResponse, setApiResponse] = useState<any>(null);
  const [apiStatus, setApiStatus] = useState<number | null>(null);
  const [apiLoading, setApiLoading] = useState<boolean>(false);

  const requestSeqRef = useRef<number>(0);

  // Re-fetch when Clerk session registers/changes
  useEffect(() => {
    return subscribeClerkAuthChange(() => {
      setAuthVersion((v) => v + 1);
    });
  }, []);

  // Load baseline system health & signed-in profile
  const loadSystemAndProfile = useCallback(async () => {
    const [healthRes, dbRes, meRes] = await Promise.all([
      systemApi.getHealth(),
      systemApi.getDbHealth(),
      authUsersApi.me(),
    ]);

    if (healthRes.ok && healthRes.data) {
      setSystemHealth(healthRes.data);
    } else {
      setSystemHealth(null);
    }

    if (dbRes.isLiveBackend && dbRes.data) {
      setDbHealth(dbRes.data);
    } else if (!dbRes.isLiveBackend) {
      setDbHealth({ connected: false, error: dbRes.error });
    }

    setIsLiveConnected(healthRes.isLiveBackend || dbRes.isLiveBackend);

    if (meRes.ok && (meRes.data?.user || meRes.raw?.user)) {
      setCurrentUser(mapDrizzleUser(meRes.data?.user || meRes.raw?.user));
    } else {
      setCurrentUser(null);
    }
  }, []);

  useEffect(() => {
    loadSystemAndProfile();
  }, [loadSystemAndProfile, apiUrl, authVersion]);

  // Tab-driven live API loader
  const loadSectionData = useCallback(
    async (targetPath: string, leaderboardScope: string = selectedLeaderboardQuizId) => {
      const seq = ++requestSeqRef.current;
      setIsLoadingSection(true);
      setSectionError(null);

      const collectErrors = (responses: Array<{ ok: boolean; status: number; error?: string }>) => {
        const failed = responses.filter((r) => !r.ok);
        if (failed.length === 0) return null;
        const first = failed[0];
        if (first.status === 401) {
          return 'Authentication required (HTTP 401). Sign in via Clerk in the top bar to view protected admin endpoints.';
        }
        if (first.status === 403) {
          return 'Admin privileges required (HTTP 403). Your signed-in account does not have ADMIN role in MySQL.';
        }
        return first.error || `API request failed (HTTP ${first.status})`;
      };

      try {
        if (targetPath === '/admin/dashboard') {
          const [healthRes, dbRes, statsRes] = await Promise.all([
            systemApi.getHealth(),
            systemApi.getDbHealth(),
            analyticsApi.getDashboardStats(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(healthRes.isLiveBackend || dbRes.isLiveBackend || statsRes.isLiveBackend);
          if (healthRes.ok) setSystemHealth(healthRes.data);
          if (dbRes.data) setDbHealth(dbRes.data);
          if (statsRes.ok) setDashboardStats(statsRes.data);

          setSectionError(collectErrors([statsRes]));
        } else if (
          targetPath === '/admin/categories' ||
          targetPath === '/admin/exams' ||
          targetPath === '/admin/subjects' ||
          targetPath === '/admin/topics' ||
          targetPath === '/admin/chapters'
        ) {
          const [catRes, examRes, subRes, topRes, chapRes] = await Promise.all([
            categoriesApi.list(),
            examsApi.list(),
            subjectsApi.list(),
            topicsApi.list(),
            chaptersApi.list(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(
            catRes.isLiveBackend || examRes.isLiveBackend || subRes.isLiveBackend
          );
          if (catRes.ok) setCategories(catRes.data);
          if (examRes.ok) setExams(examRes.data);
          if (subRes.ok) setSubjects(subRes.data);
          if (topRes.ok) setTopics(topRes.data);
          if (chapRes.ok) setChapters(chapRes.data);

          setSectionError(collectErrors([catRes, examRes, subRes, topRes, chapRes]));
        } else if (targetPath === '/admin/quizzes') {
          const [quizRes, examRes] = await Promise.all([
            quizzesApi.list(),
            examsApi.list(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(quizRes.isLiveBackend || examRes.isLiveBackend);
          if (quizRes.ok) setQuizzes(quizRes.data);
          if (examRes.ok) setExams(examRes.data);

          setSectionError(collectErrors([quizRes, examRes]));
        } else if (
          targetPath === '/admin/questions' ||
          targetPath === '/admin/questions/new' ||
          targetPath.includes('/edit') ||
          targetPath === '/admin/imports'
        ) {
          const [catRes, examRes, subRes, topRes, chapRes] = await Promise.all([
            categoriesApi.list(),
            examsApi.list(),
            subjectsApi.list(),
            topicsApi.list(),
            chaptersApi.list(),
          ]);
          const qRes = await questionsApi.list({
            subjects: subRes.ok ? subRes.data : [],
            topics: topRes.ok ? topRes.data : [],
            chapters: chapRes.ok ? chapRes.data : [],
          });
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(qRes.isLiveBackend || subRes.isLiveBackend);
          if (catRes.ok) setCategories(catRes.data);
          if (examRes.ok) setExams(examRes.data);
          if (subRes.ok) setSubjects(subRes.data);
          if (topRes.ok) setTopics(topRes.data);
          if (chapRes.ok) setChapters(chapRes.data);
          if (qRes.ok) setQuestions(qRes.data);

          setSectionError(collectErrors([qRes, subRes]));
        } else if (targetPath === '/admin/users') {
          const [usersRes, devicesRes, meRes] = await Promise.all([
            authUsersApi.listUsers(),
            authUsersApi.listDevices(),
            authUsersApi.me(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(usersRes.isLiveBackend || devicesRes.isLiveBackend || meRes.isLiveBackend);
          if (usersRes.ok) setUsers(usersRes.data);
          else setUsers([]);

          if (devicesRes.ok) setDevices(devicesRes.data);
          else setDevices([]);

          if (meRes.ok && (meRes.data?.user || meRes.raw?.user)) {
            setCurrentUser(mapDrizzleUser(meRes.data?.user || meRes.raw?.user));
          }

          setSectionError(collectErrors([usersRes]));
        } else if (targetPath === '/admin/attempts' || targetPath === '/admin/results') {
          const [attRes, bmRes, sqRes] = await Promise.all([
            attemptsApi.list(),
            bookmarksApi.listBookmarks(),
            bookmarksApi.listSavedQuizzes(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(attRes.isLiveBackend || bmRes.isLiveBackend);
          if (attRes.ok) setAttempts(attRes.data);
          else setAttempts([]);

          if (bmRes.ok) setBookmarks(bmRes.data);
          else setBookmarks([]);

          if (sqRes.ok) setSavedQuizzes(sqRes.data);
          else setSavedQuizzes([]);

          setSectionError(collectErrors([attRes]));
        } else if (
          targetPath === '/admin/orders' ||
          targetPath === '/admin/payments' ||
          targetPath === '/admin/subscriptions' ||
          targetPath === '/admin/coupons'
        ) {
          const [ordRes, payRes, accRes, quizRes] = await Promise.all([
            paymentsApi.listOrders(),
            paymentsApi.listPayments(),
            paymentsApi.listQuizAccess(),
            quizzesApi.list(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(ordRes.isLiveBackend || quizRes.isLiveBackend);
          if (ordRes.ok) setOrders(ordRes.data);
          else setOrders([]);

          if (payRes.ok) setPayments(payRes.data);
          else setPayments([]);

          if (accRes.ok) setQuizAccessList(accRes.data);
          else setQuizAccessList([]);

          if (quizRes.ok) setQuizzes(quizRes.data);

          setSectionError(collectErrors([ordRes, payRes]));
        } else if (
          targetPath === '/admin/leaderboards' ||
          targetPath === '/admin/achievements' ||
          targetPath === '/admin/notifications'
        ) {
          const [quizRes, lbRes, badgesRes, myBadgesRes] = await Promise.all([
            quizzesApi.list(),
            leaderboardScope === 'GLOBAL'
              ? analyticsApi.getGlobalLeaderboard()
              : analyticsApi.getQuizLeaderboard(leaderboardScope),
            analyticsApi.listBadges(),
            analyticsApi.getMyBadges(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(lbRes.isLiveBackend || badgesRes.isLiveBackend);
          if (quizRes.ok) setQuizzes(quizRes.data);
          if (lbRes.ok) setLeaderboard(lbRes.data);
          else setLeaderboard([]);

          if (badgesRes.ok) setBadges(badgesRes.data);
          if (myBadgesRes.ok) setMyBadges(myBadgesRes.data);
          else setMyBadges([]);

          setSectionError(collectErrors([lbRes, badgesRes]));
        } else if (
          targetPath === '/admin/roles' ||
          targetPath === '/admin/audit-logs' ||
          targetPath === '/admin/settings'
        ) {
          const [statsRes, healthRes, dbRes, pocRes, openApiRes, devicesRes] = await Promise.all([
            analyticsApi.getDashboardStats(),
            systemApi.getHealth(),
            systemApi.getDbHealth(),
            systemApi.getPocDbCheck(),
            systemApi.getOpenApi(),
            authUsersApi.listDevices(),
          ]);
          if (seq !== requestSeqRef.current) return;

          setIsLiveConnected(healthRes.isLiveBackend || dbRes.isLiveBackend);
          if (statsRes.ok) setDashboardStats(statsRes.data);
          if (healthRes.ok) setSystemHealth(healthRes.data);
          if (dbRes.data) setDbHealth(dbRes.data);
          if (pocRes.ok) setPocCheck(pocRes.data);
          if (openApiRes.ok) setOpenApiSpec(openApiRes.data);
          if (devicesRes.ok) setDevices(devicesRes.data);
          else setDevices([]);

          setSectionError(collectErrors([healthRes, dbRes]));
        }
      } catch (err: any) {
        if (seq !== requestSeqRef.current) return;
        setSectionError(err?.message || 'Unable to fetch data from Hono API.');
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoadingSection(false);
        }
      }
    },
    [selectedLeaderboardQuizId]
  );

  // Trigger live fetch automatically when switching sidebar tabs, changing API URL, or changing auth state
  useEffect(() => {
    loadSectionData(currentPath, selectedLeaderboardQuizId);
  }, [currentPath, selectedLeaderboardQuizId, apiUrl, authVersion, loadSectionData]);

  const handleRefreshActiveSection = useCallback(async () => {
    await Promise.all([
      loadSystemAndProfile(),
      loadSectionData(currentPath, selectedLeaderboardQuizId),
    ]);
  }, [currentPath, selectedLeaderboardQuizId, loadSectionData, loadSystemAndProfile]);

  const handleConfigureApiUrl = (newUrl: string) => {
    setApiBaseUrl(newUrl);
    const normalized = getApiBaseUrl();
    setApiUrlState(normalized);
    toast.info(`API Base URL updated to ${normalized}`);
  };

  const handleNavigate = (path: string) => {
    setCurrentPath(path);
    if (path === '/admin/questions/new') {
      setEditingQuestion(null);
    }
  };

  // ============================================================================
  // LIVE CATALOG CRUD HANDLERS
  // ============================================================================

  const handleAddCategory = async (c: CategoryDTO): Promise<boolean> => {
    const res = await categoriesApi.create({ name: c.nameEn, slug: c.slug });
    if (!res.ok) {
      toast.error(res.error || `Failed to create category (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Category "${c.nameEn}" saved to MySQL.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleUpdateCategory = async (c: CategoryDTO): Promise<boolean> => {
    const res = await categoriesApi.update(c.id, { name: c.nameEn, slug: c.slug });
    if (!res.ok) {
      toast.error(res.error || `Failed to update category (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Category "${c.nameEn}" updated.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleDeleteCategory = async (id: string) => {
    const res = await categoriesApi.remove(id);
    if (!res.ok) {
      toast.error(res.error || `Failed to delete category (HTTP ${res.status})`);
      return;
    }
    toast.success('Category deleted.');
    await loadSectionData(currentPath);
  };

  const handleAddExam = async (e: ExamDTO): Promise<boolean> => {
    const res = await examsApi.create({
      categoryId: e.categoryId,
      name: e.nameEn,
      slug: e.code || e.slug,
      description: e.description ?? null,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to create exam (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Exam "${e.nameEn}" saved to MySQL.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleUpdateExam = async (e: ExamDTO): Promise<boolean> => {
    const res = await examsApi.update(e.id, {
      categoryId: e.categoryId,
      name: e.nameEn,
      slug: e.code || e.slug,
      description: e.description ?? null,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to update exam (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Exam "${e.nameEn}" updated.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleDeleteExam = async (id: string) => {
    const res = await examsApi.remove(id);
    if (!res.ok) {
      toast.error(res.error || `Failed to delete exam (HTTP ${res.status})`);
      return;
    }
    toast.success('Exam deleted.');
    await loadSectionData(currentPath);
  };

  const handleAddSubject = async (s: SubjectDTO): Promise<boolean> => {
    const res = await subjectsApi.create({ name: s.nameEn, slug: s.code || s.slug });
    if (!res.ok) {
      toast.error(res.error || `Failed to create subject (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Subject "${s.nameEn}" saved to MySQL.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleUpdateSubject = async (s: SubjectDTO): Promise<boolean> => {
    const res = await subjectsApi.update(s.id, { name: s.nameEn, slug: s.code || s.slug });
    if (!res.ok) {
      toast.error(res.error || `Failed to update subject (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Subject "${s.nameEn}" updated.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleDeleteSubject = async (id: string) => {
    const res = await subjectsApi.remove(id);
    if (!res.ok) {
      toast.error(res.error || `Failed to delete subject (HTTP ${res.status})`);
      return;
    }
    toast.success('Subject deleted.');
    await loadSectionData(currentPath);
  };

  const handleAddTopic = async (t: TopicDTO): Promise<boolean> => {
    const res = await topicsApi.create({
      subjectId: t.subjectId || null,
      name: t.nameEn,
      slug: t.code || t.slug,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to create topic (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Topic "${t.nameEn}" saved to MySQL.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleUpdateTopic = async (t: TopicDTO): Promise<boolean> => {
    const res = await topicsApi.update(t.id, {
      subjectId: t.subjectId || null,
      name: t.nameEn,
      slug: t.code || t.slug,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to update topic (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Topic "${t.nameEn}" updated.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleDeleteTopic = async (id: string) => {
    const res = await topicsApi.remove(id);
    if (!res.ok) {
      toast.error(res.error || `Failed to delete topic (HTTP ${res.status})`);
      return;
    }
    toast.success('Topic deleted.');
    await loadSectionData(currentPath);
  };

  const handleAddChapter = async (c: ChapterDTO): Promise<boolean> => {
    const res = await chaptersApi.create({
      topicId: c.topicId || null,
      subjectId: c.subjectId || null,
      name: c.nameEn,
      slug: c.code || c.slug,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to create chapter (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Chapter "${c.nameEn}" saved to MySQL.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleUpdateChapter = async (c: ChapterDTO): Promise<boolean> => {
    const res = await chaptersApi.update(c.id, {
      topicId: c.topicId || null,
      subjectId: c.subjectId || null,
      name: c.nameEn,
      slug: c.code || c.slug,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to update chapter (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Chapter "${c.nameEn}" updated.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleDeleteChapter = async (id: string) => {
    const res = await chaptersApi.remove(id);
    if (!res.ok) {
      toast.error(res.error || `Failed to delete chapter (HTTP ${res.status})`);
      return;
    }
    toast.success('Chapter deleted.');
    await loadSectionData(currentPath);
  };

  // ============================================================================
  // LIVE QUIZ CRUD HANDLERS
  // ============================================================================

  const handleAddQuiz = async (q: QuizDTO): Promise<boolean> => {
    const passPct =
      q.totalMarks > 0 ? Math.min(100, Math.max(0, Math.round((q.passMarks / q.totalMarks) * 100))) : 50;
    const res = await quizzesApi.create({
      examId: q.examId,
      title: q.titleEn,
      slug: q.slug,
      description: q.titleBn && q.titleBn !== q.titleEn ? q.titleBn : null,
      status: q.status,
      price: q.isPaid ? q.priceBdt : 0,
      currency: 'BDT',
      durationSeconds: (q.durationMinutes || 60) * 60,
      passPercentage: passPct,
      negativeMark: q.negativeMark ?? 0,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to create quiz (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Quiz "${q.titleEn}" created in MySQL.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleUpdateQuiz = async (q: QuizDTO): Promise<boolean> => {
    const passPct =
      q.totalMarks > 0 ? Math.min(100, Math.max(0, Math.round((q.passMarks / q.totalMarks) * 100))) : 50;
    const res = await quizzesApi.update(q.id, {
      title: q.titleEn,
      description: q.titleBn && q.titleBn !== q.titleEn ? q.titleBn : null,
      status: q.status,
      price: q.isPaid ? q.priceBdt : 0,
      durationSeconds: (q.durationMinutes || 60) * 60,
      passPercentage: passPct,
      negativeMark: q.negativeMark ?? 0,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to update quiz (HTTP ${res.status})`);
      return false;
    }
    toast.success(`Quiz "${q.titleEn}" updated.`);
    await loadSectionData(currentPath);
    return true;
  };

  const handleDeleteQuiz = async (id: string) => {
    const res = await quizzesApi.remove(id);
    if (!res.ok) {
      toast.error(res.error || `Failed to delete quiz (HTTP ${res.status})`);
      return;
    }
    toast.success('Quiz deleted.');
    await loadSectionData(currentPath);
  };

  const handleDuplicateQuiz = async (q: QuizDTO) => {
    const copy: QuizDTO = {
      ...q,
      id: '',
      titleEn: `${q.titleEn} (Copy)`,
      titleBn: `${q.titleBn} (কপি)`,
      slug: `${q.slug}-copy-${Date.now().toString().slice(-3)}`,
    };
    await handleAddQuiz(copy);
  };

  // ============================================================================
  // LIVE QUESTION BANK CRUD HANDLERS
  // ============================================================================

  const handleSaveQuestion = async (saved: QuestionDTO) => {
    const payload = {
      subjectId: saved.subjectId,
      topicId: saved.topicId || null,
      chapterId: saved.chapterId || null,
      body: saved.titleEn,
      explanation: saved.explanationEn || null,
      difficulty: difficultyToNumber(saved.difficulty),
      marks: saved.positiveMarks,
      options: saved.options.map((o, idx) => ({
        text: o.textEn,
        isCorrect: o.isCorrect,
        position: idx + 1,
        imageUrl: o.imageUrl ?? null,
      })),
    };

    const isUpdate = Boolean(editingQuestion?.id && saved.id === editingQuestion.id);
    const res = isUpdate
      ? await questionsApi.update(saved.id, payload)
      : await questionsApi.create(payload);

    if (!res.ok) {
      toast.error(res.error || `Failed to save question (HTTP ${res.status})`);
      return;
    }

    toast.success(isUpdate ? 'Question updated in MySQL.' : 'Question created in MySQL.');
    setEditingQuestion(null);
    setCurrentPath('/admin/questions');
  };

  const handleDeleteQuestion = async (id: string) => {
    const res = await questionsApi.remove(id);
    if (!res.ok) {
      toast.error(res.error || `Failed to delete question (HTTP ${res.status})`);
      return;
    }
    toast.success('Question deleted from MySQL.');
    await loadSectionData(currentPath);
  };

  const handleDuplicateQuestion = async (q: QuestionDTO) => {
    const res = await questionsApi.create({
      subjectId: q.subjectId,
      topicId: q.topicId || null,
      chapterId: q.chapterId || null,
      body: `${q.titleEn} (Copy)`,
      explanation: q.explanationEn || null,
      difficulty: difficultyToNumber(q.difficulty),
      marks: q.positiveMarks,
      options: q.options.map((o, idx) => ({
        text: o.textEn,
        isCorrect: o.isCorrect,
        position: idx + 1,
        imageUrl: o.imageUrl ?? null,
      })),
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to duplicate question (HTTP ${res.status})`);
      return;
    }
    toast.success('Question duplicated in MySQL.');
    await loadSectionData(currentPath);
  };

  // ============================================================================
  // LIVE USERS, DEVICES, BOOKMARKS & PAYMENTS HANDLERS
  // ============================================================================

  const handleToggleUserStatus = async (userId: string, nextActive: boolean) => {
    const res = await authUsersApi.toggleUserStatus(userId, nextActive);
    if (!res.ok) {
      toast.error(res.error || `Failed to update user status (HTTP ${res.status})`);
      return;
    }
    toast.success(`User account ${nextActive ? 'activated' : 'suspended'}.`);
    await loadSectionData(currentPath);
  };

  const handleRegisterCurrentDevice = async () => {
    const deviceKey = `web-admin-${navigator.platform || 'browser'}-${Date.now().toString(36)}`;
    const res = await authUsersApi.registerDevice({
      deviceKey,
      platform: 'WEB',
      userAgent: navigator.userAgent,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to register device (HTTP ${res.status})`);
      return;
    }
    toast.success('Current browser device registered.');
    await loadSectionData(currentPath);
  };

  const handleRevokeDevice = async (deviceId: string) => {
    const res = await authUsersApi.revokeDevice(deviceId);
    if (!res.ok) {
      toast.error(res.error || `Failed to revoke device (HTTP ${res.status})`);
      return;
    }
    toast.success('Device session revoked.');
    await loadSectionData(currentPath);
  };

  const handleToggleBookmark = async (questionId: string) => {
    const res = await bookmarksApi.toggleBookmark(questionId);
    if (!res.ok) {
      toast.error(res.error || `Failed to toggle bookmark (HTTP ${res.status})`);
      return;
    }
    toast.success('Bookmark updated.');
    await loadSectionData(currentPath);
  };

  const handleToggleSavedQuiz = async (quizId: string) => {
    const res = await bookmarksApi.toggleSavedQuiz(quizId);
    if (!res.ok) {
      toast.error(res.error || `Failed to update saved quiz (HTTP ${res.status})`);
      return;
    }
    toast.success('Saved quiz list updated.');
    await loadSectionData(currentPath);
  };

  const handleCreateOrder = async (payload: {
    quizId: string;
    amount?: number;
    provider: string;
  }) => {
    const res = await paymentsApi.createOrder({
      quizId: payload.quizId,
      amount: payload.amount,
      currency: 'BDT',
      provider: payload.provider,
      idempotencyKey: `ord_${Date.now()}`,
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to create order (HTTP ${res.status})`);
      return;
    }
    toast.success('Order created in MySQL.');
    await loadSectionData(currentPath);
  };

  const handleVerifyPayment = async (orderId: string, provider?: string) => {
    const res = await paymentsApi.verifyPayment({
      orderId,
      status: 'PAID',
      provider: provider || 'SSLCOMMERZ',
    });
    if (!res.ok) {
      toast.error(res.error || `Failed to verify payment (HTTP ${res.status})`);
      return;
    }
    toast.success('Payment verified and QuizAccess unlocked.');
    await loadSectionData(currentPath);
  };

  // ============================================================================
  // LIVE API PLAYGROUND RUNNER
  // ============================================================================

  const handleRunApiTest = async (testKey: string) => {
    setApiLoading(true);
    setApiResponse(null);
    setApiStatus(null);

    try {
      const sampleQuizId = quizzes[0]?.id;
      let res: { status: number; ok: boolean; data: any };

      switch (testKey) {
        case 'health':
          res = await executeWorkerApi('/health', 'GET');
          break;
        case 'db_health':
          res = await executeWorkerApi('/db-health', 'GET');
          break;
        case 'analytics_stats':
          res = await executeWorkerApi('/analytics/stats', 'GET');
          break;
        case 'list_categories':
          res = await executeWorkerApi('/categories', 'GET');
          break;
        case 'list_exams':
          res = await executeWorkerApi('/exams', 'GET');
          break;
        case 'list_subjects':
          res = await executeWorkerApi('/subjects', 'GET');
          break;
        case 'list_topics':
          res = await executeWorkerApi('/topics', 'GET');
          break;
        case 'list_chapters':
          res = await executeWorkerApi('/chapters', 'GET');
          break;
        case 'list_quizzes':
          res = await executeWorkerApi('/quizzes', 'GET');
          break;
        case 'list_questions':
          res = await executeWorkerApi('/questions', 'GET');
          break;
        case 'clerk_me':
          res = await executeWorkerApi('/auth/me', 'GET');
          break;
        case 'list_users':
          res = await executeWorkerApi('/users', 'GET');
          break;
        case 'list_attempts':
          res = await executeWorkerApi('/attempts', 'GET');
          break;
        case 'list_orders':
          res = await executeWorkerApi('/orders', 'GET');
          break;
        case 'list_payments':
          res = await executeWorkerApi('/payments', 'GET');
          break;
        case 'leaderboard':
          res = await executeWorkerApi(
            sampleQuizId ? `/leaderboards/${encodeURIComponent(sampleQuizId)}` : '/leaderboards',
            'GET'
          );
          break;
        case 'badges':
          res = await executeWorkerApi('/badges', 'GET');
          break;
        default:
          res = await executeWorkerApi('/health', 'GET');
      }

      setApiStatus(res.status);
      setApiResponse(res.data);
      if (res.ok) {
        toast.success(`HTTP ${res.status} OK`);
      } else {
        toast.error(`HTTP ${res.status} — ${res.data?.error || 'Request failed'}`);
      }
    } catch (err: any) {
      setApiStatus(0);
      setApiResponse({ error: err?.message || 'Execution failed' });
      toast.error('Network error contacting live API.');
    } finally {
      setApiLoading(false);
    }
  };

  const sidebarQuizzesCount = dashboardStats?.totalQuizzes ?? (quizzes.length > 0 ? quizzes.length : null);
  const sidebarQuestionsCount = dashboardStats?.totalQuestions ?? (questions.length > 0 ? questions.length : null);

  return (
    <div
      className={`min-h-screen ${
        isDarkMode ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      } flex flex-col font-sans`}
    >
      <Toaster position="top-right" richColors theme={isDarkMode ? 'dark' : 'light'} />

      {/* Top Global Mode Switcher */}
      <div className="bg-slate-950 border-b border-slate-800 px-4 py-2 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-orange-400">JobExamBD Admin Console:</span>
          <span className="text-slate-400 hidden sm:inline">
            Live Hono Cloudflare Workers ({apiUrl}) • Hostinger MySQL (Drizzle)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode('admin')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
              viewMode === 'admin'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Admin Dashboard
          </button>
          <button
            onClick={() => {
              setViewMode('api-playground');
              if (!apiResponse) handleRunApiTest('analytics_stats');
            }}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition flex items-center gap-1.5 ${
              viewMode === 'api-playground'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Play className="h-3 w-3" /> Live API Runner
          </button>
        </div>
      </div>

      {viewMode === 'admin' ? (
        <div className="flex flex-1 overflow-hidden">
          <AdminSidebar
            currentPath={currentPath}
            onNavigate={handleNavigate}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            quizzesCount={sidebarQuizzesCount}
            questionsCount={sidebarQuestionsCount}
            currentUser={currentUser}
            isLiveConnected={isLiveConnected}
          />

          <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
            <AdminHeader
              currentPath={currentPath}
              onNavigate={handleNavigate}
              isDarkMode={isDarkMode}
              onToggleDarkMode={() => setIsDarkMode(!isDarkMode)}
              isLiveConnected={isLiveConnected}
              isRefreshing={isLoadingSection}
              apiUrl={apiUrl}
              systemHealth={systemHealth}
              dbHealth={dbHealth}
              onRefreshData={handleRefreshActiveSection}
              onConfigureApiUrl={handleConfigureApiUrl}
            />

            <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
              {currentPath === '/admin/dashboard' && (
                <DashboardPage
                  onNavigate={handleNavigate}
                  stats={dashboardStats}
                  health={systemHealth}
                  dbHealth={dbHealth}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                />
              )}

              {currentPath === '/admin/questions' && (
                <QuestionsPage
                  questions={questions}
                  subjects={subjects}
                  onNewQuestion={() => {
                    setEditingQuestion(null);
                    setCurrentPath('/admin/questions/new');
                  }}
                  onEditQuestion={(q) => {
                    setEditingQuestion(q);
                    setCurrentPath(`/admin/questions/${q.id}/edit`);
                  }}
                  onDeleteQuestion={handleDeleteQuestion}
                  onDuplicateQuestion={handleDuplicateQuestion}
                  onNavigateToImports={() => setCurrentPath('/admin/imports')}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                />
              )}

              {(currentPath === '/admin/questions/new' || currentPath.includes('/edit')) && (
                <QuestionEditor
                  initialData={editingQuestion}
                  categories={categories}
                  exams={exams}
                  subjects={subjects}
                  topics={topics}
                  chapters={chapters}
                  onSave={handleSaveQuestion}
                  onCancel={() => setCurrentPath('/admin/questions')}
                  onDuplicate={handleDuplicateQuestion}
                />
              )}

              {(currentPath === '/admin/categories' ||
                currentPath === '/admin/exams' ||
                currentPath === '/admin/subjects' ||
                currentPath === '/admin/topics' ||
                currentPath === '/admin/chapters') && (
                <CatalogPage
                  currentPath={currentPath}
                  categories={categories}
                  exams={exams}
                  subjects={subjects}
                  topics={topics}
                  chapters={chapters}
                  onAddCategory={handleAddCategory}
                  onUpdateCategory={handleUpdateCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onAddExam={handleAddExam}
                  onUpdateExam={handleUpdateExam}
                  onDeleteExam={handleDeleteExam}
                  onAddSubject={handleAddSubject}
                  onUpdateSubject={handleUpdateSubject}
                  onDeleteSubject={handleDeleteSubject}
                  onAddTopic={handleAddTopic}
                  onUpdateTopic={handleUpdateTopic}
                  onDeleteTopic={handleDeleteTopic}
                  onAddChapter={handleAddChapter}
                  onUpdateChapter={handleUpdateChapter}
                  onDeleteChapter={handleDeleteChapter}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                  isLiveConnected={isLiveConnected}
                />
              )}

              {currentPath === '/admin/quizzes' && (
                <QuizzesPage
                  quizzes={quizzes}
                  exams={exams}
                  onAddQuiz={handleAddQuiz}
                  onUpdateQuiz={handleUpdateQuiz}
                  onDeleteQuiz={handleDeleteQuiz}
                  onDuplicateQuiz={handleDuplicateQuiz}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                  isLiveConnected={isLiveConnected}
                />
              )}

              {currentPath === '/admin/imports' && (
                <ImportsPage
                  subjects={subjects}
                  topics={topics}
                  chapters={chapters}
                  onImportCompleted={() => loadSectionData('/admin/questions')}
                />
              )}

              {currentPath === '/admin/users' && (
                <UsersPage
                  users={users}
                  devices={devices}
                  currentUser={currentUser}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                  onToggleStatus={handleToggleUserStatus}
                  onRegisterCurrentDevice={handleRegisterCurrentDevice}
                  onRevokeDevice={handleRevokeDevice}
                />
              )}

              {(currentPath === '/admin/attempts' || currentPath === '/admin/results') && (
                <AttemptsResultsPage
                  attempts={attempts}
                  bookmarks={bookmarks}
                  savedQuizzes={savedQuizzes}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                  onToggleBookmark={handleToggleBookmark}
                  onToggleSavedQuiz={handleToggleSavedQuiz}
                />
              )}

              {(currentPath === '/admin/orders' ||
                currentPath === '/admin/payments' ||
                currentPath === '/admin/subscriptions' ||
                currentPath === '/admin/coupons') && (
                <PaymentsSubscriptionsPage
                  currentPath={currentPath}
                  orders={orders}
                  payments={payments}
                  quizAccessList={quizAccessList}
                  quizzes={quizzes}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                  onCreateOrder={handleCreateOrder}
                  onVerifyPayment={handleVerifyPayment}
                />
              )}

              {(currentPath === '/admin/leaderboards' ||
                currentPath === '/admin/achievements' ||
                currentPath === '/admin/notifications') && (
                <GamificationPage
                  currentPath={currentPath}
                  quizzes={quizzes}
                  leaderboard={leaderboard}
                  selectedQuizId={selectedLeaderboardQuizId}
                  onSelectQuizId={setSelectedLeaderboardQuizId}
                  badges={badges}
                  myBadges={myBadges}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                />
              )}

              {(currentPath === '/admin/roles' ||
                currentPath === '/admin/audit-logs' ||
                currentPath === '/admin/settings') && (
                <RolesAuditSettingsPage
                  currentPath={currentPath}
                  stats={dashboardStats}
                  health={systemHealth}
                  dbHealth={dbHealth}
                  pocCheck={pocCheck}
                  openApi={openApiSpec}
                  devices={devices}
                  apiUrl={apiUrl}
                  isLoading={isLoadingSection}
                  error={sectionError}
                  onRefresh={handleRefreshActiveSection}
                  onConfigureApiUrl={handleConfigureApiUrl}
                />
              )}
            </main>
          </div>
        </div>
      ) : (
        /* LIVE API RUNNER PLAYGROUND */
        <div className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Server className="h-5 w-5 text-orange-400" />
                  Live Hono API Endpoint Runner ({apiUrl})
                </h2>
                <p className="text-xs text-slate-400">
                  Executes real HTTP requests directly against your Cloudflare Worker + Hostinger MySQL API with your active Clerk Bearer token.
                </p>
              </div>
              <button
                onClick={() => setViewMode('admin')}
                className="px-3.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold self-start sm:self-auto"
              >
                Go to Admin Dashboard →
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  Select Live Endpoint:
                </span>

                {[
                  { key: 'analytics_stats', label: 'GET /api/v1/analytics/stats', desc: 'Live KPI totals, charts & recent attempts', badge: 'Analytics' },
                  { key: 'health', label: 'GET /api/v1/health', desc: 'Cloudflare Worker runtime status & bindings', badge: 'System' },
                  { key: 'db_health', label: 'GET /api/v1/db-health', desc: 'Hostinger MySQL connectivity & latency', badge: 'MySQL' },
                  { key: 'list_categories', label: 'GET /api/v1/categories', desc: 'Curriculum categories', badge: 'Catalog' },
                  { key: 'list_exams', label: 'GET /api/v1/exams', desc: 'Examinations linked to categories', badge: 'Catalog' },
                  { key: 'list_subjects', label: 'GET /api/v1/subjects', desc: 'Subjects catalog', badge: 'Catalog' },
                  { key: 'list_topics', label: 'GET /api/v1/topics', desc: 'Topics (nullable subjectId)', badge: 'Catalog' },
                  { key: 'list_chapters', label: 'GET /api/v1/chapters', desc: 'Chapters (nullable topicId)', badge: 'Catalog' },
                  { key: 'list_quizzes', label: 'GET /api/v1/quizzes', desc: 'Published & draft quizzes', badge: 'Quizzes' },
                  { key: 'list_questions', label: 'GET /api/v1/questions', desc: 'Question bank with options', badge: 'Questions' },
                  { key: 'clerk_me', label: 'GET /api/v1/auth/me', desc: 'Signed-in Clerk user profile (Auth)', badge: 'Auth' },
                  { key: 'list_users', label: 'GET /api/v1/users', desc: 'Registered candidates directory (Admin)', badge: 'Users' },
                  { key: 'list_attempts', label: 'GET /api/v1/attempts', desc: 'Candidate quiz attempts (Auth/Admin)', badge: 'Attempts' },
                  { key: 'list_orders', label: 'GET /api/v1/orders', desc: 'Orders ledger (Auth/Admin)', badge: 'Finance' },
                  { key: 'list_payments', label: 'GET /api/v1/payments', desc: 'Gateway payment records (Auth/Admin)', badge: 'Finance' },
                  { key: 'leaderboard', label: 'GET /api/v1/leaderboards', desc: 'Global or quiz leaderboard rankings', badge: 'Leaderboard' },
                  { key: 'badges', label: 'GET /api/v1/badges', desc: 'Achievement badges catalog', badge: 'Badges' },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setSelectedApiTest(item.key);
                      handleRunApiTest(item.key);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex flex-col gap-1 ${
                      selectedApiTest === item.key
                        ? 'bg-orange-600/15 border-orange-500 shadow-md shadow-orange-500/10'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-white truncate">
                        {item.label}
                      </span>
                      <span className="text-[10px] bg-slate-800 text-orange-400 font-mono px-1.5 py-0.5 rounded shrink-0">
                        {item.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-tight">{item.desc}</p>
                  </button>
                ))}
              </div>

              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">Live HTTP Response</span>
                    {apiStatus !== null && (
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                          apiStatus >= 200 && apiStatus < 300
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        HTTP {apiStatus}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleRunApiTest(selectedApiTest)}
                    disabled={apiLoading}
                    className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
                  >
                    <RotateCcw className={`h-3 w-3 ${apiLoading ? 'animate-spin' : ''}`} />
                    {apiLoading ? 'Executing...' : 'Re-run Endpoint'}
                  </button>
                </div>

                <div className="bg-slate-950 rounded-xl border border-slate-800 p-4 font-mono text-xs overflow-x-auto min-h-[380px] max-h-[460px] overflow-y-auto">
                  {apiLoading ? (
                    <div className="flex flex-col items-center justify-center h-72 text-slate-500 gap-2">
                      <RotateCcw className="h-6 w-6 animate-spin text-orange-500" />
                      <span>Calling {apiUrl}...</span>
                    </div>
                  ) : apiResponse ? (
                    <pre className="text-emerald-300 leading-relaxed text-[11px]">
                      {JSON.stringify(apiResponse, null, 2)}
                    </pre>
                  ) : (
                    <div className="text-slate-500 flex items-center justify-center h-72">
                      Select an endpoint from the left column to execute a live request.
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Database className="h-4 w-4 text-orange-400" /> Hostinger MySQL Drizzle Schema Overview:
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    <code>categories</code> → <code>exams</code> → <code>quizzes</code> → <code>quizQuestions</code> → <code>questions</code> → <code>options</code>. Topics (<code>subjectId</code> nullable) and Chapters (<code>topicId</code> nullable) organize subjects flexibly. <code>attempts</code>, <code>attemptAnswers</code>, <code>orders</code>, <code>payments</code>, and <code>quizAccess</code> power scoring and paid access.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

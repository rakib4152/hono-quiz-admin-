/**
 * Microservice: Analytics & Leaderboard Service
 * Database: Hostinger MySQL (attempts + users via Drizzle ORM) + badge catalog
 * Responsibilities: Quiz leaderboards with deterministic tie-breaking, earned badges
 */

import {
  attempts as attemptsTable,
  users as usersTable,
  categories as categoriesTable,
  exams as examsTable,
  subjects as subjectsTable,
  topics as topicsTable,
  chapters as chaptersTable,
  quizzes as quizzesTable,
  questions as questionsTable,
  orders as ordersTable,
  createDrizzleClient,
  endDrizzleConnection,
  type DrizzleDB,
} from '../../../packages/database/src/index.js';
import { and, desc, eq, sql } from 'drizzle-orm';

interface BadgeEntity {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
}

interface UserBadgeEntity {
  userId: string;
  badgeId: string;
  earnedAt: Date;
}

interface LeaderboardEntryEntity {
  id: string;
  userId: string;
  userName?: string | null;
  quizId: string;
  bestScore: number;
  bestPercentage: number;
  completedAt: Date | null;
  updatedAt: Date;
}

export const analyticsDb = {
  badges: new Map<string, BadgeEntity>(),
  userBadges: new Map<string, UserBadgeEntity>(),
  leaderboards: new Map<string, LeaderboardEntryEntity>(),
};

// Seed badge catalog
analyticsDb.badges.set('bdg_first_attempt', {
  id: 'bdg_first_attempt',
  name: 'First Exam Completed',
  description: 'Successfully submitted your first timed model test.',
  imageUrl: 'https://assets.jobexambd.com/badges/first-attempt.png',
});

analyticsDb.badges.set('bdg_gold', {
  id: 'bdg_gold',
  name: 'National Top 10% Ranker',
  description: 'Scored 90%+ in a national preliminary model examination.',
  imageUrl: 'https://assets.jobexambd.com/badges/gold.png',
});

analyticsDb.badges.set('bdg_streak', {
  id: 'bdg_streak',
  name: '7-Day Examination Streak',
  description: 'Completed at least one daily timed quiz for 7 consecutive days.',
  imageUrl: 'https://assets.jobexambd.com/badges/streak.png',
});

async function withOptionalDb<T>(
  env: any,
  fn: (db: DrizzleDB) => Promise<T>
): Promise<T | null> {
  let db: DrizzleDB | null = null;
  try {
    db = await createDrizzleClient(env);
    return await fn(db);
  } catch (err) {
    console.warn('[analytics-service] DB query fell back to memory store:', (err as any)?.message || err);
    return null;
  } finally {
    if (db) {
      await endDrizzleConnection(db).catch(() => {});
    }
  }
}

export const analyticsService = {
  async handle(req: {
    path: string;
    method: string;
    body?: any;
    correlationId: string;
    userId?: string;
    userRole?: string;
    env?: any;
  }) {
    const { path, method, body, correlationId, userId, userRole, env } = req;
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPER_ADMIN';

    // =========================================================================
    // 0. PLATFORM ANALYTICS & DASHBOARD METRICS (GET /analytics/stats)
    // =========================================================================
    if ((path === '/analytics/stats' || path === '/analytics/dashboard') && method === 'GET') {
      const dbStats = await withOptionalDb(env, async (db) => {
        const [
          usersCountRows,
          activeAttemptsRows,
          totalAttemptsRows,
          questionsCountRows,
          quizzesCountRows,
          categoriesCountRows,
          examsCountRows,
          subjectsCountRows,
          topicsCountRows,
          chaptersCountRows,
          attemptRows,
        ] = await Promise.all([
          db.select({ count: sql<number>`count(*)` }).from(usersTable),
          db
            .select({ count: sql<number>`count(*)` })
            .from(attemptsTable)
            .where(eq(attemptsTable.status, 'IN_PROGRESS')),
          db.select({ count: sql<number>`count(*)` }).from(attemptsTable),
          db.select({ count: sql<number>`count(*)` }).from(questionsTable),
          db.select({ count: sql<number>`count(*)` }).from(quizzesTable),
          db.select({ count: sql<number>`count(*)` }).from(categoriesTable),
          db.select({ count: sql<number>`count(*)` }).from(examsTable),
          db.select({ count: sql<number>`count(*)` }).from(subjectsTable),
          db.select({ count: sql<number>`count(*)` }).from(topicsTable),
          db.select({ count: sql<number>`count(*)` }).from(chaptersTable),
          db
            .select({
              id: attemptsTable.id,
              quizId: attemptsTable.quizId,
              status: attemptsTable.status,
              score: attemptsTable.score,
              maxScore: attemptsTable.maxScore,
              percentage: attemptsTable.percentage,
              startedAt: attemptsTable.startedAt,
              submittedAt: attemptsTable.submittedAt,
              userEmail: usersTable.email,
              userName: usersTable.name,
              quizTitle: quizzesTable.title,
            })
            .from(attemptsTable)
            .leftJoin(usersTable, eq(attemptsTable.userId, usersTable.id))
            .leftJoin(quizzesTable, eq(attemptsTable.quizId, quizzesTable.id))
            .orderBy(desc(attemptsTable.startedAt))
            .limit(200),
        ]);

        // Group attempts by calendar day (YYYY-MM-DD) for live chart
        const attemptsByDay = new Map<string, number>();
        for (const a of attemptRows) {
          const dt = a.startedAt ? new Date(a.startedAt) : null;
          if (!dt || Number.isNaN(dt.getTime())) continue;
          const key = dt.toISOString().slice(0, 10);
          attemptsByDay.set(key, (attemptsByDay.get(key) || 0) + 1);
        }
        const attemptsSeries = Array.from(attemptsByDay.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .slice(-14)
          .map(([label, attempts]) => ({ label, attempts }));

        let totalOrders = 0;
        let totalRevenueBdt = 0;
        let revenueSeries: { label: string; revenue: number; orders: number }[] = [];
        let roleCounts: Record<string, number> | null = null;
        let recentAttempts: any[] = [];

        if (isAdmin) {
          const [orderRows, roleRows] = await Promise.all([
            db
              .select({
                amount: ordersTable.amount,
                status: ordersTable.status,
                createdAt: ordersTable.createdAt,
              })
              .from(ordersTable)
              .orderBy(desc(ordersTable.createdAt)),
            db
              .select({
                role: usersTable.role,
                count: sql<number>`count(*)`,
              })
              .from(usersTable)
              .groupBy(usersTable.role),
          ]);

          totalOrders = orderRows.length;
          const revByDay = new Map<string, { revenue: number; orders: number }>();
          for (const o of orderRows) {
            if (o.status === 'PAID') {
              totalRevenueBdt += Number(o.amount || 0);
            }
            const dt = o.createdAt ? new Date(o.createdAt) : null;
            if (!dt || Number.isNaN(dt.getTime())) continue;
            const key = dt.toISOString().slice(0, 10);
            const cur = revByDay.get(key) || { revenue: 0, orders: 0 };
            cur.orders += 1;
            if (o.status === 'PAID') {
              cur.revenue += Number(o.amount || 0);
            }
            revByDay.set(key, cur);
          }

          revenueSeries = Array.from(revByDay.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-14)
            .map(([label, val]) => ({ label, revenue: val.revenue, orders: val.orders }));

          roleCounts = {};
          for (const r of roleRows) {
            roleCounts[String(r.role)] = Number(r.count || 0);
          }

          recentAttempts = attemptRows.slice(0, 10).map((a) => ({
            id: a.id,
            quizId: a.quizId,
            quizTitle: a.quizTitle || a.quizId,
            userName: a.userName || null,
            userEmail: a.userEmail || null,
            status: a.status,
            score: Number(a.score || 0),
            maxScore: Number(a.maxScore || 0),
            percentage: Number(a.percentage || 0),
            startedAt: a.startedAt,
            submittedAt: a.submittedAt,
          }));
        }

        return {
          totalUsers: Number(usersCountRows[0]?.count || 0),
          activeLiveTakers: Number(activeAttemptsRows[0]?.count || 0),
          totalAttempts: Number(totalAttemptsRows[0]?.count || 0),
          totalQuestions: Number(questionsCountRows[0]?.count || 0),
          totalQuizzes: Number(quizzesCountRows[0]?.count || 0),
          totalCategories: Number(categoriesCountRows[0]?.count || 0),
          totalExams: Number(examsCountRows[0]?.count || 0),
          totalSubjects: Number(subjectsCountRows[0]?.count || 0),
          totalTopics: Number(topicsCountRows[0]?.count || 0),
          totalChapters: Number(chaptersCountRows[0]?.count || 0),
          totalOrders: isAdmin ? totalOrders : null,
          totalRevenueBdt: isAdmin ? totalRevenueBdt : null,
          revenueRestricted: !isAdmin,
          roleCounts,
          attemptsSeries,
          revenueSeries,
          recentAttempts,
          generatedAt: new Date().toISOString(),
        };
      });

      if (!dbStats) {
        return {
          status: 503,
          data: {
            success: false,
            error: 'Analytics database query failed. Verify Hostinger MySQL connectivity.',
            correlationId,
          },
        };
      }

      return {
        status: 200,
        data: {
          success: true,
          stats: dbStats,
          data: dbStats,
          correlationId,
        },
      };
    }

    // =========================================================================
    // 0b. GLOBAL LEADERBOARD (GET /leaderboards)
    // =========================================================================
    if (path === '/leaderboards' && method === 'GET') {
      const dbRows = await withOptionalDb(env, async (db) => {
        return db
          .select({
            attemptId: attemptsTable.id,
            userId: attemptsTable.userId,
            userName: usersTable.name,
            quizId: attemptsTable.quizId,
            quizTitle: quizzesTable.title,
            score: attemptsTable.score,
            percentage: attemptsTable.percentage,
            submittedAt: attemptsTable.submittedAt,
          })
          .from(attemptsTable)
          .leftJoin(usersTable, eq(attemptsTable.userId, usersTable.id))
          .leftJoin(quizzesTable, eq(attemptsTable.quizId, quizzesTable.id))
          .where(eq(attemptsTable.status, 'SUBMITTED'))
          .orderBy(desc(attemptsTable.score))
          .limit(200);
      });

      const aggByUser = new Map<
        string,
        {
          userId: string;
          userName: string | null;
          bestScore: number;
          totalScore: number;
          totalPercentage: number;
          attemptsCount: number;
          lastSubmittedAt: Date | null;
          topQuizTitle: string | null;
        }
      >();

      if (dbRows) {
        for (const row of dbRows) {
          const cur = aggByUser.get(row.userId);
          const score = Number(row.score || 0);
          const pct = Number(row.percentage || 0);
          if (!cur) {
            aggByUser.set(row.userId, {
              userId: row.userId,
              userName: row.userName || null,
              bestScore: score,
              totalScore: score,
              totalPercentage: pct,
              attemptsCount: 1,
              lastSubmittedAt: row.submittedAt,
              topQuizTitle: row.quizTitle || row.quizId,
            });
          } else {
            cur.totalScore += score;
            cur.totalPercentage += pct;
            cur.attemptsCount += 1;
            if (score > cur.bestScore) {
              cur.bestScore = score;
              cur.topQuizTitle = row.quizTitle || row.quizId;
            }
            if (row.submittedAt && (!cur.lastSubmittedAt || row.submittedAt > cur.lastSubmittedAt)) {
              cur.lastSubmittedAt = row.submittedAt;
            }
          }
        }
      }

      const entries = Array.from(aggByUser.values())
        .sort((a, b) => {
          if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
          return b.totalPercentage / b.attemptsCount - a.totalPercentage / a.attemptsCount;
        })
        .map((item, idx) => ({
          rank: idx + 1,
          userId: item.userId,
          userName: item.userName || `Candidate ${item.userId.slice(-6)}`,
          score: Math.round(item.bestScore * 100) / 100,
          percentage: Math.round((item.totalPercentage / item.attemptsCount) * 100) / 100,
          attemptsCount: item.attemptsCount,
          quizTitle: item.topQuizTitle,
          completedAt: item.lastSubmittedAt,
        }));

      return {
        status: 200,
        data: {
          success: true,
          count: entries.length,
          leaderboard: entries,
          data: entries,
          correlationId,
        },
      };
    }

    // =========================================================================
    // 1. GET QUIZ LEADERBOARD
    //    Supports BOTH GET /leaderboards/:quizId AND GET /leaderboards/quizzes/:quizId
    // =========================================================================
    const matchQuizLb =
      path.match(/^\/leaderboards\/quizzes\/([^/]+)$/) ||
      path.match(/^\/leaderboards\/([^/]+)$/);

    if (matchQuizLb && method === 'GET') {
      const quizId = matchQuizLb[1];

      // Merge submitted attempts from MySQL with in-memory entries (best score per user)
      const bestByUser = new Map<string, LeaderboardEntryEntity>();

      for (const lb of analyticsDb.leaderboards.values()) {
        if (lb.quizId === quizId) {
          bestByUser.set(lb.userId, lb);
        }
      }

      const dbRows = await withOptionalDb(env, async (db) => {
        return db
          .select({
            attemptId: attemptsTable.id,
            userId: attemptsTable.userId,
            userName: usersTable.name,
            score: attemptsTable.score,
            percentage: attemptsTable.percentage,
            submittedAt: attemptsTable.submittedAt,
          })
          .from(attemptsTable)
          .leftJoin(usersTable, eq(attemptsTable.userId, usersTable.id))
          .where(and(eq(attemptsTable.quizId, quizId), eq(attemptsTable.status, 'SUBMITTED')))
          .orderBy(desc(attemptsTable.score));
      });

      if (dbRows) {
        for (const row of dbRows) {
          const existing = bestByUser.get(row.userId);
          if (!existing || row.score > existing.bestScore) {
            bestByUser.set(row.userId, {
              id: row.attemptId,
              userId: row.userId,
              userName: row.userName || null,
              quizId,
              bestScore: row.score,
              bestPercentage: row.percentage,
              completedAt: row.submittedAt,
              updatedAt: row.submittedAt || new Date(),
            });
          }
        }
      }

      const entries = Array.from(bestByUser.values())
        .sort((a, b) => {
          if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
          return (a.completedAt?.getTime() || 0) - (b.completedAt?.getTime() || 0);
        })
        .map((lb, index) => ({
          rank: index + 1,
          userId: lb.userId,
          userName: lb.userName || undefined,
          score: lb.bestScore,
          percentage: lb.bestPercentage,
          completedAt: lb.completedAt,
          updatedAt: lb.updatedAt,
        }));

      return {
        status: 200,
        data: {
          success: true,
          quizId,
          count: entries.length,
          leaderboard: entries,
          data: entries,
          correlationId,
        },
      };
    }

    // =========================================================================
    // 2. LIST ALL BADGES (GET /badges)
    // =========================================================================
    if (path === '/badges' && method === 'GET') {
      const allBadges = Array.from(analyticsDb.badges.values());
      return {
        status: 200,
        data: { success: true, count: allBadges.length, badges: allBadges, data: allBadges, correlationId },
      };
    }

    // =========================================================================
    // 3. GET USER EARNED BADGES (GET /badges/my AND GET /users/me/badges)
    // =========================================================================
    if ((path === '/badges/my' || path === '/users/me/badges') && method === 'GET') {
      if (!userId) {
        return {
          status: 401,
          data: { success: false, error: 'Authentication required (Bearer token missing or invalid)', correlationId },
        };
      }

      const earnedMap = new Map<string, { badge: BadgeEntity; earnedAt: Date }>();

      for (const ub of analyticsDb.userBadges.values()) {
        if (ub.userId === userId) {
          const badge = analyticsDb.badges.get(ub.badgeId);
          if (badge) {
            earnedMap.set(badge.id, { badge, earnedAt: ub.earnedAt });
          }
        }
      }

      // Compute badges from persisted MySQL submitted attempts as well
      const dbAttempts = await withOptionalDb(env, async (db) => {
        return db
          .select({
            percentage: attemptsTable.percentage,
            submittedAt: attemptsTable.submittedAt,
          })
          .from(attemptsTable)
          .where(and(eq(attemptsTable.userId, userId), eq(attemptsTable.status, 'SUBMITTED')));
      });

      if (dbAttempts && dbAttempts.length > 0) {
        const firstBadge = analyticsDb.badges.get('bdg_first_attempt');
        if (firstBadge && !earnedMap.has(firstBadge.id)) {
          earnedMap.set(firstBadge.id, {
            badge: firstBadge,
            earnedAt: dbAttempts[0].submittedAt || new Date(),
          });
        }
        const highScorer = dbAttempts.find((a) => Number(a.percentage) >= 90);
        const goldBadge = analyticsDb.badges.get('bdg_gold');
        if (highScorer && goldBadge && !earnedMap.has(goldBadge.id)) {
          earnedMap.set(goldBadge.id, {
            badge: goldBadge,
            earnedAt: highScorer.submittedAt || new Date(),
          });
        }
      }

      const myBadges = Array.from(earnedMap.values()).map(({ badge, earnedAt }) => ({
        ...badge,
        earnedAt,
      }));

      return {
        status: 200,
        data: {
          success: true,
          userId,
          count: myBadges.length,
          badges: myBadges,
          data: myBadges,
          correlationId,
        },
      };
    }

    // Inter-Service Internal Update: POST /internal/record-attempt-result
    if (path === '/internal/record-attempt-result' && method === 'POST') {
      const { userId: targetUserId, quizId, score, percentage } = body || {};
      if (!targetUserId || !quizId) {
        return { status: 400, data: { success: false, error: 'userId and quizId required', correlationId } };
      }

      const lbKey = `${targetUserId}_${quizId}`;
      const existing = analyticsDb.leaderboards.get(lbKey);

      if (!existing || Number(score) > existing.bestScore) {
        analyticsDb.leaderboards.set(lbKey, {
          id: `lb_${Date.now()}`,
          userId: targetUserId,
          quizId,
          bestScore: Number(score),
          bestPercentage: Number(percentage),
          completedAt: new Date(),
          updatedAt: new Date(),
        });
      }

      const firstKey = `${targetUserId}_bdg_first_attempt`;
      if (!analyticsDb.userBadges.has(firstKey)) {
        analyticsDb.userBadges.set(firstKey, {
          userId: targetUserId,
          badgeId: 'bdg_first_attempt',
          earnedAt: new Date(),
        });
      }

      if (Number(percentage) >= 90) {
        const badgeKey = `${targetUserId}_bdg_gold`;
        if (!analyticsDb.userBadges.has(badgeKey)) {
          analyticsDb.userBadges.set(badgeKey, {
            userId: targetUserId,
            badgeId: 'bdg_gold',
            earnedAt: new Date(),
          });
        }
      }

      return { status: 200, data: { success: true, updated: true, correlationId } };
    }

    return { status: 404, data: { success: false, error: `Analytics route '${path}' not found`, correlationId } };
  },
};
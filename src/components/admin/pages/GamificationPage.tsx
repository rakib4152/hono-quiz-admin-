import React, { useState, useEffect } from 'react';
import {
  Award,
  Trophy,
  Bell,
  RefreshCw,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Info,
} from 'lucide-react';
import {
  QuizDTO,
  LeaderboardEntryDTO,
  BadgeDTO,
} from '../../../lib/api.js';
import { Button } from '../../ui/button.js';
import { Badge } from '../../ui/badge.js';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card.js';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs.js';

interface GamificationPageProps {
  currentPath?: string;
  quizzes: QuizDTO[];
  leaderboard: LeaderboardEntryDTO[];
  selectedQuizId: string;
  onSelectQuizId: (quizId: string) => void;
  badges: BadgeDTO[];
  myBadges: BadgeDTO[];
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

export const GamificationPage: React.FC<GamificationPageProps> = ({
  currentPath = '/admin/leaderboards',
  quizzes,
  leaderboard,
  selectedQuizId,
  onSelectQuizId,
  badges,
  myBadges,
  isLoading = false,
  error = null,
  onRefresh,
}) => {
  const determineTab = (path: string) => {
    if (path.includes('achievements')) return 'badges';
    if (path.includes('notifications')) return 'broadcast';
    return 'leaderboard';
  };

  const [activeTab, setActiveTab] = useState<string>(determineTab(currentPath));

  useEffect(() => {
    setActiveTab(determineTab(currentPath));
  }, [currentPath]);

  const earnedBadgeIds = new Set(myBadges.map((b) => b.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            Candidate Leaderboards, Badges & Notifications
          </h2>
          <p className="text-xs text-slate-400">
            Live rankings and achievement badges fetched directly from /api/v1/leaderboards and /api/v1/badges.
          </p>
        </div>

        {onRefresh && (
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 text-slate-300 hover:text-white self-start sm:self-auto"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
            Refresh
          </Button>
        )}
      </div>

      {error && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-xl flex items-center justify-between gap-3 text-rose-200">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <div>
              <span className="font-semibold text-rose-300">API Error:</span> {error}
            </div>
          </div>
          {onRefresh && (
            <Button
              size="sm"
              variant="outline"
              onClick={onRefresh}
              className="h-7 text-xs border-rose-700 bg-rose-900/30 text-rose-200 hover:bg-rose-900/50"
            >
              Retry
            </Button>
          )}
        </div>
      )}

      {isLoading && (
        <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-center gap-3 text-xs text-slate-400">
          <Loader2 className="h-5 w-5 text-orange-500 animate-spin" />
          Loading live leaderboard & badge catalog from Hono API...
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-900 border border-slate-800">
          <TabsTrigger value="leaderboard" className="text-xs gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-amber-400" /> Leaderboard ({leaderboard.length})
          </TabsTrigger>
          <TabsTrigger value="badges" className="text-xs gap-1.5">
            <Award className="h-3.5 w-3.5 text-orange-400" /> Badges & Achievements ({badges.length})
          </TabsTrigger>
          <TabsTrigger value="broadcast" className="text-xs gap-1.5">
            <Bell className="h-3.5 w-3.5 text-blue-400" /> Push Notifications
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Live Leaderboard */}
        <TabsContent value="leaderboard" className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 font-medium">Ranking Scope:</span>
              <select
                value={selectedQuizId}
                onChange={(e) => onSelectQuizId(e.target.value)}
                className="h-8 rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-slate-200 outline-none focus:border-orange-500"
              >
                <option value="GLOBAL">All Quizzes (Global Cumulative Leaderboard)</option>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.titleEn}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-[11px] font-mono text-slate-400">
              Endpoint: {selectedQuizId === 'GLOBAL' ? 'GET /api/v1/leaderboards' : `GET /api/v1/leaderboards/${selectedQuizId}`}
            </span>
          </div>

          <div className="rounded-xl border border-slate-800 overflow-x-auto bg-slate-900">
            {leaderboard.length === 0 && !isLoading ? (
              <div className="p-10 text-center space-y-2">
                <Trophy className="h-8 w-8 text-slate-600 mx-auto" />
                <div className="text-sm font-semibold text-slate-300">No leaderboard entries yet</div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Rankings are calculated automatically once candidates submit completed quiz attempts.
                </p>
              </div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 border-b border-slate-800 text-slate-400">
                  <tr>
                    <th className="p-3">Rank</th>
                    <th className="p-3">Candidate</th>
                    <th className="p-3">Score</th>
                    <th className="p-3">Accuracy / %</th>
                    <th className="p-3">{selectedQuizId === 'GLOBAL' ? 'Attempts' : 'Completed At'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-200">
                  {leaderboard.map((lb) => (
                    <tr key={`${lb.userId}-${lb.rank}`} className="hover:bg-slate-800/40">
                      <td className="p-3 font-mono font-bold text-orange-400">#{lb.rank}</td>
                      <td className="p-3">
                        <div className="font-semibold text-white">{lb.userName || lb.userId}</div>
                        <div className="text-[10px] font-mono text-slate-500">{lb.userId}</div>
                      </td>
                      <td className="p-3 font-mono font-bold text-amber-400">
                        {Number(lb.score ?? 0).toLocaleString()}
                      </td>
                      <td className="p-3 text-emerald-400 font-mono font-semibold">
                        {Number(lb.percentage ?? 0).toFixed(1)}%
                      </td>
                      <td className="p-3 font-mono text-slate-400 text-[11px]">
                        {selectedQuizId === 'GLOBAL'
                          ? `${lb.attemptsCount ?? 1} submitted`
                          : lb.completedAt || lb.updatedAt
                            ? new Date(lb.completedAt || lb.updatedAt || '').toLocaleString()
                            : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </TabsContent>

        {/* Tab 2: Live Badges */}
        <TabsContent value="badges" className="space-y-4 pt-2">
          {badges.length === 0 && !isLoading ? (
            <Card className="border-slate-800 bg-slate-900">
              <CardContent className="p-10 text-center space-y-2">
                <Award className="h-8 w-8 text-slate-600 mx-auto" />
                <div className="text-sm font-semibold text-slate-300">No badges configured in database</div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  The live <code className="text-orange-400">badges</code> table currently returned 0 records from GET /api/v1/badges.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {badges.map((b) => {
                const earned = earnedBadgeIds.has(b.id);
                return (
                  <Card key={b.id} className="border-slate-800 bg-slate-900">
                    <CardContent className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          {b.imageUrl ? (
                            <img
                              src={b.imageUrl}
                              alt={b.name}
                              className="h-9 w-9 rounded-lg object-cover border border-slate-700"
                            />
                          ) : (
                            <div className="h-9 w-9 rounded-lg bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-400">
                              <Award className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-white text-sm">{b.name}</div>
                            <div className="text-[10px] font-mono text-slate-500">{b.id}</div>
                          </div>
                        </div>
                        {earned && (
                          <Badge variant="success" className="text-[10px] gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Earned
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
                        {b.description || 'Awarded automatically by scoring rules.'}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {myBadges.length > 0 && (
            <Card className="border-slate-800 bg-slate-900/80">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs text-slate-300">
                  Earned by Your Signed-In Account (GET /api/v1/badges/my)
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {myBadges.map((b) => (
                  <Badge key={b.id} variant="outline" className="text-xs border-emerald-500/40 text-emerald-300">
                    {b.name}
                    {b.earnedAt ? ` • ${new Date(b.earnedAt).toLocaleDateString()}` : ''}
                  </Badge>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab 3: Push Broadcast Status */}
        <TabsContent value="broadcast" className="space-y-4 pt-2">
          <Card className="max-w-2xl border-slate-800 bg-slate-900">
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2 text-white">
                <Info className="h-4 w-4 text-sky-400" />
                Push Notification Dispatch Queue
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs text-slate-400">
              <p>
                No broadcast push dispatch endpoint is currently registered on{' '}
                <code className="text-orange-400">api.jobexambd.com</code>. Rather than simulating a fake send,
                this view stays inactive until a Cloudflare Queue / Expo Push or FCM broadcast route is deployed in the backend.
              </p>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300">
                Registered active device tokens can be inspected under Users & Candidates → Active Devices (GET /api/v1/devices).
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

import React from 'react';
import {
  Users,
  FileQuestion,
  Receipt,
  Activity,
  Award,
  Zap,
  AlertCircle,
  Loader2,
  RefreshCw,
  Database,
  Layers,
  Lock,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card.js';
import { Badge } from '../../ui/badge.js';
import { Button } from '../../ui/button.js';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import type { DashboardStatsDTO, DbHealthDTO, SystemHealthDTO } from '../../../lib/api.js';

interface DashboardPageProps {
  onNavigate: (path: string) => void;
  stats: DashboardStatsDTO | null;
  health: SystemHealthDTO | null;
  dbHealth: DbHealthDTO | null;
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  stats,
  health,
  dbHealth,
  isLoading,
  error,
  onRefresh,
}) => {
  const attemptsSeries = stats?.attemptsSeries ?? [];
  const revenueSeries = stats?.revenueSeries ?? [];
  const recentAttempts = stats?.recentAttempts ?? [];

  return (
    <div className="space-y-6">
      {/* Top Banner: Live Edge & Hostinger MySQL Diagnostics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl bg-gradient-to-r from-orange-950/40 via-slate-900 to-slate-900 border border-orange-500/30 gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shrink-0">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                {health
                  ? `Cloudflare Hono Gateway (${health.status})`
                  : 'Checking Cloudflare Hono Gateway...'}
              </span>
              <span
                className={`h-2 w-2 rounded-full ${
                  dbHealth?.connected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                }`}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              {dbHealth?.connected
                ? `Hostinger MySQL (${dbHealth.targetDatabase || dbHealth.database || 'u427015050_drizzle'}) reachable • ping ${dbHealth.latencyMs ?? 0}ms`
                : dbHealth?.error || 'Live metrics powered by /api/v1/analytics/stats & /api/v1/db-health'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant="outline"
            className={`text-xs ${
              dbHealth?.connected
                ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
                : 'text-amber-400 border-amber-500/30 bg-amber-500/10'
            }`}
          >
            <Database className="h-3 w-3 mr-1" />
            {dbHealth?.connected ? `MySQL ${dbHealth.latencyMs ?? 0}ms` : 'DB Pending'}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-7 gap-1.5 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:text-white"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
            Sync Live Stats
          </Button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-xl flex items-center justify-between gap-3 text-rose-200">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>
              <strong className="text-rose-300">Live Analytics Error:</strong> {error}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            className="h-7 text-xs border-rose-700 bg-rose-900/30 text-rose-200 hover:bg-rose-900/50"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Initial Loading State */}
      {isLoading && !stats ? (
        <div className="p-12 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-7 w-7 text-orange-500 animate-spin" />
          <div className="text-xs text-slate-400">
            Fetching real-time counts and charts from api.jobexambd.com...
          </div>
        </div>
      ) : (
        <>
          {/* KPI Cards Grid (100% Live MySQL Counts) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-slate-400">
                  Total Registered Candidates
                </CardTitle>
                <Users className="h-4 w-4 text-orange-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white tracking-tight">
                  {stats ? stats.totalUsers.toLocaleString() : '—'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  Live count from MySQL <code className="text-slate-300">users</code> table
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-slate-400">
                  Active Live Exam Takers
                </CardTitle>
                <Activity className="h-4 w-4 text-emerald-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-400 tracking-tight">
                  {stats ? stats.activeLiveTakers.toLocaleString() : '—'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {stats
                    ? `${stats.totalAttempts.toLocaleString()} total recorded attempts`
                    : 'In-progress attempts'}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-slate-400">
                  Question Bank Volume
                </CardTitle>
                <FileQuestion className="h-4 w-4 text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white tracking-tight">
                  {stats ? stats.totalQuestions.toLocaleString() : '—'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {stats
                    ? `${stats.totalQuizzes} quizzes • ${stats.totalSubjects} subjects • ${stats.totalTopics} topics`
                    : 'Bangla & English MCQs'}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-slate-400">
                  Total Revenue (Paid Orders)
                </CardTitle>
                <Receipt className="h-4 w-4 text-amber-400" />
              </CardHeader>
              <CardContent>
                {stats?.revenueRestricted ? (
                  <>
                    <div className="text-lg font-bold text-amber-400 flex items-center gap-1.5">
                      <Lock className="h-4 w-4" /> Admin Sign-In Required
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Sign in with an Admin account to view revenue totals
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-bold text-white tracking-tight">
                      {stats && stats.totalRevenueBdt !== null
                        ? `৳ ${stats.totalRevenueBdt.toLocaleString()}`
                        : '—'}
                    </div>
                    <div className="text-[11px] text-emerald-400 mt-1">
                      {stats && stats.totalOrders !== null
                        ? `${stats.totalOrders.toLocaleString()} total orders (SSLCommerz / AamarPay)`
                        : 'Paid orders in BDT'}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Live Catalog Breakdown Strip */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Categories', value: stats.totalCategories, path: '/admin/categories' },
                { label: 'Exams', value: stats.totalExams, path: '/admin/exams' },
                { label: 'Subjects', value: stats.totalSubjects, path: '/admin/subjects' },
                { label: 'Topics', value: stats.totalTopics, path: '/admin/topics' },
                { label: 'Chapters', value: stats.totalChapters, path: '/admin/chapters' },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => onNavigate(item.path)}
                  className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-orange-500/40 text-left transition"
                >
                  <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <Layers className="h-3 w-3 text-orange-400" /> {item.label}
                  </div>
                  <div className="text-lg font-bold font-mono text-white mt-0.5">
                    {item.value.toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Analytics Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Attempts Over Time */}
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-sm">Examination Attempts Activity</CardTitle>
                  <p className="text-xs text-slate-400">
                    Daily recorded exam attempts from Hostinger MySQL
                  </p>
                </div>
                <Badge variant="outline" className="text-xs text-orange-400 border-orange-500/30">
                  Live MySQL Series
                </Badge>
              </CardHeader>
              <CardContent className="h-64 pt-4">
                {attemptsSeries.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                    <Activity className="h-6 w-6 text-slate-600 mb-2" />
                    No quiz attempts recorded in the database yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={attemptsSeries}>
                      <defs>
                        <linearGradient id="colorAttempts" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f97316" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="attempts"
                        stroke="#f97316"
                        fillOpacity={1}
                        fill="url(#colorAttempts)"
                        name="Attempts"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Revenue Bar Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Paid Orders Revenue (BDT)</CardTitle>
                <p className="text-xs text-slate-400">Daily settled volume in BDT</p>
              </CardHeader>
              <CardContent className="h-64 pt-4">
                {stats?.revenueRestricted ? (
                  <div className="h-full flex flex-col items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl text-center px-4">
                    <Lock className="h-6 w-6 text-amber-500/70 mb-2" />
                    Sign in as an Administrator to view live revenue breakdown.
                  </div>
                ) : revenueSeries.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl text-center px-4">
                    <Receipt className="h-6 w-6 text-slate-600 mb-2" />
                    No orders recorded in the database yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                      <YAxis stroke="#64748b" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Revenue ৳" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity Table & Quick Shortcuts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm">Recent Exam Attempts</CardTitle>
                  <p className="text-xs text-slate-400">
                    Latest submissions verified by the server-authoritative scoring engine
                  </p>
                </div>
                <button
                  onClick={() => onNavigate('/admin/attempts')}
                  className="text-xs text-orange-400 hover:underline font-semibold"
                >
                  View all attempts →
                </button>
              </CardHeader>
              <CardContent>
                {stats?.revenueRestricted ? (
                  <div className="p-6 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                    Sign in with an Admin account to inspect candidate attempt details.
                  </div>
                ) : recentAttempts.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-950/60 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                    No exam attempts submitted yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {recentAttempts.map((att) => (
                      <div
                        key={att.id}
                        className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between text-xs gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <span className="font-semibold text-white truncate block">
                            {att.userName || att.userEmail || att.id}
                          </span>
                          <div className="text-slate-400 text-[11px] truncate">{att.quizTitle}</div>
                        </div>
                        <div className="text-right space-y-0.5 shrink-0">
                          <span className="font-mono font-bold text-emerald-400">
                            {att.score} / {att.maxScore} ({att.percentage}%)
                          </span>
                          <div className="text-[10px] text-slate-500">
                            {att.status} • {new Date(att.submittedAt || att.startedAt).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Admin Quick Action Shortcuts */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Quick Administrative Actions</CardTitle>
                <p className="text-xs text-slate-400">Direct navigation to live modules</p>
              </CardHeader>
              <CardContent className="space-y-2">
                <button
                  onClick={() => onNavigate('/admin/questions/new')}
                  className="w-full text-left p-3 rounded-lg bg-orange-600/10 border border-orange-500/30 hover:bg-orange-600/20 text-xs font-semibold text-orange-300 transition flex items-center justify-between"
                >
                  <span>+ Create Bangla/English MCQ</span>
                  <FileQuestion className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onNavigate('/admin/imports')}
                  className="w-full text-left p-3 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-800 text-xs font-medium text-slate-200 transition flex items-center justify-between"
                >
                  <span>Upload Questions via CSV</span>
                  <FileQuestion className="h-4 w-4 text-slate-400" />
                </button>
                <button
                  onClick={() => onNavigate('/admin/quizzes')}
                  className="w-full text-left p-3 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-800 text-xs font-medium text-slate-200 transition flex items-center justify-between"
                >
                  <span>Schedule Paid / Free Quiz</span>
                  <Award className="h-4 w-4 text-slate-400" />
                </button>
                <button
                  onClick={() => onNavigate('/admin/payments')}
                  className="w-full text-left p-3 rounded-lg bg-slate-950 border border-slate-800 hover:bg-slate-800 text-xs font-medium text-slate-200 transition flex items-center justify-between"
                >
                  <span>Orders & Payment Verification</span>
                  <Receipt className="h-4 w-4 text-slate-400" />
                </button>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

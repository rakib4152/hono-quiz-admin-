import React, { useState } from 'react';
import {
  History,
  Eye,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  attemptsApi,
  type AttemptDTO,
  type BookmarkDTO,
  type SavedQuizDTO,
} from '../../../lib/api.js';
import { DataTable, ColumnDef } from '../tables/DataTable.js';
import { Button } from '../../ui/button.js';
import { Badge } from '../../ui/badge.js';
import { Card, CardContent } from '../../ui/card.js';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs.js';
import {
  Dialog,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../ui/dialog.js';
import { toast } from 'sonner';

interface AttemptsResultsPageProps {
  attempts: AttemptDTO[];
  bookmarks: BookmarkDTO[];
  savedQuizzes: SavedQuizDTO[];
  isLoading: boolean;
  error: string | null;
  onRefresh: () => void;
  onToggleBookmark: (questionId: string) => Promise<void> | void;
  onToggleSavedQuiz: (quizId: string) => Promise<void> | void;
}

export const AttemptsResultsPage: React.FC<AttemptsResultsPageProps> = ({
  attempts,
  bookmarks,
  savedQuizzes,
  isLoading,
  error,
  onRefresh,
  onToggleBookmark,
  onToggleSavedQuiz,
}) => {
  const [activeTab, setActiveTab] = useState('attempts');
  const [auditedAttempt, setAuditedAttempt] = useState<AttemptDTO | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);

  const handleInspectAttempt = async (attemptId: string) => {
    setAuditLoading(true);
    const res = await attemptsApi.get(attemptId);
    setAuditLoading(false);
    if (res.ok && res.data) {
      setAuditedAttempt(res.data);
    } else {
      toast.error(res.error || `Failed to load attempt ${attemptId}`);
    }
  };

  const columns: ColumnDef<AttemptDTO>[] = [
    {
      key: 'id',
      header: 'Attempt ID',
      sortable: true,
      render: (row) => <span className="font-mono text-orange-400 font-bold">{row.id}</span>,
    },
    {
      key: 'userEmail',
      header: 'Candidate & Quiz',
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-semibold text-white">{row.userName || row.userEmail}</div>
          <div className="text-[11px] text-slate-400">{row.quizTitle}</div>
        </div>
      ),
    },
    {
      key: 'score',
      header: 'Score / Total',
      sortable: true,
      render: (row) => (
        <div className="font-mono text-xs">
          <span className="font-bold text-emerald-400">{row.score}</span> / {row.totalMarks}
          <div className="text-[11px] text-slate-400 font-sans">({row.percentage}%)</div>
        </div>
      ),
    },
    {
      key: 'breakdown',
      header: 'Evaluation (✓ / ✗ / Skip)',
      render: (row) => (
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className="text-emerald-400">{row.correctCount} ✓</span>
          <span className="text-slate-500">•</span>
          <span className="text-rose-400">{row.incorrectCount} ✗</span>
          <span className="text-slate-500">•</span>
          <span className="text-slate-400">{row.skippedCount} ↷</span>
        </div>
      ),
    },
    {
      key: 'timeTakenSeconds',
      header: 'Duration',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-300 font-mono">
          {Math.floor(row.timeTakenSeconds / 60)}m {row.timeTakenSeconds % 60}s
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (row) => (
        <Badge
          variant={row.status === 'COMPLETED' || row.status === 'SUBMITTED' ? 'success' : 'outline'}
          className="text-[10px]"
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          disabled={auditLoading}
          onClick={() => handleInspectAttempt(row.id)}
          className="h-7 text-xs gap-1 border-slate-700"
        >
          <Eye className="h-3 w-3 text-orange-400" /> Audit Paper
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <History className="h-5 w-5 text-orange-400" />
            Quiz Attempts, Results & Bookmarks
          </h2>
          <p className="text-xs text-slate-400">
            Live data from <code className="text-slate-300">/api/v1/attempts</code>,{' '}
            <code className="text-slate-300">/api/v1/bookmarks</code>, and{' '}
            <code className="text-slate-300">/api/v1/saved-quizzes</code>.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={onRefresh}
          disabled={isLoading}
          className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:text-white self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
          Refresh Data
        </Button>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-950/40 border border-rose-800/80 rounded-xl flex items-center justify-between gap-3 text-rose-200">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>
              <strong className="text-rose-300">Unable to load attempts/bookmarks:</strong> {error}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={onRefresh}
            className="h-7 text-xs border-rose-700 bg-rose-900/30 text-rose-200"
          >
            Retry
          </Button>
        </div>
      )}

      {isLoading && attempts.length === 0 && bookmarks.length === 0 ? (
        <div className="p-10 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center gap-2.5">
          <Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
          <div className="text-xs text-slate-400">Fetching attempts & saved items from live API...</div>
        </div>
      ) : (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-900 border border-slate-800">
            <TabsTrigger value="attempts" className="text-xs gap-1.5">
              <History className="h-3.5 w-3.5 text-orange-400" /> Candidate Attempts ({attempts.length})
            </TabsTrigger>
            <TabsTrigger value="bookmarks" className="text-xs gap-1.5">
              <Bookmark className="h-3.5 w-3.5 text-amber-400" /> Bookmarked Questions ({bookmarks.length})
            </TabsTrigger>
            <TabsTrigger value="saved" className="text-xs gap-1.5">
              <BookmarkCheck className="h-3.5 w-3.5 text-emerald-400" /> Saved Quizzes ({savedQuizzes.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="attempts" className="pt-2">
            {attempts.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No quiz attempts recorded yet.
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={attempts}
                totalCount={attempts.length}
                searchPlaceholder="Search candidate email, attempt ID, or quiz..."
              />
            )}
          </TabsContent>

          <TabsContent value="bookmarks" className="pt-2">
            {bookmarks.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No bookmarked questions found for the current session.
              </div>
            ) : (
              <div className="space-y-2.5">
                {bookmarks.map((bm) => (
                  <Card key={`${bm.userId}-${bm.questionId}`}>
                    <CardContent className="p-4 flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="font-mono text-orange-400 font-semibold">{bm.questionId}</div>
                        <div className="text-white">
                          {bm.question?.body || 'Bookmarked question'}
                        </div>
                        {bm.note && <div className="text-slate-400 text-[11px]">Note: {bm.note}</div>}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onToggleBookmark(bm.questionId)}
                        className="h-7 w-7 p-0 text-slate-400 hover:text-rose-400"
                        title="Remove Bookmark"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="saved" className="pt-2">
            {savedQuizzes.length === 0 ? (
              <div className="p-8 rounded-xl bg-slate-900 border border-dashed border-slate-800 text-center text-xs text-slate-400">
                No saved quizzes found for the current session.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {savedQuizzes.map((sq) => (
                  <Card key={`${sq.userId}-${sq.quizId}`}>
                    <CardContent className="p-4 flex items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="font-semibold text-white">
                          {sq.quiz?.title || sq.quizId}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">{sq.quizId}</div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onToggleSavedQuiz(sq.quizId)}
                        className="h-7 w-7 p-0 text-slate-400 hover:text-rose-400"
                        title="Remove Saved Quiz"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* Attempt Audit Paper Modal */}
      <Dialog open={Boolean(auditedAttempt)} onOpenChange={(open) => !open && setAuditedAttempt(null)}>
        <DialogHeader>
          <DialogTitle className="text-white text-sm font-mono">
            Attempt Audit: {auditedAttempt?.id}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Fetched live from <code className="text-slate-300">GET /api/v1/attempts/{auditedAttempt?.id}</code>
          </DialogDescription>
        </DialogHeader>

        {auditedAttempt && (
          <div className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-3 gap-2 p-3 rounded-lg bg-slate-950 border border-slate-800 font-mono">
              <div>
                <div className="text-[10px] text-slate-500">Score</div>
                <div className="text-emerald-400 font-bold">
                  {auditedAttempt.score} / {auditedAttempt.totalMarks}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Percentage</div>
                <div className="text-white font-bold">{auditedAttempt.percentage}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Status</div>
                <div className="text-orange-400 font-bold">{auditedAttempt.status}</div>
              </div>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto">
              <div className="text-[11px] font-semibold text-slate-300">
                Recorded Answers ({auditedAttempt.answers?.length ?? 0})
              </div>
              {!auditedAttempt.answers || auditedAttempt.answers.length === 0 ? (
                <div className="text-slate-500 p-3 rounded-lg bg-slate-950 border border-slate-800">
                  No individual answer records attached to this attempt.
                </div>
              ) : (
                auditedAttempt.answers.map((ans) => (
                  <div
                    key={ans.id}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between font-mono text-[11px]"
                  >
                    <span className="text-slate-300 truncate max-w-[200px]">
                      Q: {ans.questionId} → Opt: {ans.selectedOptionId || 'Skipped'}
                    </span>
                    <span
                      className={
                        ans.isCorrect === true
                          ? 'text-emerald-400 font-bold'
                          : ans.isCorrect === false
                            ? 'text-rose-400 font-bold'
                            : 'text-slate-400'
                      }
                    >
                      {ans.marksAwarded >= 0 ? `+${ans.marksAwarded}` : ans.marksAwarded}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button size="sm" variant="outline" onClick={() => setAuditedAttempt(null)} className="text-xs">
            Close
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  );
};

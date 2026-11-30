import React, { useState } from 'react';
import {
  Plus,
  Filter,
  FileSpreadsheet,
  Copy,
  Trash2,
  Edit,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { QuestionDTO, SubjectDTO } from '../../../lib/api.js';
import { DataTable, ColumnDef } from '../tables/DataTable.js';
import { Button } from '../../ui/button.js';
import { Badge } from '../../ui/badge.js';

interface QuestionsPageProps {
  questions: QuestionDTO[];
  subjects: SubjectDTO[];
  onNewQuestion: () => void;
  onEditQuestion: (q: QuestionDTO) => void;
  onDeleteQuestion: (id: string) => Promise<void> | void;
  onDuplicateQuestion: (q: QuestionDTO) => Promise<void> | void;
  onNavigateToImports: () => void;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}

export const QuestionsPage: React.FC<QuestionsPageProps> = ({
  questions,
  subjects,
  onNewQuestion,
  onEditQuestion,
  onDeleteQuestion,
  onDuplicateQuestion,
  onNavigateToImports,
  isLoading = false,
  error = null,
  onRefresh,
}) => {
  const [filterDifficulty, setFilterDifficulty] = useState<string>('ALL');
  const [filterSubject, setFilterSubject] = useState<string>('ALL');

  const filtered = questions.filter((q) => {
    if (filterDifficulty !== 'ALL' && q.difficulty !== filterDifficulty) return false;
    if (filterSubject !== 'ALL' && q.subjectId !== filterSubject) return false;
    return true;
  });

  const columns: ColumnDef<QuestionDTO>[] = [
    {
      key: 'code',
      header: 'Code / ID',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-orange-400 font-semibold">{row.code}</span>
      ),
    },
    {
      key: 'titleEn',
      header: 'Question Statement (English & বাংলা)',
      render: (row) => (
        <div className="space-y-0.5 max-w-md">
          <div className="font-medium text-white truncate">{row.titleEn}</div>
          {row.titleBn && row.titleBn !== row.titleEn && (
            <div className="text-slate-400 text-[11px] truncate">{row.titleBn}</div>
          )}
        </div>
      ),
    },
    {
      key: 'subjectName',
      header: 'Subject / Topic / Chapter',
      render: (row) => (
        <div className="space-y-0.5">
          <div className="text-slate-200 font-medium">{row.subjectName || 'Unassigned Subject'}</div>
          <div className="text-slate-500 text-[11px]">
            {row.topicName || 'No Topic'}
            {row.chapterName ? ` • ${row.chapterName}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'difficulty',
      header: 'Difficulty',
      render: (row) => {
        const variant =
          row.difficulty === 'EASY'
            ? 'success'
            : row.difficulty === 'MEDIUM'
              ? 'warning'
              : 'destructive';
        return <Badge variant={variant as any}>{row.difficulty}</Badge>;
      },
    },
    {
      key: 'marks',
      header: 'Marks Policy',
      render: (row) => (
        <div className="font-mono text-xs">
          <span className="text-emerald-400">+{row.positiveMarks}</span>
          <span className="text-slate-500 mx-1">/</span>
          <span className="text-rose-400">-{row.negativeMarks}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge
          variant={row.status === 'PUBLISHED' ? 'success' : 'outline'}
          className="text-[10px]"
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEditQuestion(row)}
            className="h-7 w-7 p-0 text-slate-400 hover:text-white"
            title="Edit Question"
          >
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDuplicateQuestion(row)}
            className="h-7 w-7 p-0 text-slate-400 hover:text-white"
            title="Duplicate Question"
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDeleteQuestion(row.id)}
            className="h-7 w-7 p-0 text-slate-400 hover:text-rose-400"
            title="Delete Question"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const handleBulkDelete = async (selected: QuestionDTO[]) => {
    for (const q of selected) {
      await onDeleteQuestion(q.id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            Question Bank Repository ({questions.length.toLocaleString()} live)
          </h2>
          <p className="text-xs text-slate-400">
            Live multi-subject questions synced with Hostinger MySQL (GET/POST/PUT/DELETE /api/v1/questions).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isLoading}
              className="h-8 gap-1.5 text-xs border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
            >
              <RefreshCw className={`h-3 w-3 ${isLoading ? 'animate-spin text-orange-400' : ''}`} />
              Refresh
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={onNavigateToImports}
            className="h-8 gap-1.5 text-xs text-slate-300"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" /> Import via CSV
          </Button>
          <Button
            size="sm"
            onClick={onNewQuestion}
            className="h-8 gap-1.5 text-xs bg-orange-600 hover:bg-orange-700 shadow-md shadow-orange-600/20 text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add New Question
          </Button>
        </div>
      </div>

      {/* Error Banner */}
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

      {/* Loading Indicator */}
      {isLoading && (
        <div className="p-8 rounded-xl bg-slate-900/60 border border-slate-800/80 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 text-orange-500 animate-spin" />
          <div className="text-xs text-slate-400">Loading questions from Hono API...</div>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs">
        <div className="flex items-center gap-1.5 text-slate-400">
          <Filter className="h-3.5 w-3.5 text-orange-400" /> Filters:
        </div>

        <select
          value={filterDifficulty}
          onChange={(e) => setFilterDifficulty(e.target.value)}
          className="h-8 rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-slate-200"
        >
          <option value="ALL">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </select>

        <select
          value={filterSubject}
          onChange={(e) => setFilterSubject(e.target.value)}
          className="h-8 rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-slate-200"
        >
          <option value="ALL">All Subjects ({subjects.length})</option>
          {subjects.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {sub.nameEn}
            </option>
          ))}
        </select>

        <div className="ml-auto text-xs text-slate-400 font-mono">
          Showing {filtered.length} of {questions.length} questions
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={filtered}
        totalCount={filtered.length}
        pageSize={10}
        searchPlaceholder="Search question text in English or বাংলা..."
        bulkActions={[
          {
            label: 'Delete Selected',
            action: handleBulkDelete,
            variant: 'destructive',
          },
        ]}
      />
    </div>
  );
};

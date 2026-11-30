import React, { useState, useRef } from 'react';
import {
  FileSpreadsheet,
  Upload,
  FileCheck,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  SubjectDTO,
  TopicDTO,
  ChapterDTO,
  questionsApi,
} from '../../../lib/api.js';
import { Button } from '../../ui/button.js';
import { Badge } from '../../ui/badge.js';
import { Label } from '../../ui/label.js';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/card.js';
import { toast } from 'sonner';

interface ImportsPageProps {
  subjects: SubjectDTO[];
  topics: TopicDTO[];
  chapters: ChapterDTO[];
  onImportCompleted: () => void;
}

interface ParsedCsvRow {
  rowNumber: number;
  body: string;
  options: { text: string; isCorrect: boolean; position: number }[];
  correctLabel: string;
  marks: number;
  difficulty: number;
  explanation: string;
  error?: string;
}

interface SessionImportRecord {
  id: string;
  filename: string;
  total: number;
  succeeded: number;
  failed: number;
  timestamp: string;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseCsvText(csvText: string): ParsedCsvRow[] {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const idxOf = (names: string[]) => header.findIndex((h) => names.includes(h));

  const bodyIdx = idxOf(['body', 'question', 'title', 'titleen']);
  const optAIdx = idxOf(['optiona', 'option_a', 'a']);
  const optBIdx = idxOf(['optionb', 'option_b', 'b']);
  const optCIdx = idxOf(['optionc', 'option_c', 'c']);
  const optDIdx = idxOf(['optiond', 'option_d', 'd']);
  const correctIdx = idxOf(['correctindex', 'correct_index', 'correct', 'answer']);
  const marksIdx = idxOf(['marks', 'positivemarks', 'positive_marks']);
  const diffIdx = idxOf(['difficulty', 'level']);
  const expIdx = idxOf(['explanation', 'explanationen', 'solution']);

  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const body = bodyIdx >= 0 ? cols[bodyIdx] || '' : cols[0] || '';
    const optTexts = [
      optAIdx >= 0 ? cols[optAIdx] || '' : cols[1] || '',
      optBIdx >= 0 ? cols[optBIdx] || '' : cols[2] || '',
      optCIdx >= 0 ? cols[optCIdx] || '' : cols[3] || '',
      optDIdx >= 0 ? cols[optDIdx] || '' : cols[4] || '',
    ].filter((t) => t.length > 0);

    const rawCorrect = (correctIdx >= 0 ? cols[correctIdx] : cols[5] || '0').trim().toUpperCase();
    let correctPosition = 0;
    if (rawCorrect === 'A' || rawCorrect === '0') correctPosition = 0;
    else if (rawCorrect === 'B' || rawCorrect === '1') correctPosition = 1;
    else if (rawCorrect === 'C' || rawCorrect === '2') correctPosition = 2;
    else if (rawCorrect === 'D' || rawCorrect === '3') correctPosition = 3;
    else {
      const parsedNum = Number(rawCorrect);
      correctPosition = Number.isFinite(parsedNum) ? parsedNum : 0;
    }

    const marks = marksIdx >= 0 && cols[marksIdx] ? Number(cols[marksIdx]) || 1 : 1;
    const rawDiff = (diffIdx >= 0 ? cols[diffIdx] || '2' : '2').toUpperCase();
    const difficulty =
      rawDiff === 'EASY' || rawDiff === '1'
        ? 1
        : rawDiff === 'HARD' || rawDiff === '3'
          ? 3
          : 2;
    const explanation = expIdx >= 0 ? cols[expIdx] || '' : '';

    let error: string | undefined;
    if (!body || body.length < 3) {
      error = 'Question body is required (min 3 characters).';
    } else if (optTexts.length < 2) {
      error = 'At least 2 answer options are required.';
    } else if (correctPosition < 0 || correctPosition >= optTexts.length) {
      error = `Invalid correctIndex "${rawCorrect}" for ${optTexts.length} options.`;
    }

    const options = optTexts.map((text, idx) => ({
      text,
      isCorrect: idx === correctPosition,
      position: idx + 1,
    }));

    rows.push({
      rowNumber: i + 1,
      body,
      options,
      correctLabel: options[correctPosition]?.text || 'Invalid',
      marks,
      difficulty,
      explanation,
      error,
    });
  }

  return rows;
}

export const ImportsPage: React.FC<ImportsPageProps> = ({
  subjects,
  topics,
  chapters,
  onImportCompleted,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');
  const [filename, setFilename] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedCsvRow[] | null>(null);
  const [isCommitting, setIsCommitting] = useState<boolean>(false);
  const [commitProgress, setCommitProgress] = useState<{ done: number; total: number } | null>(null);
  const [sessionHistory, setSessionHistory] = useState<SessionImportRecord[]>([]);

  const effectiveSubjectId = selectedSubjectId || subjects[0]?.id || '';

  const handleDownloadTemplate = () => {
    const templateContent = [
      'body,optionA,optionB,optionC,optionD,correctIndex,marks,difficulty,explanation',
      '"Which is the largest mangrove forest in the world? / বিশ্বের বৃহত্তম ম্যানগ্রোভ বন কোনটি?","Sundarbans (সুন্দরবন)","Amazon","Congo","Daintree",0,1,1,"The Sundarbans spans Bangladesh and India."',
      '"What is the sum of internal angles of a triangle? / ত্রিভুজের তিন কোণের সমষ্টি কত?","90°","180°","270°","360°",1,1,1,"Sum of interior angles = (3 - 2) * 180° = 180°."',
    ].join('\n');

    const blob = new Blob([`\uFEFF${templateContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jobexambd_questions_template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Downloaded UTF-8 CSV template.');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const rows = parseCsvText(text);
      if (rows.length === 0) {
        toast.error('CSV file contains no data rows. Check header format and try again.');
        return;
      }
      setFilename(file.name);
      setParsedRows(rows);
      const validCount = rows.filter((r) => !r.error).length;
      toast.success(`Parsed ${rows.length} rows from "${file.name}" (${validCount} valid).`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to read CSV file.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCommitImport = async () => {
    if (!parsedRows || parsedRows.length === 0) return;
    if (!effectiveSubjectId) {
      toast.error('Select a live Subject before committing questions to the database.');
      return;
    }

    const validRows = parsedRows.filter((r) => !r.error);
    if (validRows.length === 0) {
      toast.error('No valid rows to import. Fix validation errors in your CSV.');
      return;
    }

    setIsCommitting(true);
    setCommitProgress({ done: 0, total: validRows.length });

    let succeeded = 0;
    let failed = 0;
    let lastError = '';

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      const res = await questionsApi.create({
        subjectId: effectiveSubjectId,
        topicId: selectedTopicId || null,
        chapterId: selectedChapterId || null,
        body: row.body,
        explanation: row.explanation || null,
        difficulty: row.difficulty,
        marks: row.marks,
        options: row.options,
      });

      if (res.ok) {
        succeeded++;
      } else {
        failed++;
        lastError = res.error || `HTTP ${res.status}`;
      }
      setCommitProgress({ done: i + 1, total: validRows.length });
    }

    setIsCommitting(false);
    setCommitProgress(null);

    setSessionHistory((prev) => [
      {
        id: `batch-${Date.now()}`,
        filename: filename || 'uploaded.csv',
        total: validRows.length,
        succeeded,
        failed,
        timestamp: new Date().toLocaleString(),
      },
      ...prev,
    ]);

    if (succeeded > 0) {
      onImportCompleted();
    }

    if (failed === 0) {
      toast.success(`Successfully committed ${succeeded} questions to Hostinger MySQL.`);
      setParsedRows(null);
      setFilename('');
    } else if (succeeded > 0) {
      toast.warning(`Imported ${succeeded}/${validRows.length} questions. ${failed} failed (${lastError}).`);
    } else {
      toast.error(`Import failed for all ${failed} rows: ${lastError}`);
    }
  };

  const validCount = parsedRows ? parsedRows.filter((r) => !r.error).length : 0;
  const errorCount = parsedRows ? parsedRows.filter((r) => Boolean(r.error)).length : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-emerald-400" />
            CSV Question Bank Bulk Import
          </h2>
          <p className="text-xs text-slate-400">
            Parses real UTF-8 CSV files (English & বাংলা) and posts validated rows directly to POST /api/v1/questions.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleDownloadTemplate}
          className="h-8 gap-1.5 text-xs text-slate-300 border-slate-700"
        >
          <Download className="h-3.5 w-3.5" /> Download CSV Template
        </Button>
      </div>

      {/* Target Taxonomy Selectors */}
      <Card className="border-slate-800 bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs uppercase tracking-wider text-slate-400">
            1. Target Curriculum Assignment
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1.5">
            <Label className="text-xs text-slate-300">Target Subject *</Label>
            <select
              value={effectiveSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-slate-200 outline-none focus:border-orange-500"
            >
              {subjects.length === 0 ? (
                <option value="">No subjects available — create one in Catalog first</option>
              ) : (
                subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameEn}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-slate-300">Target Topic (Optional)</Label>
            <select
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              className="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-slate-200 outline-none focus:border-orange-500"
            >
              <option value="">None (Nullable)</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-slate-300">Target Chapter (Optional)</Label>
            <select
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              className="w-full h-9 rounded-lg bg-slate-950 border border-slate-700 px-2.5 text-slate-200 outline-none focus:border-orange-500"
            >
              <option value="">None (Nullable)</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nameEn}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* File Upload Zone */}
      <Card className="border-dashed border-2 border-slate-700 bg-slate-950/40">
        <CardContent className="p-8 flex flex-col items-center justify-center text-center space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="h-12 w-12 rounded-2xl bg-orange-600/10 border border-orange-500/30 flex items-center justify-center text-orange-400">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div>
            <div className="text-sm font-semibold text-white">Select Question Bank CSV File</div>
            <p className="text-xs text-slate-400 max-w-md mt-0.5">
              Expected columns: <code className="text-orange-300">body, optionA, optionB, optionC, optionD, correctIndex, marks, difficulty, explanation</code>.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={isCommitting}
            className="h-8 gap-1.5 text-xs bg-orange-600 hover:bg-orange-700 text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            Choose CSV File to Parse
          </Button>
        </CardContent>
      </Card>

      {/* Parsed Preview Table */}
      {parsedRows && (
        <Card className="border-emerald-500/40 bg-slate-900">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
            <div>
              <CardTitle className="text-sm text-emerald-400 flex items-center gap-2">
                <FileCheck className="h-4 w-4" /> Preview: {filename} ({validCount} valid, {errorCount} errors)
              </CardTitle>
              <p className="text-xs text-slate-400">
                Review parsed statements and correct keys before posting to Hostinger MySQL.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setParsedRows(null);
                  setFilename('');
                }}
                disabled={isCommitting}
                className="h-8 text-xs border-slate-700"
              >
                Clear
              </Button>
              <Button
                size="sm"
                onClick={handleCommitImport}
                disabled={isCommitting || validCount === 0 || !effectiveSubjectId}
                className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
              >
                {isCommitting && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                {isCommitting && commitProgress
                  ? `Importing ${commitProgress.done}/${commitProgress.total}...`
                  : `Commit ${validCount} Valid Questions`}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto rounded-lg border border-slate-800">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-2.5">Row</th>
                    <th className="p-2.5">Question Body</th>
                    <th className="p-2.5">Options</th>
                    <th className="p-2.5">Correct Key</th>
                    <th className="p-2.5">Marks</th>
                    <th className="p-2.5">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-200">
                  {parsedRows.map((item) => (
                    <tr key={item.rowNumber} className="hover:bg-slate-800/40">
                      <td className="p-2.5 font-mono text-slate-500">#{item.rowNumber}</td>
                      <td className="p-2.5 text-white max-w-md truncate">{item.body || '—'}</td>
                      <td className="p-2.5 font-mono text-slate-300">{item.options.length}</td>
                      <td className="p-2.5 text-emerald-400 font-medium max-w-xs truncate">{item.correctLabel}</td>
                      <td className="p-2.5 font-mono">{item.marks}</td>
                      <td className="p-2.5">
                        {item.error ? (
                          <span className="inline-flex items-center gap-1 text-rose-400 text-[11px]">
                            <AlertCircle className="h-3 w-3 shrink-0" /> {item.error}
                          </span>
                        ) : (
                          <Badge variant="success" className="text-[10px]">
                            Valid
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Session Import History */}
      <Card className="border-slate-800 bg-slate-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-white">Session Import Log</CardTitle>
        </CardHeader>
        <CardContent>
          {sessionHistory.length === 0 ? (
            <div className="text-xs text-slate-500 py-4 text-center">
              No CSV batches imported in this session yet. Upload a CSV above to begin importing into MySQL.
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {sessionHistory.map((job) => (
                <div
                  key={job.id}
                  className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-center justify-between"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-white">{job.filename}</div>
                    <div className="text-[11px] text-slate-400">
                      {job.timestamp} • {job.succeeded}/{job.total} inserted
                      {job.failed > 0 ? ` • ${job.failed} failed` : ''}
                    </div>
                  </div>
                  <Badge
                    variant={job.failed === 0 ? 'success' : job.succeeded > 0 ? 'warning' : 'destructive'}
                    className="text-[10px] gap-1"
                  >
                    {job.failed === 0 ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                    {job.failed === 0 ? 'COMPLETED' : job.succeeded > 0 ? 'PARTIAL' : 'FAILED'}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

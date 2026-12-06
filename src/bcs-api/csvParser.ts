import Papa from 'papaparse';
import type { ParsedQuestionInput } from './db.js';

export interface CsvRowError {
  rowNumber: number;
  message: string;
}

export interface CsvParseResult {
  rows: ParsedQuestionInput[];
  errors: CsvRowError[];
  totalRows: number;
}

export class CsvValidationError extends Error {
  public readonly statusCode: number;
  public readonly details: CsvRowError[];

  constructor(message: string, details: CsvRowError[] = [], statusCode = 400) {
    super(message);
    this.name = 'CsvValidationError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const REQUIRED_HEADERS = [
  'SL',
  'Subject',
  'Question',
  'Option A',
  'Option B',
  'Option C',
  'Option D',
  'Correct Option',
  'Correct Answer',
  'Detailed Explanation',
] as const;

const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizeDigits(value: string): string {
  return value.replace(/[০-৯]/g, (digit) => BENGALI_DIGITS[digit] ?? digit);
}

function normalizeHeaderKey(header: string): string {
  return header.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeCorrectOption(raw: string): 'A' | 'B' | 'C' | 'D' | null {
  const cleaned = raw.trim().toUpperCase();
  if (cleaned === 'A' || cleaned === 'B' || cleaned === 'C' || cleaned === 'D') {
    return cleaned;
  }
  const match = cleaned.match(/^(?:OPTION\s*)?([ABCD])(?:[.):\s].*)?$/);
  if (match) {
    return match[1] as 'A' | 'B' | 'C' | 'D';
  }
  return null;
}

function preserveMarkdownNewlines(raw: string | undefined | null): string {
  if (typeof raw !== 'string') return '';
  // Convert Windows CRLF / lone CR to LF while preserving every Markdown newline, ### heading, and * bullet
  return raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
}

export function parseBcsCsv(csvBufferOrString: Buffer | string): CsvParseResult {
  const rawText = (
    Buffer.isBuffer(csvBufferOrString)
      ? csvBufferOrString.toString('utf8')
      : csvBufferOrString
  ).replace(/^\uFEFF/, '');

  if (!rawText.trim()) {
    throw new CsvValidationError('Uploaded CSV file is empty.');
  }

  const parsed = Papa.parse<Record<string, string>>(rawText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => normalizeHeaderKey(header),
  });

  const criticalParseErrors = parsed.errors.filter(
    (err) => err.code !== 'TooFewFields' && err.code !== 'TooManyFields'
  );
  if (criticalParseErrors.length > 0 && parsed.data.length === 0) {
    throw new CsvValidationError(
      'Failed to parse CSV file. Verify UTF-8 encoding and proper quote escaping.',
      criticalParseErrors.slice(0, 10).map((e) => ({
        rowNumber: (e.row ?? 0) + 2,
        message: e.message,
      }))
    );
  }

  const detectedHeaders = new Set((parsed.meta.fields ?? []).map(normalizeHeaderKey));
  const missingHeaders = REQUIRED_HEADERS.filter(
    (expected) => !detectedHeaders.has(normalizeHeaderKey(expected))
  );

  if (missingHeaders.length > 0) {
    throw new CsvValidationError(
      `CSV is missing required column(s): ${missingHeaders.join(', ')}`,
      missingHeaders.map((col) => ({
        rowNumber: 1,
        message: `Missing required header "${col}"`,
      }))
    );
  }

  const rows: ParsedQuestionInput[] = [];
  const errors: CsvRowError[] = [];

  for (let i = 0; i < parsed.data.length; i++) {
    const raw = parsed.data[i];
    const rowNumber = i + 2; // 1-based line offset accounting for header row

    const rawSl = normalizeDigits(String(raw['sl'] ?? '')).trim();
    const sl = Number.parseInt(rawSl, 10);
    const subject = String(raw['subject'] ?? '').trim();
    const question = preserveMarkdownNewlines(raw['question']);
    const optionA = String(raw['option a'] ?? '').trim();
    const optionB = String(raw['option b'] ?? '').trim();
    const optionC = String(raw['option c'] ?? '').trim();
    const optionD = String(raw['option d'] ?? '').trim();
    const correctOption = normalizeCorrectOption(String(raw['correct option'] ?? ''));
    const rawCorrectAnswer = String(raw['correct answer'] ?? '').trim();
    const detailedExplanation = preserveMarkdownNewlines(raw['detailed explanation']);

    // Ignore completely blank trailing records
    if (!rawSl && !subject && !question && !optionA && !optionB && !optionC && !optionD) {
      continue;
    }

    if (!Number.isInteger(sl) || sl <= 0) {
      errors.push({ rowNumber, message: `Invalid SL value "${raw['sl'] ?? ''}". Expected a positive integer.` });
      continue;
    }
    if (!subject) {
      errors.push({ rowNumber, message: 'Subject is required.' });
      continue;
    }
    if (!question) {
      errors.push({ rowNumber, message: 'Question text is required.' });
      continue;
    }
    if (!optionA || !optionB || !optionC || !optionD) {
      errors.push({ rowNumber, message: 'All four options (Option A, Option B, Option C, Option D) are required.' });
      continue;
    }
    if (!correctOption) {
      errors.push({
        rowNumber,
        message: `Invalid Correct Option "${raw['correct option'] ?? ''}". Expected A, B, C, or D.`,
      });
      continue;
    }

    const optionLookup: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: optionA,
      B: optionB,
      C: optionC,
      D: optionD,
    };

    rows.push({
      sl,
      subject,
      question,
      option_a: optionA,
      option_b: optionB,
      option_c: optionC,
      option_d: optionD,
      correct_option: correctOption,
      correct_answer: rawCorrectAnswer || optionLookup[correctOption],
      detailed_explanation: detailedExplanation,
    });
  }

  if (rows.length === 0) {
    throw new CsvValidationError(
      'No valid BCS MCQ rows found in the uploaded CSV file.',
      errors.slice(0, 20)
    );
  }

  return {
    rows,
    errors,
    totalRows: parsed.data.length,
  };
}

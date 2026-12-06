# BCS Preliminary MCQ REST API (Node.js + Express + SQLite)

A backend-only REST API built with **Node.js**, **Express**, **SQLite (`better-sqlite3`)**, **Multer**, and **PapaParse** to parse, store, paginate, and score BCS Preliminary MCQ questions (including full UTF-8 Bengali/English text and multi-line Markdown explanations) for mobile apps using `FlatList`.

---

## Features
- **UTF-8 & Multi-line Markdown CSV Ingestion**: Handles Bengali characters, commas inside quoted fields, escaped quotes, and multi-line Markdown (`###` headings, `*` bullets) inside `Detailed Explanation`.
- **Idempotent Bulk Upsert**: Uses an atomic SQLite transaction (`ON CONFLICT(sl) DO UPDATE`) so re-uploading `35th_BCS_Preliminary_MCQ_Questions_With_Explanations.csv` updates existing rows without creating duplicates.
- **Mobile `FlatList` Infinite Scroll Pagination**: Fast indexed pagination with subject filtering, keyword search, and `exam` mode answer redaction.
- **Official BCS Scoring Engine**: `+1` for correct, `-0.5` for wrong, `0` for skipped, with accuracy percentage and full per-question review including Markdown explanations.
- **CORS & UTF-8 JSON**: CORS enabled on all routes, and every JSON response explicitly sets `Content-Type: application/json; charset=utf-8`.

---

## Database Schema (`questions` table)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `INTEGER PRIMARY KEY AUTOINCREMENT` | Unique row ID |
| `sl` | `INTEGER NOT NULL UNIQUE` | CSV `SL` serial number (used for idempotent upserts) |
| `subject` | `TEXT NOT NULL` | Indexed subject name (e.g., `Bangla Language`, `English`) |
| `question` | `TEXT NOT NULL` | UTF-8 Bengali/English question text |
| `option_a` | `TEXT NOT NULL` | Option A |
| `option_b` | `TEXT NOT NULL` | Option B |
| `option_c` | `TEXT NOT NULL` | Option C |
| `option_d` | `TEXT NOT NULL` | Option D |
| `correct_option` | `TEXT NOT NULL` | Constrained to `A`, `B`, `C`, or `D` |
| `correct_answer` | `TEXT NOT NULL` | Text of the correct answer |
| `detailed_explanation` | `TEXT NOT NULL` | Multi-line Markdown string preserving all newlines |
| `created_at` | `TEXT NOT NULL` | ISO-8601 UTC timestamp |

---

## Setup & Running Locally

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables (optional)
Copy `.env.example` to `.env` if you want to customize the port or SQLite path:
```env
PORT=3000
SQLITE_DB_PATH=data/bcs_questions.sqlite
```

### 3. Start the API server
```bash
# Development (port 3000)
npm run dev

# Production build & start
npm run build
npm start
```

The server listens on `http://localhost:3000`.

---

## Expected CSV Columns
`SL,Subject,Question,Option A,Option B,Option C,Option D,Correct Option,Correct Answer,Detailed Explanation`

---

## API Endpoints & `curl` Examples

### 1. Health Check
```bash
curl -s http://localhost:3000/api/health
```

### 2. Upload & Bulk-Upsert CSV (`POST /api/upload-csv`)
Upload `35th_BCS_Preliminary_MCQ_Questions_With_Explanations.csv` under the `file` multipart field:
```bash
curl -X POST http://localhost:3000/api/upload-csv \
  -F "file=@35th_BCS_Preliminary_MCQ_Questions_With_Explanations.csv;type=text/csv"
```

**Response:**
```json
{
  "success": true,
  "totalInserted": 200
}
```

### 3. List Unique Subjects with Counts (`GET /api/subjects`)
```bash
curl -s http://localhost:3000/api/subjects
```

**Response:**
```json
{
  "success": true,
  "data": [
    { "subject": "Bangla Language", "questionCount": 35 },
    { "subject": "English", "questionCount": 35 }
  ],
  "totalSubjects": 2,
  "totalQuestions": 70
}
```

### 4. Paginated Questions for Mobile `FlatList` (`GET /api/questions`)
Query parameters:
- `page` (default `1`)
- `limit` (default `20`, max `100`)
- `subject` (optional exact subject filter, case-insensitive)
- `search` (optional keyword search across question, options, and subject)
- `mode` (`practice` default, or `exam` — omits `correct_option`, `correct_answer`, and `detailed_explanation`)

**Practice mode (includes answers & Markdown explanations):**
```bash
curl -s "http://localhost:3000/api/questions?page=1&limit=20&mode=practice"
```

**Exam mode (hides answers & explanations) filtered by subject:**
```bash
curl -s "http://localhost:3000/api/questions?page=1&limit=20&subject=Bangla%20Language&mode=exam"
```

**Search by Bengali/English keyword:**
```bash
curl -s --get "http://localhost:3000/api/questions" \
  --data-urlencode "search=বাংলা" \
  --data-urlencode "page=1" \
  --data-urlencode "limit=20"
```

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "sl": 1,
      "subject": "Bangla Language",
      "question": "চর্যাপদ কোন ছন্দে লেখা?",
      "option_a": "অক্ষরবৃত্ত",
      "option_b": "মাত্রাবৃত্ত",
      "option_c": "স্বরবৃত্ত",
      "option_d": "গদ্যছন্দ",
      "created_at": "2026-12-05T12:00:00.000Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "limit": 20,
    "totalItems": 200,
    "totalPages": 10,
    "hasNextPage": true
  }
}
```

### 5. Submit Exam & Calculate BCS Score (`POST /api/exam/submit`)
Scoring rule: `+1` correct, `-0.5` wrong, `0` skipped.

```bash
curl -X POST http://localhost:3000/api/exam/submit \
  -H "Content-Type: application/json" \
  -d '[
    { "id": 1, "selectedOption": "B" },
    { "id": 2, "selectedOption": "A" },
    { "id": 3, "selectedOption": "" }
  ]'
```

**Response:**
```json
{
  "success": true,
  "totalScore": 0.5,
  "correctCount": 1,
  "wrongCount": 1,
  "skippedCount": 1,
  "accuracy": 50,
  "summary": {
    "totalScore": 0.5,
    "correctCount": 1,
    "wrongCount": 1,
    "skippedCount": 1,
    "answeredCount": 2,
    "totalSubmitted": 3,
    "accuracy": 50
  },
  "review": [
    {
      "id": 1,
      "sl": 1,
      "subject": "Bangla Language",
      "question": "চর্যাপদ কোন ছন্দে লেখা?",
      "option_a": "অক্ষরবৃত্ত",
      "option_b": "মাত্রাবৃত্ত",
      "option_c": "স্বরবৃত্ত",
      "option_d": "গদ্যছন্দ",
      "selectedOption": "B",
      "correct_option": "B",
      "correct_answer": "মাত্রাবৃত্ত",
      "detailed_explanation": "### ব্যাখ্যা\n* চর্যাপদ মাত্রাবৃত্ত ছন্দে রচিত।",
      "status": "correct",
      "scoreDelta": 1
    }
  ]
}
```

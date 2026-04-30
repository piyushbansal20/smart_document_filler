# Smart Document Filler

An AI-powered document automation platform that detects fillable fields in PDF and DOCX documents, identifies what each field represents using Claude AI, and generates completed documents with user-provided data.

## The Problem

Filling out repetitive government forms, legal documents, and business templates is tedious and error-prone. Manually identifying blank fields across multi-page PDFs and entering data one by one wastes hours.

## The Solution

Upload a document template once. The system automatically detects every blank field, uses AI to understand what each field expects (name, date, PAN, Aadhaar, phone, etc.), and lets you fill all fields through a web form, Excel spreadsheet, or JSON API. Download the completed document instantly.

## How It Works

```
Upload PDF/DOCX  -->  Parse & Extract Blanks  -->  AI Field Detection (Claude)
                                                          |
Download Filled Doc  <--  Generate Document  <--  Fill Values (Form / Excel / JSON)
```

1. **Upload** a PDF or DOCX template
2. **Parse** - Extracts text and detects blank patterns (`____`, `....`, empty spaces)
3. **Detect** - Claude AI analyzes each blank's context to determine field name, type, and description
4. **Review** - Edit detected fields in a split-view editor (document preview + field list)
5. **Fill** - Enter values via inline form, bulk Excel upload, or JSON
6. **Download** - Get the completed document with values filled at exact positions

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, React 19, Tailwind CSS 4, TypeScript |
| Backend | Next.js App Router (API Routes) |
| AI | Claude Sonnet 4.6 via Anthropic SDK |
| Database | SQLite + Prisma ORM |
| PDF Processing | pdf-lib, pdfjs-dist, pdf-to-img |
| DOCX Processing | docxtemplater, mammoth |
| OCR | Tesseract.js (for scanned PDFs) |
| Job Queue | BullMQ + Redis |
| Excel | ExcelJS |

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT (React 19)                          │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐  ┌──────────┐  │
│  │ Upload Zone   │  │ Field Editor │  │ Fill Form  │  │ Job      │  │
│  │ (drag & drop) │  │ (split view) │  │ /Excel/JSON│  │ Status   │  │
│  └──────┬───────┘  └──────┬───────┘  └─────┬──────┘  └────┬─────┘  │
│         │                 │                │              │         │
└─────────┼─────────────────┼────────────────┼──────────────┼─────────┘
          │                 │                │              │
          ▼                 ▼                ▼              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    NEXT.JS API ROUTES (App Router)                   │
│                                                                     │
│  POST /upload    GET /templates/:id/fields    POST /templates/:id/fill
│  GET /templates  PATCH /fields/:id            GET /jobs/:id/download │
│  ...             GET /templates/:id/excel     GET /jobs/:id          │
└────────┬──────────────────┬────────────────────────┬────────────────┘
         │                  │                        │
         ▼                  ▼                        ▼
┌─────────────────┐  ┌─────────────┐  ┌──────────────────────────────┐
│   File Storage   │  │  SQLite DB  │  │     BullMQ Job Queue         │
│                  │  │  (Prisma)   │  │        (Redis)               │
│  uploads/        │  │             │  │                              │
│  ├── {uuid}.pdf  │  │  Template   │  │  ┌────────┐   ┌────────┐   │
│  ├── {uuid}.docx │  │  Field      │  │  │ Parse  │   │ Fill   │   │
│  outputs/        │  │  Job        │  │  │ Queue  │   │ Queue  │   │
│  └── filled.*    │  │             │  │  └───┬────┘   └───┬────┘   │
└─────────────────┘  └─────────────┘  └──────┼────────────┼─────────┘
                                              │            │
                                              ▼            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      BACKGROUND WORKER                              │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                     PARSE JOB                                │    │
│  │                                                              │    │
│  │  ┌─────────────┐     ┌──────────────┐    ┌───────────────┐  │    │
│  │  │ Parse Router │────▶│ PDF Digital  │───▶│ Blank         │  │    │
│  │  │              │     │ (pdfjs-dist) │    │ Detector      │  │    │
│  │  │  PDF ──▶ ?   │     ├──────────────┤    │ (regex match) │  │    │
│  │  │  DOCX ──▶ ?  │     │ PDF OCR      │    └───────┬───────┘  │    │
│  │  │              │     │ (tesseract)  │            │          │    │
│  │  │              │     ├──────────────┤            ▼          │    │
│  │  │              │     │ DOCX Parser  │    ┌───────────────┐  │    │
│  │  │              │     │ (mammoth)    │    │ AI Field      │  │    │
│  │  └─────────────┘     └──────────────┘    │ Detector      │  │    │
│  │                                           │ (Claude API)  │  │    │
│  │                                           └───────────────┘  │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                     FILL JOB                                 │    │
│  │                                                              │    │
│  │  ┌──────────────────┐          ┌──────────────────────┐     │    │
│  │  │ PDF Filler        │          │ DOCX Filler           │     │    │
│  │  │ (pdf-lib)         │          │ (docxtemplater)       │     │    │
│  │  │                   │          │                       │     │    │
│  │  │ 1. Try AcroForm  │          │ 1. Replace blanks     │     │    │
│  │  │ 2. Overlay text   │          │    with {TAGS}        │     │    │
│  │  │    at (x,y) coords│          │ 2. Render template    │     │    │
│  │  └──────────────────┘          └──────────────────────┘     │    │
│  └─────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
```

### Data Flow

```
                    PARSE FLOW
                    ──────────
  PDF/DOCX ──▶ Text Extraction ──▶ Blank Detection ──▶ Claude AI
     │              │                    │                  │
     │         (coordinates,        (patterns like     (field name,
     │          raw text)            ____, ....)        type, label)
     │                                                     │
     ▼                                                     ▼
  Template record ◀──────────────────────────────── Field records
  (parsedContent,                                  (name, label,
   previewData)                                     fieldType,
                                                    position{x,y})

                    FILL FLOW
                    ─────────
  Field Values ──▶ Map to Fields ──▶ PDF: overlay at (x,y) coords
  (form/excel/                       DOCX: replace {TAG} placeholders
   json)                                        │
                                                ▼
                                        Filled Document
                                         (download)
```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── upload/          # File upload endpoint
│   │   ├── templates/[id]/  # Template CRUD, preview, fields, fill, excel
│   │   ├── fields/[id]/     # Field update
│   │   └── jobs/[id]/       # Job status & download
│   ├── templates/[id]/      # Template editor page
│   ├── fill/[id]/           # Fill form page
│   └── preview/[id]/        # Job status & download page
├── components/
│   ├── upload-zone.tsx      # Drag-and-drop file upload
│   ├── field-editor.tsx     # Field name/type editor
│   ├── document-preview.tsx # Document viewer
│   ├── data-table.tsx       # Inline value input table
│   ├── json-fill.tsx        # JSON editor for bulk filling
│   └── job-status.tsx       # Real-time job progress
├── lib/
│   ├── ai/
│   │   └── field-detector.ts    # Claude-powered field classification
│   ├── parsers/
│   │   ├── parse-router.ts      # Routes to correct parser
│   │   ├── pdf-digital.ts       # PDF text extraction with coordinates
│   │   ├── pdf-ocr.ts           # Tesseract OCR for scanned PDFs
│   │   ├── docx-parser.ts       # DOCX text extraction
│   │   └── blank-detector.ts    # Regex-based blank pattern detection
│   ├── fillers/
│   │   ├── pdf-filler.ts        # PDF form fill + text overlay
│   │   └── docx-filler.ts       # DOCX template rendering
│   ├── excel/
│   │   ├── generator.ts         # Excel template generation
│   │   └── parser.ts            # Excel data import
│   ├── queue/
│   │   ├── queues.ts            # BullMQ queue definitions
│   │   └── workers.ts           # Parse & fill job processors
│   └── prisma.ts                # Database client
└── scripts/
    └── worker.ts                # Background worker entry point
```

## Key Features

- **Dual PDF strategy** - Uses digital text extraction for native PDFs, falls back to Tesseract OCR for scanned documents
- **Coordinate-aware filling** - Extracts exact (x, y) positions of blanks and overlays filled text at the same coordinates
- **AI field classification** - Claude analyzes surrounding context to determine field types (text, date, PAN, Aadhaar, phone, email, number)
- **Three fill methods** - Web form for single documents, Excel for bulk data, JSON API for programmatic access
- **Async processing** - BullMQ workers handle parsing and filling in the background with status polling
- **Field editing** - Review and correct AI-detected fields before filling

## Database Schema

```
Template (id, name, documentType, parsedContent, previewData)
  ├── Field[] (name, label, fieldType, pattern, position with coordinates)
  └── Job[] (type: PARSE|FILL, status, inputData, outputFilePath)
```

## Getting Started

### Prerequisites

- Node.js 18+
- Redis (for job queue)

### Setup

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your ANTHROPIC_API_KEY

# Initialize database
npx prisma migrate dev

# Start the dev server
npm run dev

# Start the background worker (separate terminal)
npm run worker
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `ANTHROPIC_API_KEY` | Claude API key (required) | - |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379` |
| `DATABASE_URL` | SQLite database path | `file:./prisma/dev.db` |
| `UPLOAD_DIR` | Upload storage directory | `./uploads` |
| `OUTPUT_DIR` | Filled document output directory | `./outputs` |
| `MAX_FILE_SIZE` | Max upload size in bytes | `52428800` (50MB) |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/upload` | Upload a PDF/DOCX template |
| `GET` | `/api/templates` | List all templates |
| `GET` | `/api/templates/:id` | Get template with fields |
| `DELETE` | `/api/templates/:id` | Delete a template |
| `GET` | `/api/templates/:id/fields` | Get detected fields |
| `PATCH` | `/api/fields/:id` | Update a field |
| `POST` | `/api/templates/:id/fill` | Submit values and create fill job |
| `GET` | `/api/templates/:id/excel` | Download Excel template |
| `POST` | `/api/templates/:id/excel` | Upload filled Excel |
| `GET` | `/api/jobs/:id` | Check job status |
| `GET` | `/api/jobs/:id/download` | Download filled document |

## Testing

```bash
npm test
```

Tests cover parsers, fillers, AI field detection, and Excel processing.

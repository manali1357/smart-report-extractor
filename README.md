# Smart Report Extractor

Smart Report Extractor is a full-stack application that accepts PDF reports, extracts structured typed fields, and returns a plain-English summary.

## Tech Stack

- Backend: Node.js, Express, Multer, pdf-parse, Zod
- Frontend: React (Vite), Axios
- Optional external dependency: LLM API (OpenAI-compatible chat endpoint)

## Features

- Upload PDF file from UI
- Typed field extraction from multiple report patterns
- Automatic report type detection (`invoice`, `medical`, `financial_statement`, `general_report`)
- Summary generation:
  - LLM summary when configured
  - Safe fallback summary when LLM config is missing/fails
- Robust error handling:
  - Missing file
  - Wrong file type
  - Oversized file
  - PDF text extraction failures

## Project Structure

- `backend/` - API for PDF processing and summarization
- `frontend/` - Web UI for uploading and validating output
- `DESIGN.md` - Architecture and design decisions
- `REFLECTION.md` - AI assistance reflection log

## Setup

### 1) Backend

```bash
cd backend
copy .env.example .env
npm install
npm run dev
```

Backend runs at `http://localhost:4000`.

Optional `.env` values:

- `PORT` (default `4000`)
- `MAX_FILE_SIZE_MB` (default `10`)
- `LLM_API_URL` (OpenAI-compatible chat endpoint)
- `LLM_API_KEY`
- `LLM_MODEL`

### 2) Frontend

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

Frontend runs on Vite dev server and calls backend via `VITE_API_BASE_URL`.

## API Contract

### GET `/api/supported-models`

Returns available LLM models for the frontend dropdown and the backend default.

### POST `/api/extract`

- Content-Type: `multipart/form-data`
- Form key: `file` (PDF only)

Success response includes:

- `fileName`
- `reportType`
- `fields` (typed object)
- `summary`
- `summaryProvider` (`llm` or `fallback`)
- `modelUsed` (selected/default model when LLM path runs, otherwise `null`)
- `warning` (nullable)
- `textPreview`

## Demo Flow

1. Start backend and frontend.
2. Open frontend URL in browser.
3. Upload any report PDF (invoice or statement recommended).
4. Verify extracted fields and summary in result panel.

## Production Hardening (next steps)

- Add asynchronous job queue for high-volume processing
- Add OCR pipeline for scanned/non-text PDFs
- Add schema-specific extractors with confidence scoring
- Add observability (request IDs, metrics, structured logs)
- Persist extraction results for audit and reprocessing

## Interview Notes

- Explain fallback strategy for reliability/cost control.
- Explain tradeoff between generic regex extraction and per-template schemas.
- Explain how to evolve to queue + worker architecture for scale.

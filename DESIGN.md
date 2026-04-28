# Design Document — Smart Report Extractor

## How I Thought About the Problem

The assignment asks for a service that accepts a PDF, extracts structured data from it, and returns a plain-English summary. On the surface this sounds like a parsing task, but the production constraints — volume, accuracy, cost, reliability — turn it into an engineering design problem.

I had to decide: how much work should happen locally vs. via an external LLM? If I lean entirely on regex, I get speed and zero cost but very limited accuracy. If I lean entirely on the LLM, I get intelligence but introduce a fragile external dependency. The answer is a hybrid: use the LLM when it's available, but always have a deterministic fallback path so the system never breaks.

## Architecture

The system is a modular Node.js/Express backend with a React frontend for testing.

```
backend/
  src/
    routes/extract.js        — request validation, orchestration
    services/pdfService.js    — PDF buffer → raw text (pdf-parse)
    services/fieldExtractor.js — regex-based field extraction (fallback)
    services/summaryService.js — LLM field extraction, LLM summary, fallback logic
    config.js                 — Zod-validated environment config
    server.js                 — Express app entry point

frontend/
  src/
    App.jsx                   — upload UI, results display
    App.css                   — styling
```

I chose a modular monolith because it keeps the MVP simple while preserving clear separation of concerns. Each service can be replaced independently — for example, swapping `pdf-parse` for an OCR pipeline, or switching from Groq to OpenAI, without touching the route logic.

## Data Flow

1. Client uploads one or more PDFs to `POST /api/extract`.
2. Server validates MIME type (`application/pdf`) and file size.
3. `pdf-parse` extracts raw text from the PDF buffer.
4. For each file, two parallel LLM calls are made:
   - **Field Extraction**: The LLM classifies the document type and extracts structured fields.
   - **Summary Generation**: The LLM generates a comprehensive plain-English summary.
5. If the LLM is unavailable, regex-based field extraction and a heuristic fallback summary are used instead.
6. A unified response array is returned, one result object per document.

## How I Address the Production Constraints

### Volume — "High volume of documents per day"

- PDF parsing (`pdf-parse`) runs in-process and is fast for text-based PDFs.
- For each document, the two LLM calls (extraction + summary) are fired in parallel using `Promise.all`, cutting latency nearly in half.
- Multiple files are also processed in parallel.
- For true production scale, I would move extraction into a queue-backed worker pool (e.g., BullMQ + Redis) so the API server is never blocked.

### Accuracy — "Extraction errors have real consequences"

- The LLM classifies the document type (financial, medical, invoice, legal, resume, technical guide, general) and then extracts fields specific to that type. This is far more accurate than generic regex patterns.
- Regex-based extraction still exists as a fallback, but it's a safety net — not the primary path.
- All fields with `null` or empty values are filtered out before reaching the client, so the frontend never shows misleading data.
- Zod validates all environment configuration at startup, preventing silent misconfigurations.

### Cost — "Not every document should require the same processing overhead"

- The LLM call is isolated and optional. If no API key is configured, the system falls back to local regex extraction and heuristic summaries at zero cost.
- I chose Groq's free tier (Llama 3) as the default LLM provider because it provides excellent quality at no cost. The system also supports Google Gemini (free tier) and OpenAI (paid).
- The fallback summary generator runs entirely in-process — no network calls, no cost.

### Reliability — "Predictable behavior when something goes wrong"

- If the LLM throws a 429 (rate limit), 503 (service unavailable), or any other error, the system catches it gracefully and falls back to the heuristic summary. The request never fails.
- Input validation errors return 4xx with explicit JSON error messages.
- PDF text extraction failures return 422.
- Unexpected errors return 500 with a safe error message (no stack traces leaked).
- A `warning` field is included in the response when a fallback was used, so the caller knows.

## Key Design Decisions

1. **LLM-powered extraction over pure regex.** Regex works for rigidly formatted documents but fails on real-world PDFs with varied layouts. The LLM adapts to any document structure and extracts contextually relevant fields.

2. **Parallel LLM calls.** Field extraction and summary generation are independent operations. Running them in parallel halves the response time per document.

3. **OpenAI-compatible API contract.** The backend communicates with LLMs using the OpenAI chat completions format (`/v1/chat/completions`). This makes it trivial to swap between Groq, Google Gemini, and OpenAI by just changing three `.env` variables.

4. **No database.** The assignment doesn't require persistence. Adding MongoDB or PostgreSQL would add operational complexity without clear value for the MVP. If needed later, extraction results can be persisted for audit and reprocessing.

5. **Multi-file support.** The API accepts up to 10 PDFs in a single request, processes them in parallel, and returns per-document results. This makes batch processing straightforward.

## What I Would Add Next

- **Queue-based processing** (BullMQ + Redis) for handling hundreds of concurrent uploads without blocking the API server.
- **OCR pipeline** (Tesseract or cloud OCR) for scanned/image-based PDFs that `pdf-parse` can't extract text from.
- **Confidence scoring** per extracted field, with human-review routing for low-confidence extractions.
- **Caching** summary results by document hash to avoid redundant LLM calls for duplicate uploads.
- **Observability** — structured logging, request IDs, and metrics (extraction latency, LLM success rate, fallback rate).

# Design Document - Smart Report Extractor

## 1. Problem Framing

Goal: Convert unstructured PDF reports into reliable structured data plus an understandable summary.

Primary concerns from assignment:

- Volume: process many documents/day
- Accuracy: extraction mistakes can be costly
- Cost: avoid expensive processing for every document
- Reliability: predictable behavior on failures

## 2. Architecture

Current implementation uses a modular monolith to keep the MVP simple while preserving clear separation of concerns.

- `routes/extract.js`: request validation and orchestration
- `services/pdfService.js`: PDF to raw text
- `services/fieldExtractor.js`: report type detection + typed field extraction
- `services/summaryService.js`: LLM summary adapter + fallback summary

Frontend is a thin client to test upload and inspect output quickly.

## 3. Data Flow

1. Client uploads PDF to `POST /api/extract`.
2. Server validates MIME type and size.
3. `pdf-parse` extracts text.
4. Field extractor detects type and extracts core fields.
5. Summary service tries LLM (if configured).
6. If LLM fails/missing, fallback summary is generated.
7. API returns unified response object.

## 4. Report Format Strategy

This MVP supports multiple formats via layered extraction:

- Fast report type heuristics (`invoice`, `medical`, `financial_statement`, `general_report`)
- Common-field regex patterns across formats
- Typed normalization (`totalAmount` as number)

Future extension:

- Plug-in extractors per domain/template
- Confidence score per field
- Human-review routing under confidence threshold

## 5. Reliability and Failure Handling

- Input validation errors return 4xx with explicit reason.
- Text extraction failures return 422.
- Unexpected failures return 500 with safe message.
- LLM outages do not fail the full request; fallback summary is returned.

This keeps system behavior predictable and user-visible.

## 6. Cost and Performance Decisions

- Basic extraction is local and cheap (no LLM required).
- LLM call is optional and isolated to summary stage.
- Fallback summaries avoid unnecessary retries and external spend.

Scale path:

- Move extraction into queue-backed workers
- Add priority and retry policies
- Cache summary results for duplicate documents

## 7. Accuracy Strategy

Current accuracy relies on deterministic regex extraction for baseline fields.

To improve:

- Use schema-driven extraction by document class
- Add validation rules and cross-field checks
- Add golden test set from real samples
- Track extraction precision/recall over time

## 8. Security Considerations

- Strict file type and file size checks
- In-memory upload handling to reduce file persistence risks
- Environment variables for secrets (LLM key)
- CORS enabled for local dev; should be restricted in production

## 9. Testing Plan

- Unit tests for report type detection and field parsing
- Integration tests for `/api/extract`
- Contract tests for LLM adapter and fallback behavior
- E2E UI test for upload -> response rendering

## 10. Why this design

The design favors clear separation, predictable failures, and easy extensibility. It is intentionally lightweight for a 1-week assignment while demonstrating production thinking around reliability, cost, and growth.

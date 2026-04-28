# Smart Report Extractor

A full-stack service that accepts PDF documents, extracts structured data from them, and returns a plain-English summary of each document's content.

## Features

- **Multi-file upload** — Upload up to 10 PDFs in a single request
- **AI-powered extraction** — LLM classifies document type and extracts structured, typed fields
- **Intelligent summarization** — LLM generates comprehensive plain-English summaries per document
- **Fallback resilience** — Regex-based extraction and heuristic summaries when the LLM is unavailable
- **Multiple report formats** — Financial reports, invoices, medical reports, legal contracts, resumes, technical guides, and general documents
- **Clean error handling** — Bad inputs and extraction failures return structured JSON errors

## Tech Stack

| Layer    | Technology                          |
| -------- | ----------------------------------- |
| Backend  | Node.js, Express, Multer, pdf-parse, Zod |
| Frontend | React (Vite), Axios                |
| LLM      | Groq — Compound Mini, Llama 3.1, Llama 3.3, Llama 4 Scout (all free) |

## Project Structure

```
Smart-Report-Extractor/
├── backend/
│   ├── src/
│   │   ├── routes/extract.js         # API route: validation + orchestration
│   │   ├── services/pdfService.js    # PDF buffer → raw text
│   │   ├── services/fieldExtractor.js # Regex-based field extraction (fallback)
│   │   ├── services/summaryService.js # LLM extraction, LLM summary, fallbacks
│   │   ├── config.js                 # Zod-validated env config
│   │   └── server.js                 # Express entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx                   # Upload UI + results display
│   │   └── App.css                   # Styling
│   └── package.json
├── DESIGN.md                         # Architecture & design decisions
├── REFLECTION.md                     # AI reflection log (mandatory)
└── README.md                         # This file
```

## Setup & Run

### Prerequisites

- Node.js 18+
- A free API key from one of: [Groq](https://console.groq.com/keys) (recommended), [Google AI Studio](https://aistudio.google.com/app/apikey), or [OpenAI](https://platform.openai.com/api-keys)

### 1. Backend

```bash
cd backend
copy .env.example .env
# Edit .env and paste your API key
npm install
npm run dev
```

Backend runs at **http://localhost:4000**.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173**.

### 3. Environment Variables

Edit `backend/.env` with your Groq API key:

```env
LLM_API_URL=https://api.groq.com/openai/v1/chat/completions
LLM_API_KEY=your-groq-api-key
LLM_MODEL=llama-3.1-8b-instant
```

Supported models (all free via Groq):
- `groq/compound-mini`
- `llama-3.1-8b-instant`
- `llama-3.3-70b-versatile`
- `meta-llama/llama-4-scout-17b-16e-instruct`

## API

### `GET /api/supported-models`

Returns available LLM models and the default model.

### `POST /api/extract`

Upload one or more PDFs and get structured extraction results.

- **Content-Type:** `multipart/form-data`
- **Form key:** `files` (one or more PDF files)
- **Optional:** `model` (LLM model name)

**Response:**

```json
{
  "results": [
    {
      "fileName": "financial-report.pdf",
      "reportType": "financial_report",
      "fields": {
        "reportType": "financial_report",
        "confidence": 0.95,
        "revenue": "$142.5M",
        "net_profit": "$16.8M",
        "period": "Q3 2024"
      },
      "fieldsProvider": "llm",
      "summary": "GlobalTech Industries reported Q3 2024 revenue of $142.5M...",
      "summaryProvider": "llm",
      "modelUsed": "groq/compound-mini",
      "warning": null
    }
  ]
}
```

## Testing

```bash
cd backend
npm test
```

Runs unit tests for field extraction and summary service logic.

## Demo

1. Start backend and frontend (see Setup above).
2. Open **http://localhost:5173** in your browser.
3. Select one or more PDF files.
4. Choose an LLM model from the dropdown.
5. Click **Extract Report**.
6. View the structured fields table and AI-generated summary for each document.

## Documentation

- **[DESIGN.md](DESIGN.md)** — Architecture, data flow, and how production constraints are addressed
- **[REFLECTION.md](REFLECTION.md)** — AI reflection log: where AI helped and where it was wrong

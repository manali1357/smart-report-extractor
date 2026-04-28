# AI Reflection Log

This project was built using AI-assisted pair programming (Antigravity, Claude). I used AI to accelerate boilerplate generation, prompt engineering, and refactoring, while maintaining control over architectural decisions and production constraints.

---

## Where AI Helped

### 1. Project Scaffolding & Initial Setup

- **Prompt:** *"I need to build a full-stack 'Smart Report Extractor' that accepts PDF uploads. Give me the CLI commands to initialize a Node.js Express backend and a React Vite frontend in the same repo. Include multer for memory storage, pdf-parse for text extraction, and Zod for config validation."*
- **What it produced:** Working CLI commands, initial `package.json` setups, and a clean folder structure for both `backend/` and `frontend/`.
- **What I used:** Ran the setup commands directly, saving roughly 15 minutes of manual configuration.

### 2. PDF Parsing Route with Error Handling

- **Prompt:** *"Write an Express route that accepts a file upload via multer. Take the file buffer and use pdf-parse to extract the text. I need strict error handling: if the file isn't a PDF or if the text is empty, return HTTP 400 or 422 with a clean JSON error message."*
- **What it produced:** A solid route handler with `multer.memoryStorage()` and `pdf-parse` integration, including proper MIME type validation.
- **What I used:** The core logic, but I later refactored `pdf-parse` into its own service (`pdfService.js`) to decouple the router from the parsing library.

### 3. Regex-Based Field Extraction

- **Prompt:** *"Write a JavaScript function that takes raw PDF text and uses regex to find: a report date in multiple formats (DD/MM/YYYY, Month DD YYYY, etc.), a total amount (like '$1,234.56'), and a customer or patient name."*
- **What it produced:** A set of functional regex patterns for each field.
- **What I used:** The patterns as a baseline, but wrapped them in an array-based loop so the system could try multiple patterns safely. I also added report-type-aware customer name detection (different patterns for invoices vs. medical reports).

### 4. LLM Integration with Fallback Architecture

- **Prompt:** *"I need to call an OpenAI-compatible API to generate document summaries. Build a function that calls the API, but if the API key is missing or the request fails (429, 503, timeout), it should fall back to a local heuristic summary. Never let the full request fail just because the LLM is down."*
- **What it produced:** A fetch-based LLM caller with AbortController timeouts and a `buildFallbackSummary` function.
- **What I used:** The structural approach, and then iterated on the prompt engineering multiple times to get ChatGPT-quality summaries.

### 5. LLM-Powered Structured Field Extraction

- **Prompt:** *"Instead of using regex for field extraction, ask the LLM to classify the document type and extract all meaningful structured fields. The LLM should return clean JSON with only non-null fields, adapted to the document type."*
- **What it produced:** A `extractFieldsWithLlm` function with a carefully crafted prompt that asks the LLM to classify and extract in a single call.
- **What I used:** Adopted the approach fully, since LLM-based extraction is far more accurate than regex for real-world PDFs with varied layouts.

### 6. Multi-File Upload Support

- **Prompt:** *"Change the backend from single file upload to supporting multiple files. Process each file independently and return an array of per-document results."*
- **What it produced:** Updated `multer` to use `upload.array()`, a `processOneFile` helper, and `Promise.all` for parallel processing.
- **What I used:** Adopted directly with minor cleanup.

---

## Where AI Was Wrong or Incomplete

### 1. Discarded: LLM Calls Without Fallbacks

- **AI output:** The AI initially wrote an `axios.post` call to the LLM API that would `throw new Error()` on failure, causing the entire extraction request to fail.
- **What I did instead:** I implemented a deterministic fallback strategy (`buildFallbackSummary`) so the user always gets a result, even when the LLM is unavailable. This directly addresses the assignment's **Reliability** constraint.

### 2. Corrected: Wrong Model Names

- **AI output:** When switching to Google Gemini, the AI suggested using `gemini-2.5-flash` as the model name. This model doesn't exist — Google's API returned a 503 error.
- **What I did instead:** I checked Google's documentation and corrected the model name to `gemini-2.0-flash`. Later, when Gemini's free tier hit quota limits (429 errors), I switched to Groq which provides a globally available free tier.

### 3. Overridden: Fragile Regex for Customer Names

- **AI output:** For extracting customer names, the AI provided a massive lookbehind regex that was fragile and unreadable.
- **What I did instead:** I replaced it with a dictionary-based lookup that first detects the `reportType` (medical vs. invoice) and then applies a simpler, targeted regex depending on the context.

### 4. Corrected: Weak Summary Prompt

- **AI output:** The initial LLM prompt was just *"Summarize this in 3-5 sentences"*. The resulting summaries were generic and missed key details.
- **What I did instead:** I iterated on the prompt several times, adding specific instructions: cover the entire document, mention specific numbers/dates/names, don't start with "This document", write as a cohesive paragraph. The final prompt produces summaries comparable to ChatGPT's direct output.

### 5. Corrected: Token Limit Too Low

- **AI output:** The token estimator had `MAX_TOKENS = 6000`, which meant the LLM could only read the first few pages of a 20-page PDF.
- **What I did instead:** Increased the limit so the LLM receives the full document text, dramatically improving summary quality for longer documents.

### 6. Discarded: Over-Engineered Queue System

- **AI output:** When asked about handling high volumes, the AI suggested installing RabbitMQ, Redis, and a background worker system.
- **What I did instead:** For a bounded assignment, that was architectural overkill. I documented the scaling path in `DESIGN.md` instead, keeping the MVP lightweight while acknowledging the **Volume** constraint.

---

## Summary

AI was most useful for boilerplate generation, prompt iteration, and quickly testing multiple LLM providers. The areas where I had to intervene most were around reliability (fallback paths), accuracy (prompt engineering), and correctness (model names, token limits). The key lesson: AI accelerates the "how" but you still need to own the "what" and "why".

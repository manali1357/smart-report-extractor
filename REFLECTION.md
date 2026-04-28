# AI Reflection Log

This project was built from scratch using a combination of manual architecture design and AI-assisted pair programming. As a senior developer, I used AI to accelerate boilerplate generation, pattern matching, and refactoring, while maintaining strict control over the domain logic and production constraints.

## Where AI Helped & Prompts Used

1. **Initial Project Scaffolding**
   - **Prompt Used:** *"I need to build a full-stack 'Smart Report Extractor' that accepts PDF uploads. Give me the CLI commands to initialize a Node.js Express backend and a React Vite frontend in the same repo. Include basic `.env` setup, `multer` for memory storage, and `axios` for the frontend."*
   - **What it produced:** Fast, accurate CLI commands and the initial `package.json` setup for both folders.
   - **What I used:** I ran the commands verbatim to save 15 minutes of configuration time.

2. **PDF Parsing & Text Extraction**
   - **Prompt Used:** *"Write an Express route that accepts a file upload via multer. Take the file buffer and use `pdf-parse` to extract the text. I need strict error handling: if the file isn't a PDF or if the text is empty, return an HTTP 400 or 422 with a clean JSON error message."*
   - **What it produced:** A solid route handler (`extract.js`) that correctly hooked up `multer.memoryStorage()` with `pdf-parse`.
   - **What I used:** The core logic, but I later abstracted the `pdf-parse` logic into its own service (`pdfService.js`) to decouple the router from the extraction library.

3. **Field Extraction Regex & Heuristics**
   - **Prompt Used:** *"I am building a field extractor for financial and medical reports. Write a JavaScript function that takes a raw text string and uses regex to find: 1. A report date (various formats like DD/MM/YYYY or Month DD, YYYY). 2. A total amount (like 'Total: $100.00'). 3. A customer/patient name."*
   - **What it produced:** A set of functional regex patterns.
   - **What I used:** I used the patterns as a baseline, but encapsulated them into an array-based loop so the system could try multiple patterns safely without crashing.

4. **Fallback Summary Generation**
   - **Prompt Used:** *"Write a JavaScript function that generates a plain-English summary of a document without using an LLM. It should take the raw extracted text, find the most important sentences (like title, audience, warnings), and combine them into a 4-sentence summary."*
   - **What it produced:** A heuristic-based function using `.split('\n')` and word frequency.
   - **What I used:** I used the structural idea but heavily modified the heuristics to specifically look for "Must", "Critical", and "Warning" to ensure high-value information was captured in the fallback summary.

## Moments I Had to Correct, Override, or Discard AI Output

1. **Discarded: Synchronous LLM API Calls without Fallbacks**
   - **AI Output:** The AI initially wrote an `axios.post` call to the OpenAI API that would simply `throw new Error()` if the API key was missing or if the request timed out.
   - **Correction:** I discarded this approach because the assignment requires high **Reliability** and **Cost control**. I implemented a deterministic fallback strategy (`buildFallbackSummary`) so the user always gets a summary, even if the LLM fails or is disabled to save costs.

2. **Overridden: Overly Complex Regex Validations**
   - **AI Output:** For extracting the `customerName`, the AI provided a massive, unreadable lookbehind regex that was fragile and likely to break on varying PDF structures.
   - **Correction:** I overrode this with a simpler, dictionary-based lookup that first detects the `reportType` (e.g., medical vs. invoice) and then applies a much simpler, targeted regex depending on the context.

3. **Corrected: Lack of Input Validation (Accuracy Constraint)**
   - **AI Output:** The AI assumed the extracted regex strings were always correct and passed them directly to the frontend.
   - **Correction:** Because "extraction errors have real consequences" (Accuracy constraint), I manually implemented typed formatting (e.g., converting the amount string into an actual floating-point number) and handled null states so the frontend receives a reliable, strongly-typed JSON contract.

4. **Discarded: Over-engineered Queue System**
   - **AI Output:** When asked about handling high volumes, the AI suggested installing RabbitMQ, Redis, and a background worker system.
   - **Correction:** Given this is a bounded assignment, that was architectural overkill. I discarded it and instead documented the future scaling path in `DESIGN.md`, keeping the MVP lightweight but acknowledging the **Volume** constraint.

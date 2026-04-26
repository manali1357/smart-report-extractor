# AI Reflection Log

This project was built with AI-assisted tooling (Cursor agent + iterative prompting), with manual verification and edits at each stage.

## Where AI helped

1. **Initial project scaffolding**
   - Prompted for full-stack starter setup (Express API + React UI).
   - Reused generated boilerplate structure for rapid kickoff.

2. **Backend modularization**
   - Prompted for service-oriented split (`pdfService`, `fieldExtractor`, `summaryService`).
   - Accepted the module boundaries and then refined implementation details manually.

3. **Error handling coverage**
   - Prompted for edge cases around file size/type and extraction failures.
   - Adopted and adapted suggested status code handling.

4. **Documentation drafts**
   - Prompted for first-pass README and design document outline.
   - Edited language and details to align with actual implementation choices.

## Where AI was wrong or incomplete

1. **LLM response shape assumptions**
   - Initial output assumed one strict provider response format.
   - Fixed by handling multiple likely response shapes and fallback path.

2. **Field extraction overconfidence**
   - Suggested patterns were too optimistic across all report types.
   - Reduced scope to a reliable core set of fields and report type heuristics.

3. **Production recommendations were too generic**
   - AI suggested broad "add scaling" guidance without concrete path.
   - Replaced with specific queue, confidence scoring, and audit roadmap.

4. **Frontend template noise**
   - Starter template included unrelated content/assets.
   - Replaced with purpose-built upload and result UI.

## How I stayed in control

- Kept architecture decisions explicit before coding.
- Validated all generated code before keeping it.
- Preserved deterministic fallback behavior when external API fails.
- Ensured docs describe what was actually built, not a generic template.

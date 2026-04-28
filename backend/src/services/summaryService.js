const SUPPORTED_MODELS = [
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "llama-3.1-8b-instant",
  "llama-3.3-70b-versatile",
  "gpt-4o-mini",
  "gpt-4.1-mini",
  "gpt-4.1",
  "gpt-4o"
];

function getSupportedModels() {
  return SUPPORTED_MODELS;
}

function resolveModel(requestedModel, defaultModel) {
  if (requestedModel && SUPPORTED_MODELS.includes(requestedModel)) {
    return requestedModel;
  }

  if (defaultModel && SUPPORTED_MODELS.includes(defaultModel)) {
    return defaultModel;
  }

  return SUPPORTED_MODELS[0];
}

// ── Helper: call the LLM ────────────────────────────────────────────────────

async function callLlm({ llmConfig, model, systemPrompt, userPrompt, maxTokens = 500, temperature = 0.2 }) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  const response = await fetch(llmConfig.apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${llmConfig.apiKey}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature,
      max_tokens: maxTokens
    }),
    signal: controller.signal
  });

  clearTimeout(timeout);

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(`LLM request failed with status ${response.status}: ${errorBody.slice(0, 200)}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content?.trim() || null;
}

// ── LLM-powered structured field extraction ─────────────────────────────────

async function extractFieldsWithLlm({ text, llmConfig, selectedModel }) {
  if (!llmConfig.apiUrl || !llmConfig.apiKey) {
    return { fields: { reportType: "general_report" }, provider: "fallback" };
  }

  const model = resolveModel(selectedModel, llmConfig.model);
  const documentText = text.slice(0, 10000);

  const prompt = `Analyze the PDF document text below. Do two things:

1. CLASSIFY the document as one of: FINANCIAL_REPORT, MEDICAL_REPORT, INVOICE, LEGAL_CONTRACT, RESUME, TECHNICAL_GUIDE, GENERAL_REPORT
2. EXTRACT all meaningful structured fields from the document.

Rules:
- Only include fields that actually exist in the document.
- Do NOT include fields with null/empty values.
- Adapt your field names to match the document content (e.g. use "revenue" for financial reports, "patient_name" for medical reports, "title" for guides, etc.)
- Use human-readable field names in snake_case.
- Return ONLY valid JSON, no markdown fences, no explanation.

Return format:
{
  "document_type": "...",
  "confidence": 0.0-1.0,
  "fields": {
    "field_name": "value",
    ...
  }
}

Document text:
${documentText}`;

  try {
    const raw = await callLlm({
      llmConfig,
      model,
      systemPrompt: "You are a precise data extraction engine. You analyze documents and return structured JSON data. Never include markdown formatting in your response.",
      userPrompt: prompt,
      maxTokens: 800,
      temperature: 0.1
    });

    if (!raw) {
      return { fields: { reportType: "general_report" }, provider: "fallback" };
    }

    // Parse JSON from LLM response (strip markdown fences if present)
    let cleaned = raw.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { fields: { reportType: "general_report" }, provider: "fallback" };
    }

    const parsed = JSON.parse(jsonMatch[0]);

    // Build the fields object
    const fields = {
      reportType: (parsed.document_type || "GENERAL_REPORT").toLowerCase().replace(/ /g, "_"),
      confidence: parsed.confidence || null,
      ...(parsed.fields || {})
    };

    // Remove null/undefined/empty values
    const cleanFields = Object.fromEntries(
      Object.entries(fields).filter(([_, v]) => v !== null && v !== undefined && v !== "")
    );

    return { fields: cleanFields, provider: "llm" };
  } catch (error) {
    return {
      fields: { reportType: "general_report" },
      provider: "fallback",
      warning: error.message
    };
  }
}

// ── Fallback summary (when LLM is unavailable) ─────────────────────────────

function buildFallbackSummary(fields, text) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^https?:\/\//i.test(line))
    .filter((line) => !/^file:\/\//i.test(line))
    .filter((line) => (line.match(/[a-zA-Z]/g) || []).length >= 10);

  const title = lines[0] || "Document";

  const meaningfulLines = lines
    .filter((line) => line.length >= 30 && line.length <= 300)
    .filter((line) => !/(copyright|all rights reserved|internal use only|page \d+)/i.test(line))
    .slice(0, 8);

  const metaParts = [];
  if (fields.reportType) {
    metaParts.push(`This is a ${fields.reportType.replace(/_/g, " ")}.`);
  }

  const contentSummary = meaningfulLines.length > 0
    ? meaningfulLines.join(". ").slice(0, 600)
    : lines.slice(0, 5).join(". ").slice(0, 400);

  return `${title}. ${metaParts.join(" ")} ${contentSummary}`.replace(/\s+/g, " ").trim();
}

// ── LLM-powered summary ────────────────────────────────────────────────────

async function summarizeWithLlm({ text, fields, llmConfig, selectedModel }) {
  if (!llmConfig.apiUrl || !llmConfig.apiKey) {
    return {
      summary: buildFallbackSummary(fields, text),
      provider: "fallback",
      modelUsed: null
    };
  }

  const model = resolveModel(selectedModel, llmConfig.model);
  const documentText = text.slice(0, 12000);

  const prompt = `You are an expert document analyst. Read the entire document text below carefully and write a comprehensive plain-English summary.

Your summary MUST:
- Cover the overall purpose and content of the entire document
- Mention key topics, sections, and important details
- Include any specific numbers, dates, names, or entities found
- Be written in clear, professional English as a cohesive paragraph
- Be 4-8 sentences long
- NOT start with "This document" — start with the actual subject matter
- Do NOT use markdown formatting (no bold, no asterisks, no bullet points)

Extracted metadata:
${JSON.stringify(fields, null, 2)}

Full document text:
${documentText}

Write your summary now:`;

  try {
    const summary = await callLlm({
      llmConfig,
      model,
      systemPrompt: "You are a professional document summarizer. You produce clear, accurate, and comprehensive summaries of PDF documents. Your summaries read like a human expert wrote them. Never use markdown formatting.",
      userPrompt: prompt,
      maxTokens: 600,
      temperature: 0.3
    });

    return {
      summary: summary || buildFallbackSummary(fields, text),
      provider: "llm",
      modelUsed: model
    };
  } catch (error) {
    return {
      summary: buildFallbackSummary(fields, text),
      provider: "fallback",
      modelUsed: model,
      warning: error.message
    };
  }
}

module.exports = {
  summarizeWithLlm,
  extractFieldsWithLlm,
  buildFallbackSummary,
  getSupportedModels
};

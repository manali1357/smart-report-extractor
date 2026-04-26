const SUPPORTED_MODELS = [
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

  return "gpt-4o-mini";
}

function buildFallbackSummary(fields, text) {
  const parts = [];

  parts.push(`This appears to be a ${fields.reportType.replace(/_/g, " ")} document.`);

  if (fields.customerName) {
    parts.push(`Primary entity: ${fields.customerName}.`);
  }

  if (fields.reportDate) {
    parts.push(`Document date: ${fields.reportDate}.`);
  }

  if (typeof fields.totalAmount === "number") {
    parts.push(`Detected total amount: $${fields.totalAmount.toFixed(2)}.`);
  }

  const preview = text.slice(0, 280);
  if (preview) {
    parts.push(`Content preview: ${preview}${text.length > 280 ? "..." : ""}`);
  }

  return parts.join(" ");
}

async function summarizeWithLlm({ text, fields, llmConfig, selectedModel }) {
  if (!llmConfig.apiUrl || !llmConfig.apiKey) {
    return {
      summary: buildFallbackSummary(fields, text),
      provider: "fallback",
      modelUsed: null
    };
  }

  const model = resolveModel(selectedModel, llmConfig.model);
  const prompt = `You are summarizing extracted PDF reports for operations teams.\n\nExtracted fields:\n${JSON.stringify(fields, null, 2)}\n\nDocument text:\n${text.slice(0, 6000)}\n\nReturn a concise summary in 4-6 sentences.`;

  try {
    const response = await fetch(llmConfig.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${llmConfig.apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "You summarize reports clearly and neutrally." },
          { role: "user", content: prompt }
        ],
        temperature: 0.2
      })
    });

    if (!response.ok) {
      throw new Error(`LLM request failed with status ${response.status}`);
    }

    const data = await response.json();
    const summary =
      data?.choices?.[0]?.message?.content ||
      data?.output?.[0]?.content?.[0]?.text ||
      buildFallbackSummary(fields, text);

    return {
      summary,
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
  buildFallbackSummary,
  getSupportedModels
};

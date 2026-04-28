const express = require("express");
const multer = require("multer");

const { extractPdfText } = require("../services/pdfService");
const { extractFields } = require("../services/fieldExtractor");
const { summarizeWithLlm, extractFieldsWithLlm, getSupportedModels } = require("../services/summaryService");

function createExtractRouter({ config }) {
  const router = express.Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.maxFileSizeBytes }
  });

  router.get("/supported-models", (req, res) => {
    return res.json({
      models: getSupportedModels(),
      defaultModel: config.llm.model || "gpt-4o-mini"
    });
  });

  // Process a single file and return its result object
  async function processOneFile(file, selectedModel) {
    if (file.mimetype !== "application/pdf") {
      return { fileName: file.originalname, error: "Only PDF files are supported." };
    }

    try {
      const text = await extractPdfText(file.buffer);

      if (!text || text.length < 20) {
        return { fileName: file.originalname, error: "Unable to extract meaningful text from this PDF." };
      }

      // Run LLM field extraction and summary in parallel for speed
      const [fieldResult, summaryResult] = await Promise.all([
        extractFieldsWithLlm({ text, llmConfig: config.llm, selectedModel }),
        (async () => {
          // Use regex fields as a quick fallback for the summary prompt
          const regexFields = extractFields(text);
          return summarizeWithLlm({ text, fields: regexFields, llmConfig: config.llm, selectedModel });
        })()
      ]);

      const fields = fieldResult.fields;
      const warnings = [fieldResult.warning, summaryResult.warning].filter(Boolean);

      return {
        fileName: file.originalname,
        reportType: fields.reportType || "general_report",
        fields,
        fieldsProvider: fieldResult.provider,
        summary: summaryResult.summary,
        summaryProvider: summaryResult.provider,
        modelUsed: summaryResult.modelUsed,
        warning: warnings.length > 0 ? warnings.join(" | ") : null,
        textPreview: text.slice(0, 1000)
      };
    } catch (err) {
      return { fileName: file.originalname, error: err.message };
    }
  }

  // Accept up to 10 files under the key "files"
  router.post("/extract", upload.array("files", 10), async (req, res) => {
    try {
      const files = req.files || [];

      if (files.length === 0) {
        return res.status(400).json({ error: "At least one PDF file is required in form-data key 'files'." });
      }

      const selectedModel = req.body?.model;
      const supportedModels = getSupportedModels();
      if (selectedModel && !supportedModels.includes(selectedModel)) {
        return res.status(400).json({
          error: "Unsupported model selected.",
          supportedModels
        });
      }

      const results = await Promise.all(
        files.map((file) => processOneFile(file, selectedModel))
      );

      return res.json({ results });
    } catch (error) {
      return res.status(500).json({
        error: "Unexpected extraction failure.",
        details: error.message
      });
    }
  });

  return router;
}

module.exports = { createExtractRouter };


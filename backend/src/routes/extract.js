const express = require("express");
const multer = require("multer");

const { extractPdfText } = require("../services/pdfService");
const { extractFields } = require("../services/fieldExtractor");
const { summarizeWithLlm, getSupportedModels } = require("../services/summaryService");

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

  router.post("/extract", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "A PDF file is required in form-data key 'file'." });
      }

      if (req.file.mimetype !== "application/pdf") {
        return res.status(400).json({ error: "Only PDF files are supported." });
      }

      const selectedModel = req.body?.model;
      const supportedModels = getSupportedModels();
      if (selectedModel && !supportedModels.includes(selectedModel)) {
        return res.status(400).json({
          error: "Unsupported model selected.",
          supportedModels
        });
      }

      const text = await extractPdfText(req.file.buffer);

      if (!text || text.length < 20) {
        return res.status(422).json({ error: "Unable to extract meaningful text from this PDF." });
      }

      const fields = extractFields(text);
      const summaryResult = await summarizeWithLlm({
        text,
        fields,
        llmConfig: config.llm,
        selectedModel
      });

      return res.json({
        fileName: req.file.originalname,
        reportType: fields.reportType,
        fields,
        summary: summaryResult.summary,
        summaryProvider: summaryResult.provider,
        modelUsed: summaryResult.modelUsed,
        warning: summaryResult.warning || null,
        textPreview: text.slice(0, 1000)
      });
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

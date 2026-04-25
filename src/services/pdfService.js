const pdf = require("pdf-parse");
const { normalizeWhitespace } = require("../utils/text");

async function extractPdfText(buffer) {
  const result = await pdf(buffer);
  return normalizeWhitespace(result.text || "");
}

module.exports = { extractPdfText };

const pdf = require("pdf-parse");

async function extractPdfText(buffer) {
  const result = await pdf(buffer);
  const rawText = result.text || "";
  const cleanLine = (line) =>
    line
      .replace(/^\d{1,2}\/\d{1,2}\/\d{2,4},?\s+\d{1,2}:\d{2}\s*(am|pm)?/i, "")
      .replace(/file:\/\/\S+/gi, "")
      .replace(/[ \t]+/g, " ")
      .trim();

  const lines = rawText
    .replace(/\r/g, "")
    .split("\n")
    .map(cleanLine)
    .filter(Boolean)
    .filter((line) => !/^page\s+\d+(\s+of\s+\d+)?$/i.test(line));

  return lines.join("\n");
}

module.exports = { extractPdfText };

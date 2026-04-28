const { normalizeWhitespace, toNumber } = require("../utils/text");

function getFirstMatch(text, regex) {
  const match = text.match(regex);
  return match?.[1] ? normalizeWhitespace(match[1]) : null;
}

function getAmount(text) {
  const amountPatterns = [
    /total\s+amount\s*[:\-]?\s*(\$?[\d,]+(?:\.\d{1,2})?)/i,
    /invoice\s+total\s*[:\-]?\s*(\$?[\d,]+(?:\.\d{1,2})?)/i,
    /balance\s+due\s*[:\-]?\s*(\$?[\d,]+(?:\.\d{1,2})?)/i
  ];

  for (const pattern of amountPatterns) {
    const raw = getFirstMatch(text, pattern);
    const parsed = toNumber(raw || "");

    if (parsed !== null) {
      return parsed;
    }
  }

  return null;
}

function getDate(text) {
  const datePatterns = [
    // 2026-04-25, 2026/04/25
    /(?:report\s+date|invoice\s+date|date)\s*[:\-]?\s*((?:19|20)\d{2}[\/\-](?:1[0-2]|0?[1-9])[\/\-](?:3[01]|[12]\d|0?[1-9]))/i,
    // 25-04-2026, 25/04/2026
    /(?:report\s+date|invoice\s+date|date)\s*[:\-]?\s*((?:3[01]|[12]\d|0?[1-9])[\/\-](?:1[0-2]|0?[1-9])[\/\-](?:19|20)\d{2})/i,
    // Apr 25, 2026 or April 25, 2026
    /(?:report\s+date|invoice\s+date|date)\s*[:\-]?\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2},\s*(?:19|20)\d{2})/i
  ];

  for (const pattern of datePatterns) {
    const parsed = getFirstMatch(text, pattern);
    if (parsed) {
      return parsed;
    }
  }

  return null;
}

function detectReportType(text) {
  const header = text.slice(0, 500);

  if (/invoice\s*(number|#)?/i.test(header)) {
    return "invoice";
  }

  if (/patient\s+(name|id)|diagnosis|lab\s*result/i.test(header)) {
    return "medical";
  }

  if (/account\s+statement|transaction\s+date|opening\s+balance/i.test(header)) {
    return "financial_statement";
  }

  return "general_report";
}

function extractFields(text) {
  const reportType = detectReportType(text);
  const customerPatternByType = {
    invoice: /(?:bill\s+to|customer|client)\s*[:\-]?\s*([^\n]{2,80})/i,
    medical: /(?:patient\s+name|patient)\s*[:\-]?\s*([^\n]{2,80})/i,
    financial_statement: /(?:account\s+holder|customer|client)\s*[:\-]?\s*([^\n]{2,80})/i
  };

  const customerPattern =
    customerPatternByType[reportType] || /(?:bill\s+to|customer|client)\s*[:\-]?\s*([^\n]{2,80})/i;

  const fields = {
    reportType,
    invoiceNumber: getFirstMatch(text, /invoice\s*(?:number|#)\s*[:\-]?\s*([a-z0-9\-/]+)/i),
    reportDate: getDate(text),
    customerName: getFirstMatch(text, customerPattern),
    totalAmount: getAmount(text)
  };

  return Object.fromEntries(Object.entries(fields).filter(([_, v]) => v !== null && v !== undefined));
}

module.exports = {
  detectReportType,
  extractFields
};

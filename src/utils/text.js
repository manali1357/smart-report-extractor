function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim();
}

function toNumber(value) {
  if (!value) {
    return null;
  }

  const cleaned = value.replace(/[^\d.-]/g, "");
  const parsed = Number(cleaned);

  return Number.isFinite(parsed) ? parsed : null;
}

module.exports = {
  normalizeWhitespace,
  toNumber
};

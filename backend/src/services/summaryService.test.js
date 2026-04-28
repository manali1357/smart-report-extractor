const { buildFallbackSummary, summarizeWithLlm, getSupportedModels } = require("./summaryService");

describe("summaryService", () => {
  describe("getSupportedModels", () => {
    it("returns an array of models", () => {
      const models = getSupportedModels();
      expect(Array.isArray(models)).toBe(true);
      expect(models.length).toBeGreaterThan(0);
    });
  });

  describe("buildFallbackSummary", () => {
    it("generates a fallback summary", () => {
      const text = "Annual Report 2026\nThis is a critical warning about the systems.\nWe must use the new framework.";
      const fields = { reportType: "general_report" };
      const summary = buildFallbackSummary(fields, text);
      
      expect(summary).toContain("Annual Report 2026");
      expect(summary).toContain("general report");
      expect(summary).toContain("critical warning");
    });
  });

  describe("summarizeWithLlm", () => {
    it("falls back immediately if LLM is not configured", async () => {
      const result = await summarizeWithLlm({
        text: "Sample text",
        fields: { reportType: "general_report" },
        llmConfig: {},
        selectedModel: "gpt-4o-mini"
      });
      
      expect(result.provider).toBe("fallback");
      expect(result.summary).toBeDefined();
    });
  });
});

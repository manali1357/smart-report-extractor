const { detectReportType, extractFields } = require("./fieldExtractor");

describe("fieldExtractor", () => {
  describe("detectReportType", () => {
    it("detects an invoice", () => {
      expect(detectReportType("Invoice #1234\nTotal: $100")).toBe("invoice");
    });

    it("detects a medical report", () => {
      expect(detectReportType("Patient Name: John Doe\nDiagnosis: Flu")).toBe("medical");
    });

    it("detects a financial statement", () => {
      expect(detectReportType("Account Statement\nOpening Balance: $1000")).toBe("financial_statement");
    });

    it("defaults to general_report", () => {
      expect(detectReportType("Random project notes")).toBe("general_report");
    });
  });

  describe("extractFields", () => {
    it("extracts fields and filters out nulls", () => {
      const text = "Invoice Number: INV-001\nReport Date: 2026-04-25\nBill To: Acme Corp\nTotal Amount: $2,500.50";
      const result = extractFields(text);
      
      expect(result).toEqual({
        reportType: "invoice",
        invoiceNumber: "INV-001",
        reportDate: "2026-04-25",
        customerName: "Acme Corp",
        totalAmount: 2500.5
      });
    });

    it("handles general reports by filtering missing fields", () => {
      const text = "General setup guide for software.\nDate: 25-04-2026";
      const result = extractFields(text);
      
      expect(result).toEqual({
        reportType: "general_report",
        reportDate: "25-04-2026"
      });
      // invoiceNumber, customerName, totalAmount should not be present
      expect(result).not.toHaveProperty("invoiceNumber");
    });
  });
});

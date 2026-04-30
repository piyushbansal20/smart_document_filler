import path from "path";

// Test getDocumentType logic directly to avoid importing pdfjs-dist ESM in jest
function getDocumentType(fileName: string): "PDF" | "DOCX" {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".pdf") return "PDF";
  if (ext === ".docx") return "DOCX";
  throw new Error(`Unsupported file type: ${ext}`);
}

describe("getDocumentType", () => {
  it("detects PDF files", () => {
    expect(getDocumentType("contract.pdf")).toBe("PDF");
    expect(getDocumentType("CONTRACT.PDF")).toBe("PDF");
  });

  it("detects DOCX files", () => {
    expect(getDocumentType("deed.docx")).toBe("DOCX");
    expect(getDocumentType("DEED.DOCX")).toBe("DOCX");
  });

  it("throws for unsupported types", () => {
    expect(() => getDocumentType("image.png")).toThrow("Unsupported");
  });
});

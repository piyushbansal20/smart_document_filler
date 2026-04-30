import path from "path";
import { parsePdfDigital, PdfBlank } from "./pdf-digital";
import { parsePdfOcr } from "./pdf-ocr";
import { parseDocx } from "./docx-parser";
import { BlankMatch } from "./blank-detector";

export type DocumentType = "PDF" | "DOCX";

export interface ParseResult {
  documentType: DocumentType;
  fullText: string;
  /** Blanks from text-based detection (DOCX, OCR) */
  blanks: BlankMatch[];
  /** Blanks with exact PDF coordinates (digital PDFs only) */
  pdfBlanks: PdfBlank[];
  previewData: string;
}

export function getDocumentType(fileName: string): DocumentType {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === ".pdf") return "PDF";
  if (ext === ".docx") return "DOCX";
  throw new Error(`Unsupported file type: ${ext}`);
}

export async function parseDocument(
  filePath: string,
  fileName: string,
  templateId: string,
  uploadDir: string
): Promise<ParseResult> {
  const documentType = getDocumentType(fileName);

  if (documentType === "DOCX") {
    const result = await parseDocx(filePath);
    return {
      documentType,
      fullText: result.text,
      blanks: result.blanks,
      pdfBlanks: [],
      previewData: JSON.stringify(result.html),
    };
  }

  const digitalResult = await parsePdfDigital(filePath);

  if (digitalResult.isDigital) {
    return {
      documentType,
      fullText: digitalResult.fullText,
      blanks: [],
      pdfBlanks: digitalResult.pdfBlanks,
      previewData: JSON.stringify({ type: "text", pages: digitalResult.pages }),
    };
  }

  const ocrResult = await parsePdfOcr(filePath, templateId, uploadDir);
  return {
    documentType,
    fullText: ocrResult.fullText,
    blanks: ocrResult.blanks,
    pdfBlanks: [],
    previewData: JSON.stringify({
      type: "images",
      pages: ocrResult.pages.map((p) => p.imagePath),
    }),
  };
}

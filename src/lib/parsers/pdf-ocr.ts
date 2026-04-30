import { createWorker } from "tesseract.js";
import { detectBlanks, BlankMatch } from "./blank-detector";
import fs from "fs/promises";
import path from "path";

export interface OcrPage {
  pageNumber: number;
  text: string;
  imagePath: string;
}

export interface PdfOcrResult {
  pages: OcrPage[];
  fullText: string;
  blanks: BlankMatch[];
  totalPages: number;
}

export async function parsePdfOcr(
  filePath: string,
  templateId: string,
  uploadDir: string
): Promise<PdfOcrResult> {
  const { pdf } = await import("pdf-to-img");

  const pagesDir = path.join(uploadDir, templateId, "pages");
  await fs.mkdir(pagesDir, { recursive: true });

  const document = await pdf(filePath, { scale: 2.0 });

  const pageImages: string[] = [];
  let pageNum = 0;
  for await (const image of document) {
    pageNum++;
    const imagePath = path.join(pagesDir, `page-${pageNum}.png`);
    await fs.writeFile(imagePath, image);
    pageImages.push(imagePath);
  }

  const worker = await createWorker("eng");
  const ocrPages: OcrPage[] = [];
  const allBlanks: BlankMatch[] = [];

  for (let i = 0; i < pageImages.length; i++) {
    const {
      data: { text },
    } = await worker.recognize(pageImages[i]);

    ocrPages.push({
      pageNumber: i + 1,
      text,
      imagePath: pageImages[i],
    });

    const blanks = detectBlanks(text, i + 1);
    allBlanks.push(...blanks);
  }

  await worker.terminate();

  const fullText = ocrPages.map((p) => p.text).join("\n\n");

  return {
    pages: ocrPages,
    fullText,
    blanks: allBlanks,
    totalPages: pageImages.length,
  };
}

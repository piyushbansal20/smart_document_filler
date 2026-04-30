import { getDocument, GlobalWorkerOptions } from "pdfjs-dist/legacy/build/pdf.mjs";
import fs from "fs/promises";
import path from "path";

// Point to the actual worker file for Node.js environments
const workerPath = path.join(
  process.cwd(),
  "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"
);
GlobalWorkerOptions.workerSrc = workerPath;

export interface ParsedPage {
  pageNumber: number;
  text: string;
}

/** A blank field detected directly from positioned PDF text items */
export interface PdfBlank {
  /** The underscore/dot pattern text */
  pattern: string;
  /** Label text preceding the blank (e.g., "Full Name") */
  label: string;
  /** Context: label + blank together */
  context: string;
  /** 1-indexed page number */
  page: number;
  /** Exact PDF coordinates for this specific blank */
  x: number;
  y: number;
  width: number;
  height: number;
  pageHeight: number;
  pageWidth: number;
}

export interface PdfDigitalResult {
  pages: ParsedPage[];
  fullText: string;
  pdfBlanks: PdfBlank[];
  totalPages: number;
  isDigital: boolean;
}

const UNDERSCORE_RE = /_{3,}/;
const DOT_RE = /\.{4,}/;

export async function parsePdfDigital(
  filePath: string
): Promise<PdfDigitalResult> {
  const buffer = await fs.readFile(filePath);
  const data = new Uint8Array(buffer);

  const doc = await getDocument({ data, useSystemFonts: true }).promise;
  const totalPages = doc.numPages;

  const pages: ParsedPage[] = [];
  const allBlanks: PdfBlank[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const viewport = page.getViewport({ scale: 1.0 });
    const textContent = await page.getTextContent();

    interface TextItem {
      str: string;
      x: number;
      y: number;
      width: number;
      height: number;
      hasEOL: boolean;
    }

    // Extract all text items with positions
    const items: TextItem[] = [];
    for (const item of textContent.items) {
      if (!("str" in item)) continue;
      const tx = item.transform[4];
      const ty = item.transform[5];
      const fontSize = Math.abs(item.transform[3]) || Math.abs(item.transform[0]) || 12;
      items.push({
        str: item.str,
        x: tx,
        y: ty,
        width: item.width,
        height: fontSize,
        hasEOL: item.hasEOL,
      });
    }

    // Build page text for preview
    const pageText = items.map((it) => it.str + (it.hasEOL ? "\n" : "")).join("");
    pages.push({ pageNumber: pageNum, text: pageText });

    // Group items into lines by y-coordinate (within 3pt tolerance)
    const lines = groupIntoLines(items);

    // Scan each line for blank patterns
    for (const line of lines) {
      for (const item of line) {
        if (!isBlankPattern(item.str)) continue;

        // This item contains underscores/dots — it's a blank field
        // Find the label: the text item(s) just before this one on the same line
        const label = findLabel(line, item);

        allBlanks.push({
          pattern: item.str,
          label,
          context: label ? `${label}: ${item.str}` : item.str,
          page: pageNum,
          x: item.x,
          y: item.y,
          width: item.width,
          height: item.height,
          pageHeight: viewport.height,
          pageWidth: viewport.width,
        });
      }
    }
  }

  const fullText = pages.map((p) => p.text).join("\n\n");
  const avgCharsPerPage = fullText.length / Math.max(totalPages, 1);
  const isDigital = avgCharsPerPage > 50;

  await doc.destroy();

  return {
    pages,
    fullText,
    pdfBlanks: allBlanks,
    totalPages,
    isDigital,
  };
}

function isBlankPattern(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) return false;
  return UNDERSCORE_RE.test(trimmed) || DOT_RE.test(trimmed);
}

interface LineItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  hasEOL: boolean;
}

function groupIntoLines(items: LineItem[]): LineItem[][] {
  if (items.length === 0) return [];

  // Sort by y descending (top to bottom), then x ascending (left to right)
  const sorted = [...items].sort((a, b) => {
    const yDiff = b.y - a.y;
    if (Math.abs(yDiff) > 3) return yDiff;
    return a.x - b.x;
  });

  const lines: LineItem[][] = [];
  let currentLine: LineItem[] = [sorted[0]];
  let currentY = sorted[0].y;

  for (let i = 1; i < sorted.length; i++) {
    const item = sorted[i];
    if (Math.abs(item.y - currentY) <= 3) {
      currentLine.push(item);
    } else {
      // Sort current line by x before pushing
      currentLine.sort((a, b) => a.x - b.x);
      lines.push(currentLine);
      currentLine = [item];
      currentY = item.y;
    }
  }
  currentLine.sort((a, b) => a.x - b.x);
  lines.push(currentLine);

  return lines;
}

function findLabel(line: LineItem[], blankItem: LineItem): string {
  // Find all items before the blank on the same line
  const before = line.filter(
    (it) => it.x + it.width <= blankItem.x + 5 && it !== blankItem
  );
  if (before.length === 0) return "";

  // Take the items immediately before (within reasonable distance)
  // and concatenate their text
  const labelParts: string[] = [];
  for (let i = before.length - 1; i >= 0; i--) {
    const item = before[i];
    const text = item.str.trim();
    if (!text) continue;
    // Stop if there's a large gap (more than 50pt) suggesting a different field
    if (before.length > 1 && i < before.length - 1) {
      const nextItem = before[i + 1];
      if (nextItem.x - (item.x + item.width) > 50) break;
    }
    labelParts.unshift(text);
  }

  let label = labelParts.join(" ").trim();
  // Remove trailing colon
  label = label.replace(/:\s*$/, "").trim();
  return label;
}

import mammoth from "mammoth";
import fs from "fs/promises";
import { detectBlanks, BlankMatch } from "./blank-detector";

export interface DocxResult {
  text: string;
  html: string;
  blanks: BlankMatch[];
}

export async function parseDocx(filePath: string): Promise<DocxResult> {
  const buffer = await fs.readFile(filePath);

  const [textResult, htmlResult] = await Promise.all([
    mammoth.extractRawText({ buffer }),
    mammoth.convertToHtml({ buffer }),
  ]);

  const text = textResult.value;
  const html = htmlResult.value;
  const blanks = detectBlanks(text);

  return { text, html, blanks };
}

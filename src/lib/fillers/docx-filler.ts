import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import fs from "fs/promises";
import path from "path";

export interface PatternReplacement {
  pattern: string;
  tag: string;
}

export function replaceBlankPatterns(
  text: string,
  fields: PatternReplacement[]
): string {
  let result = text;
  const sorted = [...fields].sort(
    (a, b) => b.pattern.length - a.pattern.length
  );
  for (const field of sorted) {
    const escaped = field.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(escaped, "g"), field.tag);
  }
  return result;
}

export async function fillDocx(
  originalPath: string,
  fields: Array<{ name: string; pattern: string }>,
  values: Record<string, string>,
  outputPath: string
): Promise<void> {
  const content = await fs.readFile(originalPath);
  const zip = new PizZip(content);

  const docXml = zip.file("word/document.xml");
  if (!docXml) throw new Error("Invalid DOCX: missing document.xml");

  let xmlContent = docXml.asText();

  for (const field of fields) {
    if (!field.pattern) continue;
    const escaped = field.pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    xmlContent = xmlContent.replace(
      new RegExp(escaped, "g"),
      `{${field.name}}`
    );
  }

  zip.file("word/document.xml", xmlContent);

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: "{", end: "}" },
  });

  const data: Record<string, string> = {};
  for (const field of fields) {
    data[field.name] = values[field.name] || "";
  }

  doc.render(data);

  const outputBuffer = doc.getZip().generate({
    type: "nodebuffer",
    compression: "DEFLATE",
  });

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, outputBuffer);
}

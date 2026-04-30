import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fs from "fs/promises";
import path from "path";

export interface PdfFieldToFill {
  name: string;
  value: string;
  page: number;       // 1-indexed page number
  /** Exact PDF coordinates from pdfjs-dist text extraction */
  x: number;          // left edge in PDF points
  y: number;          // baseline in PDF points (bottom-up)
  width: number;      // width of the blank area
  height: number;     // font size
  pageHeight: number; // total page height
  pageWidth: number;  // total page width
}

export async function fillPdf(
  originalPath: string,
  fieldsToFill: PdfFieldToFill[],
  outputPath: string
): Promise<void> {
  const existingPdfBytes = await fs.readFile(originalPath);
  const pdfDoc = await PDFDocument.load(existingPdfBytes);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pages = pdfDoc.getPages();

  // Try to fill AcroForm fields first
  const form = pdfDoc.getForm();
  const formFields = form.getFields();
  const formFieldNames = new Set(formFields.map((f) => f.getName()));

  const overlayFields: PdfFieldToFill[] = [];

  for (const field of fieldsToFill) {
    if (formFieldNames.has(field.name)) {
      try {
        const textField = form.getTextField(field.name);
        textField.setText(field.value);
      } catch {
        overlayFields.push(field);
      }
    } else {
      overlayFields.push(field);
    }
  }

  // Overlay text at the exact positions extracted from pdfjs-dist
  for (const field of overlayFields) {
    if (!field.value) continue;

    const pageIndex = field.page - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;

    const page = pages[pageIndex];
    const fontSize = Math.min(field.height, 12);

    // pdfjs-dist and pdf-lib both use bottom-up coordinate system,
    // so y coordinates should be compatible directly
    const x = field.x;
    const y = field.y;

    // Draw white rectangle to cover the blank pattern (underscores/dots)
    page.drawRectangle({
      x: x - 1,
      y: y - 2,
      width: field.width + 2,
      height: fontSize + 4,
      color: rgb(1, 1, 1),
    });

    // Draw the fill value text at the exact position
    page.drawText(field.value, {
      x: x,
      y: y,
      size: fontSize,
      font,
      color: rgb(0, 0, 0),
    });
  }

  // Flatten form if we filled any form fields
  if (formFieldNames.size > 0) {
    try {
      form.flatten();
    } catch {
      // Some forms can't be flattened
    }
  }

  const pdfBytes = await pdfDoc.save();
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, pdfBytes);
}

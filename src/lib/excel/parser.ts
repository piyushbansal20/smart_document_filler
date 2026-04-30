import ExcelJS from "exceljs";

export interface ExcelParseResult {
  values: Record<string, string>;
}

export async function parseExcel(buffer: Buffer): Promise<ExcelParseResult> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const sheet = workbook.getWorksheet("Fields");
  if (!sheet) {
    throw new Error("Excel file must have a 'Fields' worksheet");
  }

  const values: Record<string, string> = {};

  const headerRow = sheet.getRow(1);
  let fieldIdCol = -1;
  let valueCol = -1;

  headerRow.eachCell((cell, colNumber) => {
    const val = String(cell.value || "");
    if (val === "_field_id") fieldIdCol = colNumber;
    if (val === "Value") valueCol = colNumber;
  });

  if (fieldIdCol === -1 || valueCol === -1) {
    throw new Error("Excel file is missing required columns (_field_id, Value)");
  }

  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const fieldId = String(row.getCell(fieldIdCol).value || "").trim();
    const value = String(row.getCell(valueCol).value ?? "").trim();

    if (fieldId) {
      values[fieldId] = value === "null" ? "" : value;
    }
  }

  return { values };
}

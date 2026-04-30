import { parseExcel } from "@/lib/excel/parser";
import { generateExcel, ExcelField } from "@/lib/excel/generator";
import ExcelJS from "exceljs";

describe("parseExcel", () => {
  async function createFilledExcel(
    fields: ExcelField[],
    values: Record<string, string>
  ): Promise<Buffer> {
    const buffer = await generateExcel(fields);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Fields")!;

    for (let r = 2; r <= sheet.rowCount; r++) {
      const fieldId = String(sheet.getRow(r).getCell(6).value);
      if (values[fieldId]) {
        sheet.getRow(r).getCell(5).value = values[fieldId];
      }
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
  }

  const fields: ExcelField[] = [
    { id: "f1", name: "NAME", label: "Name", description: "", fieldType: "text" },
    { id: "f2", name: "AGE", label: "Age", description: "", fieldType: "number" },
  ];

  it("parses filled Excel and returns values by field ID", async () => {
    const buffer = await createFilledExcel(fields, { f1: "John Doe", f2: "30" });
    const result = await parseExcel(buffer);
    expect(result.values["f1"]).toBe("John Doe");
    expect(result.values["f2"]).toBe("30");
  });

  it("returns empty strings for unfilled fields", async () => {
    const buffer = await createFilledExcel(fields, { f1: "Jane" });
    const result = await parseExcel(buffer);
    expect(result.values["f1"]).toBe("Jane");
    expect(result.values["f2"]).toBe("");
  });
});

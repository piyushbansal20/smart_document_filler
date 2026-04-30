import { generateExcel } from "@/lib/excel/generator";
import ExcelJS from "exceljs";

describe("generateExcel", () => {
  const fields = [
    { id: "field1", name: "PURCHASER_NAME", label: "Purchaser Name", description: "Full legal name", fieldType: "text" },
    { id: "field2", name: "PURCHASE_DATE", label: "Purchase Date", description: "Date of purchase", fieldType: "date" },
    { id: "field3", name: "PAN_NUMBER", label: "PAN Number", description: "PAN card number", fieldType: "pan" },
  ];

  it("generates a valid Excel buffer", async () => {
    const buffer = await generateExcel(fields);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it("contains correct headers", async () => {
    const buffer = await generateExcel(fields);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Fields");
    expect(sheet).toBeDefined();

    const headers = sheet!.getRow(1);
    expect(headers.getCell(1).value).toBe("Field Name");
    expect(headers.getCell(2).value).toBe("Label");
    expect(headers.getCell(3).value).toBe("Description");
    expect(headers.getCell(4).value).toBe("Type");
    expect(headers.getCell(5).value).toBe("Value");
  });

  it("contains all field rows", async () => {
    const buffer = await generateExcel(fields);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Fields")!;

    expect(sheet.getRow(2).getCell(1).value).toBe("PURCHASER_NAME");
    expect(sheet.getRow(3).getCell(1).value).toBe("PURCHASE_DATE");
    expect(sheet.getRow(4).getCell(1).value).toBe("PAN_NUMBER");
  });

  it("includes hidden field_id column", async () => {
    const buffer = await generateExcel(fields);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Fields")!;

    expect(sheet.getRow(1).getCell(6).value).toBe("_field_id");
    expect(sheet.getRow(2).getCell(6).value).toBe("field1");
    expect(sheet.getColumn(6).hidden).toBe(true);
  });
});

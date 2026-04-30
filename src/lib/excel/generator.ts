import ExcelJS from "exceljs";

export interface ExcelField {
  id: string;
  name: string;
  label: string;
  description: string;
  fieldType: string;
}

export async function generateExcel(fields: ExcelField[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Smart Document Filler";

  const sheet = workbook.addWorksheet("Fields");

  sheet.columns = [
    { header: "Field Name", key: "name", width: 25 },
    { header: "Label", key: "label", width: 25 },
    { header: "Description", key: "description", width: 40 },
    { header: "Type", key: "type", width: 12 },
    { header: "Value", key: "value", width: 35 },
    { header: "_field_id", key: "fieldId", width: 10 },
  ];

  sheet.getColumn(6).hidden = true;

  const headerRow = sheet.getRow(1);
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF4472C4" },
  };
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };

  for (const field of fields) {
    const row = sheet.addRow({
      name: field.name,
      label: field.label,
      description: field.description,
      type: field.fieldType,
      value: "",
      fieldId: field.id,
    });

    const valueCell = row.getCell(5);
    addValidation(valueCell, field.fieldType);
  }

  const lastRow = sheet.rowCount;
  for (let r = 1; r <= lastRow; r++) {
    for (let c = 1; c <= 5; c++) {
      const cell = sheet.getRow(r).getCell(c);
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    }
  }

  for (let r = 2; r <= lastRow; r++) {
    sheet.getRow(r).getCell(5).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFFF2CC" },
    };
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

function addValidation(cell: ExcelJS.Cell, fieldType: string): void {
  switch (fieldType) {
    case "pan":
      cell.dataValidation = {
        type: "custom",
        formulae: ['AND(LEN(E2)=10,EXACT(UPPER(E2),E2))'],
        showErrorMessage: true,
        errorTitle: "Invalid PAN",
        error: "PAN must be 10 characters: 5 letters, 4 digits, 1 letter",
      };
      break;
    case "aadhaar":
      cell.dataValidation = {
        type: "textLength",
        operator: "equal",
        formulae: [12],
        showErrorMessage: true,
        errorTitle: "Invalid Aadhaar",
        error: "Aadhaar number must be exactly 12 digits",
      };
      break;
    case "phone":
      cell.dataValidation = {
        type: "textLength",
        operator: "equal",
        formulae: [10],
        showErrorMessage: true,
        errorTitle: "Invalid Phone",
        error: "Phone number must be exactly 10 digits",
      };
      break;
    case "date":
      cell.dataValidation = {
        type: "date",
        formulae: [new Date(1900, 0, 1)],
        showErrorMessage: true,
        errorTitle: "Invalid Date",
        error: "Please enter a valid date",
      };
      break;
    case "email":
      cell.dataValidation = {
        type: "custom",
        formulae: ['ISNUMBER(FIND("@",E2))'],
        showErrorMessage: true,
        errorTitle: "Invalid Email",
        error: "Please enter a valid email address",
      };
      break;
  }
}

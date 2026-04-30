import { PdfFieldToFill } from "@/lib/fillers/pdf-filler";

describe("PdfFieldToFill interface", () => {
  it("accepts fields with real PDF coordinates", () => {
    const field: PdfFieldToFill = {
      name: "PURCHASER_NAME",
      value: "John Doe",
      page: 1,
      x: 200,
      y: 500,
      width: 150,
      height: 12,
      pageHeight: 792,
      pageWidth: 612,
    };
    expect(field.x).toBe(200);
    expect(field.y).toBe(500);
    expect(field.width).toBe(150);
    expect(field.height).toBe(12);
  });
});

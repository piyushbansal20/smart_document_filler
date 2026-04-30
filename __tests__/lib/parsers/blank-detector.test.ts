import { detectBlanks } from "@/lib/parsers/blank-detector";

describe("detectBlanks", () => {
  it("detects underscore blanks", () => {
    const text = "Name: ____________\nAge: ____";
    const results = detectBlanks(text);
    expect(results).toHaveLength(2);
    expect(results[0].context).toContain("Name:");
    expect(results[1].context).toContain("Age:");
  });

  it("detects dot leader blanks", () => {
    const text = "Date of Birth: ..........";
    const results = detectBlanks(text);
    expect(results).toHaveLength(1);
    expect(results[0].context).toContain("Date of Birth");
  });

  it("detects empty bracket blanks", () => {
    const text = "Gender: [    ]";
    const results = detectBlanks(text);
    expect(results).toHaveLength(1);
  });

  it("returns empty array for text without blanks", () => {
    const text = "This is a complete sentence with no blanks.";
    const results = detectBlanks(text);
    expect(results).toHaveLength(0);
  });

  it("includes page number when provided", () => {
    const text = "Name: ________";
    const results = detectBlanks(text, 3);
    expect(results[0].page).toBe(3);
  });
});

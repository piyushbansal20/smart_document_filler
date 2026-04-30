import { replaceBlankPatterns } from "@/lib/fillers/docx-filler";

describe("replaceBlankPatterns", () => {
  it("replaces underscore blanks with tags", () => {
    const text = "Name: ____________ Age: ____";
    const fields = [
      { pattern: "____________", tag: "{{PURCHASER_NAME}}" },
      { pattern: "____", tag: "{{AGE}}" },
    ];
    const result = replaceBlankPatterns(text, fields);
    expect(result).toBe("Name: {{PURCHASER_NAME}} Age: {{AGE}}");
  });

  it("replaces dot blanks with tags", () => {
    const text = "Date: ..........";
    const fields = [{ pattern: "..........", tag: "{{DATE}}" }];
    const result = replaceBlankPatterns(text, fields);
    expect(result).toBe("Date: {{DATE}}");
  });

  it("handles text with no matching patterns", () => {
    const text = "No blanks here";
    const result = replaceBlankPatterns(text, []);
    expect(result).toBe("No blanks here");
  });
});

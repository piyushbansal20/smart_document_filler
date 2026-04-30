import { buildFieldPrompt, parseFieldResponse } from "@/lib/ai/field-detector";
import { BlankMatch } from "@/lib/parsers/blank-detector";

describe("buildFieldPrompt", () => {
  it("includes blanks with context in prompt", () => {
    const blanks: BlankMatch[] = [
      {
        pattern: "________",
        context: "Name: ________",
        offset: 6,
        page: 1,
        label: "Name",
      },
    ];
    const prompt = buildFieldPrompt(blanks, "legal deed");
    expect(prompt).toContain("Name: ________");
    expect(prompt).toContain("legal deed");
  });
});

describe("parseFieldResponse", () => {
  it("parses valid JSON array from Claude response", () => {
    const response = `Here are the fields:\n\`\`\`json\n[\n  {\n    "pattern": "________",\n    "name": "PURCHASER_NAME",\n    "label": "Purchaser Name",\n    "description": "Full legal name of the purchaser",\n    "fieldType": "text"\n  }\n]\n\`\`\``;
    const fields = parseFieldResponse(response);
    expect(fields).toHaveLength(1);
    expect(fields[0].name).toBe("PURCHASER_NAME");
    expect(fields[0].fieldType).toBe("text");
  });

  it("handles response with just JSON (no markdown)", () => {
    const response = `[{"pattern":"___","name":"DATE","label":"Date","description":"Date","fieldType":"date"}]`;
    const fields = parseFieldResponse(response);
    expect(fields).toHaveLength(1);
    expect(fields[0].name).toBe("DATE");
  });

  it("returns empty array for unparseable response", () => {
    const fields = parseFieldResponse("I couldn't detect any fields.");
    expect(fields).toHaveLength(0);
  });
});

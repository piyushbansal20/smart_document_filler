import Anthropic from "@anthropic-ai/sdk";
import { BlankMatch } from "@/lib/parsers/blank-detector";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface DetectedField {
  pattern: string;
  name: string;
  label: string;
  description: string;
  fieldType: string;
}

export function buildFieldPrompt(
  blanks: BlankMatch[],
  documentContext: string
): string {
  const blankDescriptions = blanks
    .map(
      (b, i) =>
        `Blank ${i + 1} (page ${b.page}):\n  Context: "${b.context}"\n  Label hint: "${b.label}"`
    )
    .join("\n\n");

  return `You are analyzing a ${documentContext} document to detect fillable fields.

Below are blank/empty fields detected in the document. For each blank, provide:
- name: A SCREAMING_SNAKE_CASE machine name (e.g., PURCHASER_NAME, FATHER_NAME, PROPERTY_ADDRESS)
- label: A human-readable label
- description: A brief description of what should be filled in
- fieldType: One of: text, date, pan, aadhaar, phone, email, number

Detected blanks:

${blankDescriptions}

Respond with ONLY a JSON array. No explanation. Example format:
[
  {
    "pattern": "________",
    "name": "PURCHASER_NAME",
    "label": "Purchaser Name",
    "description": "Full legal name of the purchaser",
    "fieldType": "text"
  }
]`;
}

export function parseFieldResponse(response: string): DetectedField[] {
  try {
    const codeBlockMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonStr = codeBlockMatch ? codeBlockMatch[1].trim() : response.trim();

    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) return [];

    return parsed.map((item: Record<string, unknown>) => ({
      pattern: String(item.pattern || ""),
      name: String(item.name || "UNKNOWN_FIELD"),
      label: String(item.label || "Unknown"),
      description: String(item.description || ""),
      fieldType: String(item.fieldType || "text"),
    }));
  } catch {
    return [];
  }
}

export async function detectFields(
  blanks: BlankMatch[],
  documentContext: string = "document"
): Promise<DetectedField[]> {
  if (blanks.length === 0) return [];

  const chunkSize = 20;
  const allFields: DetectedField[] = [];

  for (let i = 0; i < blanks.length; i += chunkSize) {
    const chunk = blanks.slice(i, i + chunkSize);
    const prompt = buildFieldPrompt(chunk, documentContext);

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    });

    const textContent = message.content.find((c) => c.type === "text");
    if (textContent && textContent.type === "text") {
      const fields = parseFieldResponse(textContent.text);
      allFields.push(...fields);
    }
  }

  const seen = new Set<string>();
  return allFields.filter((f) => {
    if (seen.has(f.name)) return false;
    seen.add(f.name);
    return true;
  });
}

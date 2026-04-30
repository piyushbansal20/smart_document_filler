export interface BlankMatch {
  pattern: string;
  context: string;
  offset: number;
  page: number;
  label: string;
}

const BLANK_PATTERNS = [
  /_{3,}/g,
  /\.{4,}/g,
  /\[\s{2,}\]/g,
  /\(\s{3,}\)/g,
  /:\s{6,}(?=\n|$)/g,
];

export function detectBlanks(text: string, page: number = 0): BlankMatch[] {
  const matches: BlankMatch[] = [];
  const seen = new Set<number>();

  for (const pattern of BLANK_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const offset = match.index;

      const isDuplicate = Array.from(seen).some(
        (existing) => Math.abs(existing - offset) < 5
      );
      if (isDuplicate) continue;
      seen.add(offset);

      const contextStart = Math.max(0, offset - 50);
      const contextEnd = Math.min(text.length, offset + match[0].length + 50);
      const context = text.slice(contextStart, contextEnd).trim();
      const label = extractLabel(text, offset);

      matches.push({
        pattern: match[0],
        context,
        offset,
        page,
        label,
      });
    }
  }

  return matches.sort((a, b) => a.offset - b.offset);
}

function extractLabel(text: string, blankOffset: number): string {
  const before = text.slice(Math.max(0, blankOffset - 60), blankOffset);
  const labelMatch = before.match(
    /([A-Z][A-Za-z\s'/.()-]{1,40}?)\s*[:]\s*$/
  );
  if (labelMatch) return labelMatch[1].trim();

  const phraseMatch = before.match(
    /([A-Z][A-Za-z\s'/.()-]{1,30}?)\s*$/
  );
  if (phraseMatch) return phraseMatch[1].trim();

  return "";
}

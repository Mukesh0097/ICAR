/** Small readers for the Markdown of a topic's notes. */

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const plain = (s: string) => s.replace(/\*\*|\*|`/g, "").trim();

export function headings(md: string) {
  return [...md.matchAll(/^(#{2,3}) +(.+)$/gm)].map((m) => ({ level: m[1].length, text: plain(m[2]), id: slug(plain(m[2])) }));
}

/** Sentences and table rows that contain a highlighted term: the material for important points and flashcards. */
export function keyPoints(md: string) {
  const points: { term: string; text: string }[] = [];
  const seen = new Set<string>();
  for (const line of md.split("\n")) {
    if (/^(#|\s*\|)/.test(line)) continue;
    for (const sentence of line.split(/(?<=\.)\s+(?=[A-Z*])/)) {
      const term = /\*\*(.+?)\*\*/.exec(sentence)?.[1];
      const text = plain(sentence.replace(/^\s*(?:[-*]|\d+\.) +/, ""));
      if (!term || text.length <= plain(term).length + 8 || seen.has(text)) continue;
      seen.add(text);
      points.push({ term: plain(term), text });
    }
  }
  return points;
}

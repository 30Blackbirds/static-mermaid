const NAMED: Record<string, string> = { quot: '"', amp: '&', lt: '<', gt: '>', apos: "'", nbsp: '\u00A0' };

function entity(whole: string, name: string): string {
  if (name in NAMED) return NAMED[name];
  const code = Number(name.replace(/^#/, ''));
  return code >= 32 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
}

/** The text of a label: without its quotes and simple formatting, and with real line breaks */
export function cleanLabel(raw: string): string {
  return raw
    .trim()
    .replace(/^"([^"]*)"$/, '$1')
    .replace(/^`([^`]*)`$/, '$1')
    .replace(/<br\s*\/?>|\\n/gi, '\n')
    .replace(/<\/?(?:b|i|u|em|strong|small|code|span)(?:\s[^<>]*)?>/gi, '')
    // Mermaid writes `#quot;` and `#35;`, and HTML `&quot;` and `&#35;`
    .replace(/&(#?\w+);|#(\w+);/g, (whole, html?: string, mermaid?: string) => entity(whole, (html ?? mermaid)!))
    .split('\n').map((line) => line.trim()).join('\n');
}

/** A label for a place with room for one line only */
export function cleanLine(raw: string): string {
  return cleanLabel(raw).replace(/\s*\n\s*/g, ' ');
}

export type DiagramType = 'flowchart' | 'sequence' | 'classDiagram';

export const FLOWCHART_HEADER = /^(?:graph|flowchart)(?:\s+(TD|TB|BT|LR|RL))?\s*(?:;|$)/i;
export const SEQUENCE_HEADER = /^sequenceDiagram\s*;?$/i;
export const CLASS_HEADER = /^classDiagram(?:-v2)?\s*;?$/i;

/** Frontmatter holds settings that are not used here. A title is content, so it is not skipped. */
const FRONTMATTER = /^\s*---[^\S\n]*\n(?![^]*?^title:[^]*?^---)[^]*?\n---[^\S\n]*(?:\n|$)/m;

/** The lines with something in them, without comments, `%%{init}%%` settings and frontmatter */
function linesOf(source: string): string[] {
  return source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(FRONTMATTER, '')
    .replace(/^\s*%%\{[^]*?\}%%/gm, '')
    .split('\n')
    .map((line) => line.replace(/^\s*%%.*$|\s%%[^"\]})|]*$/, '').trimEnd())
    .filter((line) => line.trim() !== '');
}

export function detectDiagramType(source: string): DiagramType | null {
  const firstLine = linesOf(source)[0]?.trim() ?? '';
  if (FLOWCHART_HEADER.test(firstLine)) return 'flowchart';
  if (SEQUENCE_HEADER.test(firstLine)) return 'sequence';
  if (CLASS_HEADER.test(firstLine)) return 'classDiagram';
  return null;
}

export class TokenStream {
  private lines: string[];
  private pos = 0;

  constructor(source: string) {
    this.lines = linesOf(source);
  }

  peek(): string | null {
    return this.pos < this.lines.length ? this.lines[this.pos] : null;
  }

  advance(): string {
    if (this.pos >= this.lines.length) throw new Error('Unexpected end of input');
    return this.lines[this.pos++];
  }

  match(pattern: RegExp): RegExpMatchArray | null {
    const line = this.peek();
    if (line === null) return null;
    const m = line.trim().match(pattern);
    if (m) this.pos++;
    return m;
  }

  expect(pattern: RegExp, errorMsg: string): RegExpMatchArray {
    const m = this.match(pattern);
    if (!m) throw new Error(`${errorMsg} at line ${this.pos + 1}: "${this.peek()}"`);
    return m;
  }

  isAtEnd(): boolean {
    return this.pos >= this.lines.length;
  }

  remaining(): string[] {
    return this.lines.slice(this.pos);
  }
}

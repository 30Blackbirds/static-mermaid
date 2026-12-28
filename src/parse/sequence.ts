import { cleanLabel, cleanLine } from './label.js';
import { SEQUENCE_HEADER, TokenStream } from './tokenizer.js';

// ── Types ───────────────────────────────────────────────────────────────────

export interface Participant {
  id: string;
  alias?: string;
  type: 'participant' | 'actor';
}

export type SequenceStatement = Message | Note | Block;

export interface Message {
  kind: 'message';
  from: string;
  to: string;
  text: string;
  /** Set with `autonumber` */
  number?: number;
  lineStyle: 'solid' | 'dotted';
  arrowHead: 'arrow' | 'cross' | 'open';
  activate?: boolean;
  deactivate?: boolean;
}

export interface Note {
  kind: 'note';
  position: 'left' | 'right' | 'over';
  participants: string[];
  text: string;
}

export interface Block {
  kind: 'block';
  type: 'loop' | 'alt' | 'opt' | 'par' | 'critical' | 'break' | 'rect';
  label: string;
  branches: BlockBranch[];
}

export interface BlockBranch {
  label: string;
  statements: SequenceStatement[];
}

export interface SequenceAST {
  participants: Participant[];
  /** The number of the next message, while `autonumber` is on */
  nextNumber?: number;
  statements: SequenceStatement[];
  /** What the parser did not understand. The diagram lacks something when there is any. */
  skipped: string[];
}

// ── Parser ──────────────────────────────────────────────────────────────────

const ARROW_PATTERNS: [string, Message['lineStyle'], Message['arrowHead']][] = [
  ['-->>', 'dotted', 'arrow'],
  ['->>',  'solid',  'arrow'],
  ['-->',  'dotted', 'open'],
  ['->',   'solid',  'open'],
  ['--x',  'dotted', 'cross'],
  ['-x',   'solid',  'cross'],
  ['--)',  'dotted', 'open'],
  ['-)',   'solid',  'open'],
];

export function parseSequence(source: string): SequenceAST {
  const stream = new TokenStream(source);
  stream.expect(SEQUENCE_HEADER, 'Expected "sequenceDiagram"');

  const ast: SequenceAST = { participants: [], statements: [], skipped: [] };
  const known = new Set<string>();

  ast.statements = parseStatements(stream, ast, known, false);
  return ast;
}

// ── Internals ───────────────────────────────────────────────────────────────

function parseStatements(
  stream: TokenStream,
  ast: SequenceAST,
  known: Set<string>,
  insideBlock: boolean,
): SequenceStatement[] {
  const statements: SequenceStatement[] = [];

  while (!stream.isAtEnd()) {
    const line = stream.peek()!.trim();

    if (insideBlock && /^end\s*$/i.test(line)) break;
    if (insideBlock && /^(else|and|option)(?:\s|$)/i.test(line)) break;

    // participant / actor
    const pMatch = line.match(/^(participant|actor)\s+(.+?)(?:\s+as\s+(.+))?$/i);
    if (pMatch) {
      stream.advance();
      const p: Participant = {
        id: pMatch[2],
        alias: pMatch[3] && cleanLine(pMatch[3]),
        type: pMatch[1].toLowerCase() as 'participant' | 'actor',
      };
      if (!known.has(p.id)) { ast.participants.push(p); known.add(p.id); }
      continue;
    }

    // note
    const noteMatch = line.match(/^Note\s+(right of|left of|over)\s+(.+?):\s*(.+)$/i);
    if (noteMatch) {
      stream.advance();
      const position = noteMatch[1].toLowerCase().startsWith('right') ? 'right'
        : noteMatch[1].toLowerCase().startsWith('left') ? 'left' : 'over';
      const participants = noteMatch[2].split(',').map((s) => s.trim());
      participants.forEach((id) => ensure(id, ast, known));
      statements.push({ kind: 'note', position, participants, text: cleanLabel(noteMatch[3]) });
      continue;
    }

    if (/^autonumber$/i.test(line)) {
      stream.advance();
      ast.nextNumber = 1;
      continue;
    }

    // activation is not drawn, and the accessible texts are not shown
    if (/^(activate|deactivate)\s+\S+$|^acc(Title|Descr)\s*:/i.test(line)) {
      stream.advance();
      continue;
    }

    // block (loop, alt, opt, par, critical, break, rect)
    const blockMatch = line.match(/^(loop|alt|opt|par|critical|break|rect)(?:\s+(.*))?$/i);
    if (blockMatch) {
      stream.advance();
      statements.push(parseBlock(blockMatch[1].toLowerCase() as Block['type'], cleanLine(blockMatch[2] ?? ''), stream, ast, known));
      continue;
    }

    // message: A->>B: text
    const msg = tryParseMessage(line);
    if (msg) {
      stream.advance();
      ensure(msg.from, ast, known);
      ensure(msg.to, ast, known);
      if (ast.nextNumber) msg.number = ast.nextNumber++;
      statements.push(msg);
      continue;
    }

    ast.skipped.push(line);
    stream.advance();
  }

  return statements;
}

function tryParseMessage(line: string): Message | null {
  const colon = line.indexOf(':');
  const pair = colon === -1 ? line : line.slice(0, colon);
  const text = colon === -1 ? '' : cleanLine(line.slice(colon + 1));

  for (const [arrow, lineStyle, arrowHead] of ARROW_PATTERNS) {
    const at = pair.indexOf(arrow);
    if (at === -1) continue;

    const from = pair.slice(0, at).trim();
    let to = pair.slice(at + arrow.length).trim();
    // `->>+B` in Mermaid. `->>B+` has worked here from the start.
    const activation = /^[+-]|[+-]$/.exec(to)?.[0];
    if (activation) to = to.replace(/^[+-]\s*|\s*[+-]$/, '');
    // Arrows with two heads and the like
    if (!from || !to || /[<>|\\]/.test(from + to)) return null;

    return {
      kind: 'message', from, to, text, lineStyle, arrowHead,
      activate: activation === '+' || undefined, deactivate: activation === '-' || undefined,
    };
  }
  return null;
}

function parseBlock(
  type: Block['type'], label: string,
  stream: TokenStream, ast: SequenceAST, known: Set<string>,
): Block {
  const branches: BlockBranch[] = [];
  branches.push({ label, statements: parseStatements(stream, ast, known, true) });

  while (!stream.isAtEnd()) {
    const line = stream.peek()!.trim();
    const cont = line.match(/^(else|and|option)(?:\s+(.*))?$/i);
    if (cont) {
      stream.advance();
      branches.push({ label: cleanLine(cont[2] ?? ''), statements: parseStatements(stream, ast, known, true) });
    } else if (/^end\s*$/i.test(line)) {
      stream.advance();
      return { kind: 'block', type, label, branches };
    } else break;
  }

  ast.skipped.push(`${type} ${label}`.trim() + ' (without an end)');
  return { kind: 'block', type, label, branches };
}

function ensure(id: string, ast: SequenceAST, known: Set<string>): void {
  if (!known.has(id)) { ast.participants.push({ id, type: 'participant' }); known.add(id); }
}

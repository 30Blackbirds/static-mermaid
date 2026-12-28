import { cleanLabel } from './label.js';
import { FLOWCHART_HEADER, TokenStream } from './tokenizer.js';
import type { Direction } from './types.js';

// ── Types ───────────────────────────────────────────────────────────────────

export type { Direction } from './types.js';

export type NodeShape =
  | 'rect' | 'round' | 'circle' | 'diamond' | 'hexagon'
  | 'stadium' | 'subroutine' | 'cylinder' | 'doubleCircle'
  | 'asymmetric' | 'parallelogram' | 'parallelogramAlt'
  | 'trapezoid' | 'trapezoidAlt';

export type EdgeLineStyle = 'solid' | 'dotted' | 'thick' | 'invisible';
export type ArrowType = 'arrow' | 'open' | 'circle' | 'cross' | 'none';

export interface FlowchartNode {
  id: string;
  label: string;
  shape: NodeShape;
}

export interface FlowchartEdge {
  source: string;
  target: string;
  label?: string;
  lineStyle: EdgeLineStyle;
  arrowType: ArrowType;
  /** The head at the source, for edges such as `<-->` */
  startArrow?: ArrowType;
  minLength: number;
}

export interface Subgraph {
  id: string;
  title?: string;
  nodeIds: string[];
}

export interface FlowchartAST {
  direction: Direction;
  nodes: Map<string, FlowchartNode>;
  edges: FlowchartEdge[];
  /** Inner subgraphs come before the ones they are in */
  subgraphs: Subgraph[];
  /** What the parser did not understand. The diagram lacks something when there is any. */
  skipped: string[];
}

// ── Parser ──────────────────────────────────────────────────────────────────

export function parseFlowchart(source: string): FlowchartAST {
  const stream = new TokenStream(source);
  const first = stream.peek()?.trim() ?? '';
  const header = stream.expect(FLOWCHART_HEADER, 'Expected flowchart header (e.g. "graph TD")');

  const ast: FlowchartAST = {
    direction: (header[1]?.toUpperCase() ?? 'TB') as Direction,
    nodes: new Map(),
    edges: [],
    subgraphs: [],
    skipped: [],
  };
  const open: Subgraph[] = [];

  const close = () => {
    const subgraph = open.pop();
    if (!subgraph) return false;
    ast.subgraphs.push(subgraph);
    open[open.length - 1]?.nodeIds.push(subgraph.id);
    return true;
  };

  const parseStatement = (statement: string): boolean => {
    const subgraph = statement.match(/^subgraph(?:\s+(.+))?$/);
    if (subgraph) {
      open.push({ ...subgraphName(subgraph[1] ?? '', ast.subgraphs.length + open.length), nodeIds: [] });
      return true;
    }
    if (/^end$/i.test(statement)) return close();
    // These change how a diagram looks, not what it says
    if (/^(?:direction|classDef|class|style|linkStyle|click)\s|^acc(?:Title|Descr)\s*:/i.test(statement)) return true;
    return parseNodeChain(statement, ast, open);
  };

  for (const line of [first.slice(header[0].length), ...stream.remaining()]) {
    for (const statement of splitStatements(line)) {
      if (!parseStatement(statement)) ast.skipped.push(statement);
    }
  }
  while (open.length > 0) {
    ast.skipped.push(`subgraph ${open[open.length - 1].title} (without an end)`);
    close();
  }
  skipEdgesToSubgraphs(ast);
  return ast;
}

// ── Internals ───────────────────────────────────────────────────────────────

/** The statements in a line. A `;` ends one, unless it is inside a label. */
function splitStatements(line: string): string[] {
  const statements: string[] = [];
  let start = 0, depth = 0, quoted = false, label = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') quoted = !quoted;
    else if (quoted) continue;
    else if (char === '|') label = !label;
    else if ('[({'.includes(char)) depth++;
    else if ('])}'.includes(char)) depth = Math.max(depth - 1, 0);
    else if (char === ';' && depth === 0 && !label) { statements.push(line.slice(start, i)); start = i + 1; }
  }
  statements.push(line.slice(start));
  return statements.map((statement) => statement.trim()).filter(Boolean);
}

/** `id[Title]`, or a title that is also the id */
function subgraphName(text: string, index: number): { id: string; title?: string } {
  const named = text.match(/^([^\s["]+)\s*\[(.+)\]$/);
  if (named) return { id: named[1], title: cleanLabel(named[2]) };
  const title = cleanLabel(text);
  return title ? { id: title, title } : { id: `subgraph-${index}` };
}

/** Edges to a whole subgraph cannot be drawn */
function skipEdgesToSubgraphs(ast: FlowchartAST): void {
  for (const { id, title, nodeIds } of ast.subgraphs) {
    if (ast.nodes.delete(id)) ast.skipped.push(`${id} (used as a node and a subgraph)`);
    if (nodeIds.length === 0) ast.skipped.push(`subgraph ${title ?? id} (without nodes)`);
  }
}

const BRACKETS: [string, string, NodeShape][] = [
  ['(((', ')))', 'doubleCircle'],
  ['((', '))', 'circle'],
  ['([', '])', 'stadium'],
  ['[[', ']]', 'subroutine'],
  ['[(', ')]', 'cylinder'],
  ['{{', '}}', 'hexagon'],
  ['>', ']', 'asymmetric'],
  ['[/', '/]', 'parallelogram'],
  ['[\\', '\\]', 'parallelogramAlt'],
  ['[/', '\\]', 'trapezoid'],
  ['[\\', '/]', 'trapezoidAlt'],
  ['{', '}', 'diamond'],
  ['(', ')', 'round'],
  ['[', ']', 'rect'],
];

const escapeRegExp = (text: string) => text.replace(/[\\[\](){}/|]/g, '\\$&');

/** A label in quotes can have brackets in it, so those are tried first */
const SHAPE_PATTERNS: [RegExp, NodeShape][] = [String.raw`\s*("[^"]*")\s*`, '(.+?)'].flatMap((content) =>
  BRACKETS.map(([start, end, shape]): [RegExp, NodeShape] =>
    [new RegExp(escapeRegExp(start) + content + escapeRegExp(end), 'y'), shape]));

/** Letters in any language. A `-` or `.` is part of the name, unless an edge starts there. */
const NODE_ID = /(?:[\p{L}\p{M}\p{N}_]|[-.](?![-.>]))+/uy;
const NODE_CLASS = /:::[\w-]+/y;

/** `-->`, `---`, `==>`, `-.->`, with a head at any end */
const EDGE = /([<xo])?(?:(-{2,})|(={2,})|-(\.+)-)([>xo])?/y;
const INVISIBLE_EDGE = /~{3,}/y;
const EDGE_LABEL = /\|([^|]*)\|/y;

/** `-- text -->`, `== text ==>` and `-. text .->` */
const TEXT_EDGES: { start: RegExp; end: RegExp }[] = [
  { start: /([<xo])?--/y, end: /-{2,}[>xo]|-{3,}/g },
  { start: /([<xo])?==/y, end: /={2,}[>xo]|={3,}/g },
  { start: /([<xo])?-\./y, end: /\.+-[>xo]?/g },
];

const HEADS: Record<string, ArrowType> = { '<': 'arrow', '>': 'arrow', o: 'circle', x: 'cross' };

type EdgeStyle = Omit<FlowchartEdge, 'source' | 'target'>;

/** Reads `A & B --> C --> D`. Returns whether all of it was understood. */
function parseNodeChain(line: string, ast: FlowchartAST, open: Subgraph[]): boolean {
  let pos = 0;

  function take(pattern: RegExp): RegExpExecArray | null {
    pattern.lastIndex = pos;
    const match = pattern.exec(line);
    if (match) pos = pattern.lastIndex;
    return match;
  }

  function skip() { while (pos < line.length && /\s/.test(line[pos])) pos++; }

  function parseNode(): string | null {
    skip();
    const id = take(NODE_ID)?.[0];
    if (!id) return null;
    const afterId = pos;
    skip();

    let label: string | undefined, shape: NodeShape = 'rect';
    for (const [pattern, name] of SHAPE_PATTERNS) {
      const match = take(pattern);
      if (match) { label = cleanLabel(match[1]); shape = name; break; }
    }
    if (label === undefined) pos = afterId;
    take(NODE_CLASS);

    ensureNode(id, label, shape, ast);
    trackInSubgraph(id, open);
    return id;
  }

  /** `A & B` */
  function parseNodes(): string[] {
    const ids: string[] = [];
    do {
      const id = parseNode();
      if (!id) return [];
      ids.push(id);
      skip();
    } while (line[pos] === '&' && ++pos);
    return ids;
  }

  function toEdge([, start, solid, thick, dots, end]: RegExpExecArray, label?: string): EdgeStyle | null {
    const dashes = solid ?? thick;
    // Without a head, `--` is the start of an edge with text on it
    if (dashes?.length === 2 && !end) return null;
    return {
      label: label || undefined,
      lineStyle: solid ? 'solid' : thick ? 'thick' : 'dotted',
      arrowType: end ? HEADS[end] : 'none',
      ...(start && { startArrow: HEADS[start] }),
      minLength: dashes ? dashes.length - (end ? 1 : 2) : dots.length,
    };
  }

  function parseEdge(): EdgeStyle | null {
    skip();
    if (take(INVISIBLE_EDGE)) return { lineStyle: 'invisible', arrowType: 'none', minLength: 1 };

    const start = pos;
    const plain = take(EDGE);
    const edge = plain && toEdge(plain);
    if (edge) {
      skip();
      const label = take(EDGE_LABEL);
      return label ? { ...edge, label: cleanLabel(label[1]) || undefined } : edge;
    }

    for (const { start: opening, end: closing } of TEXT_EDGES) {
      pos = start;
      const head = take(opening);
      if (!head) continue;
      closing.lastIndex = pos;
      const end = closing.exec(line);
      if (!end) continue;
      const text = cleanLabel(line.slice(pos, end.index));
      // The end is written as a whole edge, apart from the dotted one
      EDGE.lastIndex = 0;
      const whole = EDGE.exec((head[1] ?? '') + (end[0].startsWith('.') ? '-' : '') + end[0]);
      pos = closing.lastIndex;
      return whole && toEdge(whole, text);
    }
    return null;
  }

  let sources = parseNodes();
  if (sources.length === 0) return false;
  for (skip(); pos < line.length; skip()) {
    const edge = parseEdge();
    const targets = edge ? parseNodes() : [];
    if (!edge || targets.length === 0) return false;
    for (const source of sources) for (const target of targets) ast.edges.push({ source, target, ...edge });
    sources = targets;
  }
  return true;
}

function ensureNode(id: string, label: string | undefined, shape: NodeShape, ast: FlowchartAST): void {
  const existing = ast.nodes.get(id);
  if (!existing) ast.nodes.set(id, { id, label: label ?? id, shape });
  else if (label !== undefined) Object.assign(existing, { label, shape });
}

function trackInSubgraph(id: string, open: Subgraph[]): void {
  const current = open[open.length - 1];
  if (current && !current.nodeIds.includes(id)) current.nodeIds.push(id);
}

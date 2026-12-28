import { cleanLine } from './label.js';
import { CLASS_HEADER, TokenStream } from './tokenizer.js';
import type { Direction } from './types.js';

// ── Types ───────────────────────────────────────────────────────────────────

export type Visibility = 'public' | 'private' | 'protected' | 'internal' | null;

export interface ClassMember {
  name: string;
  visibility: Visibility;
  type?: string;
  isMethod: boolean;
  isStatic: boolean;
  isAbstract: boolean;
  parameters?: string;
  returnType?: string;
  raw: string;
}

export interface ClassDef {
  id: string;
  label?: string;
  generic?: string;
  annotation?: string;
  members: ClassMember[];
  namespace?: string;
}

export type RelationshipType =
  | 'inheritance' | 'composition' | 'aggregation' | 'association'
  | 'dependency' | 'realization' | 'link_solid' | 'link_dashed';

export interface ClassRelationship {
  from: string;
  to: string;
  type: RelationshipType;
  /** The end that has the arrowhead, if any */
  head?: 'from' | 'to';
  label?: string;
  fromCardinality?: string;
  toCardinality?: string;
}

export interface NamespaceDef {
  id: string;
  classIds: string[];
}

export type { Direction } from './types.js';

/** The name shown at the top of a class */
export function classTitle({ id, label, generic }: ClassDef): string {
  return label ?? (generic ? `${id}~${generic}~` : id);
}

export interface ClassDiagramAST {
  classes: Map<string, ClassDef>;
  relationships: ClassRelationship[];
  namespaces: NamespaceDef[];
  direction?: Direction;
  /** What the parser did not understand. The diagram lacks something when there is any. */
  skipped: string[];
}

// ── Parser ──────────────────────────────────────────────────────────────────

/** `Song`, `Song-List` or `Set~Song~` */
const NAME = String.raw`([\p{L}\p{N}_](?:[\p{L}\p{M}\p{N}_]|[-.](?![-.]))*)(?:~(.+?)~)?`;

const CLASS = new RegExp(
  String.raw`^class\s+${NAME}\s*(?:\["([^"]*)"\])?(?::::[\w-]+)?\s*(?:(\{)\s*(\})?|:\s*(.+))?$`, 'u');
const ANNOTATION = new RegExp(String.raw`^<<(.+?)>>\s+${NAME}$`, 'u');
const MEMBER = new RegExp(String.raw`^${NAME}\s*:\s*(.+)$`, 'u');

/** `A "1" *-- "many" B : label`. An `o` is only a head when it is not the start of a name. */
const RELATIONSHIP = new RegExp(
  String.raw`^${NAME}\s*(?:"([^"]*)"\s*)?(<\||[*o<])?(--|\.\.)(\|>|[*>]|o(?![\p{L}\p{N}_]))?\s*(?:"([^"]*)"\s*)?${NAME}\s*(?::\s*(.+))?$`, 'u');

function relationshipType(head: string | undefined, dashed: boolean): RelationshipType {
  if (!head) return dashed ? 'link_dashed' : 'link_solid';
  if (head.includes('|')) return dashed ? 'realization' : 'inheritance';
  if (head === '*') return 'composition';
  if (head === 'o') return 'aggregation';
  return dashed ? 'dependency' : 'association';
}

export function parseClassDiagram(source: string): ClassDiagramAST {
  const stream = new TokenStream(source);
  stream.expect(CLASS_HEADER, 'Expected "classDiagram"');

  const ast: ClassDiagramAST = { classes: new Map(), relationships: [], namespaces: [], skipped: [] };
  parseStatements(stream, ast);
  return ast;
}

// ── Internals ───────────────────────────────────────────────────────────────

/** Reads to the end, or to the `}` of the namespace */
function parseStatements(stream: TokenStream, ast: ClassDiagramAST, namespace?: NamespaceDef): void {
  while (!stream.isAtEnd()) {
    const line = stream.advance().trim();
    if (namespace && line === '}') return;

    const dirMatch = line.match(/^direction\s+(TD|TB|BT|LR|RL)$/i);
    if (dirMatch) { ast.direction = dirMatch[1].toUpperCase() as Direction; continue; }

    const nsMatch = line.match(/^namespace\s+(\S+?)\s*\{$/);
    if (nsMatch && !namespace) {
      const inner: NamespaceDef = { id: nsMatch[1], classIds: [] };
      ast.namespaces.push(inner);
      parseStatements(stream, ast, inner);
      continue;
    }

    const classMatch = line.match(CLASS);
    if (classMatch) {
      const [, id, generic, quotedLabel, bodyStart, bodyEnd, label] = classMatch;
      const cls = ensure(id, ast, generic);
      if (quotedLabel ?? label) cls.label = cleanLine(quotedLabel ?? label);
      if (namespace && !cls.namespace) { cls.namespace = namespace.id; namespace.classIds.push(id); }
      if (bodyStart && !bodyEnd && !parseClassBody(cls, stream)) ast.skipped.push(`class ${id} (without an end)`);
      continue;
    }

    // annotation: <<Interface>> ClassName
    const annMatch = line.match(ANNOTATION);
    if (annMatch) { ensure(annMatch[2], ast, annMatch[3]).annotation = annMatch[1]; continue; }

    if (parseRelationship(line, ast)) continue;

    // member via colon syntax: ClassName : +method()
    const memberMatch = line.match(MEMBER);
    if (memberMatch && !/^acc(Title|Descr)$/.test(memberMatch[1])) {
      ensure(memberMatch[1], ast, memberMatch[2]).members.push(parseMember(memberMatch[3]));
      continue;
    }

    // These change how a diagram looks, not what it says
    if (/^(?:style|classDef|cssClass|click|link|callback)\s|^acc(?:Title|Descr)\s*:/.test(line)) continue;

    ast.skipped.push(line);
  }
  if (namespace) ast.skipped.push(`namespace ${namespace.id} (without an end)`);
}

function parseRelationship(line: string, ast: ClassDiagramAST): boolean {
  const match = line.match(RELATIONSHIP);
  if (!match) return false;
  const [, from, fromGeneric, fromCardinality, left, middle, right, toCardinality, to, toGeneric, label] = match;
  // One end has the head. Two are not drawn.
  if (left && right) return false;

  ensure(from, ast, fromGeneric);
  ensure(to, ast, toGeneric);
  ast.relationships.push({
    from, to,
    type: relationshipType(left ?? right, middle === '..'),
    head: left ? 'from' : right ? 'to' : undefined,
    label: label && cleanLine(label),
    fromCardinality, toCardinality,
  });
  return true;
}

/** Reads to the `}`. Returns whether there was one. */
function parseClassBody(cls: ClassDef, stream: TokenStream): boolean {
  while (!stream.isAtEnd()) {
    const line = stream.peek()!.trim();
    if (line === '}') { stream.advance(); return true; }
    stream.advance();
    if (!line) continue;

    const annMatch = line.match(/^<<(.+?)>>$/);
    if (annMatch) { cls.annotation = annMatch[1]; continue; }

    cls.members.push(parseMember(line));
  }
  return false;
}

function parseMember(raw: string): ClassMember {
  let s = raw.trim();
  let visibility: Visibility = null;
  let isStatic = false;
  let isAbstract = false;

  const visMap: Record<string, Visibility> = { '+': 'public', '-': 'private', '#': 'protected', '~': 'internal' };
  if (s[0] in visMap) { visibility = visMap[s[0]]; s = s.slice(1).trim(); }

  if (s.endsWith('$'))      { isStatic = true;   s = s.slice(0, -1).trim(); }
  else if (s.endsWith('*')) { isAbstract = true;  s = s.slice(0, -1).trim(); }

  const isMethod = s.includes('(');
  let name = s;
  let returnType: string | undefined;
  let parameters: string | undefined;

  if (isMethod) {
    const m = s.match(/^(.+?)\(([^)]*)\)(?:\s*(.+))?$/);
    if (m) { name = m[1].trim(); parameters = m[2].trim(); returnType = m[3]?.trim(); }
  } else {
    const m = s.match(/^(\S+)\s*:\s*(.+)$/);
    if (m) { name = m[1]; returnType = m[2].trim(); }
  }

  return { name, visibility, type: returnType, isMethod, isStatic, isAbstract, parameters, returnType, raw };
}

function ensure(id: string, ast: ClassDiagramAST, generic?: string): ClassDef {
  let cls = ast.classes.get(id);
  if (!cls) ast.classes.set(id, cls = { id, members: [] });
  if (generic) cls.generic = generic;
  return cls;
}

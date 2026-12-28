import { classTitle, type ClassDiagramAST } from './parse/class-diagram.js';
import type { FlowchartAST } from './parse/flowchart.js';
import type { SequenceAST, SequenceStatement } from './parse/sequence.js';

// What a diagram shows, in words, for those who cannot see it.
// Only the names in the diagram and arrows are used, so it fits a page in any language.

const oneLine = (text: string): string => text.replace(/\s*\n\s*/g, ' ');
const withText = (what: string, text?: string): string => (text ? `${what}: ${oneLine(text)}` : what);

export function describeFlowchart({ nodes, edges, subgraphs }: FlowchartAST): string {
  const name = (id: string) => oneLine(nodes.get(id)?.label || id);
  const visible = edges.filter((edge) => edge.lineStyle !== 'invisible');
  const connected = new Set(visible.flatMap(({ source, target }) => [source, target]));

  return [
    ...visible.map((edge) => {
      const arrow = edge.startArrow ? '↔' : edge.arrowType === 'none' ? '–' : '→';
      return withText(`${name(edge.source)} ${arrow} ${name(edge.target)}`, edge.label);
    }),
    ...[...nodes.keys()].filter((id) => !connected.has(id)).map(name),
    ...subgraphs.filter(({ title }) => title).map(({ title, nodeIds }) => `${oneLine(title!)} (${nodeIds.map(name).join(', ')})`),
  ].join('; ');
}

export function describeSequence({ participants, statements }: SequenceAST): string {
  const names = new Map(participants.map(({ id, alias }) => [id, oneLine(alias ?? id)]));
  const name = (id: string) => names.get(id) ?? id;

  const describe = (statement: SequenceStatement): string => {
    switch (statement.kind) {
      case 'message': {
        const number = statement.number ? `${statement.number}. ` : '';
        return number + withText(`${name(statement.from)} → ${name(statement.to)}`, statement.text);
      }
      case 'note': return withText(statement.participants.map(name).join(', '), statement.text);
      case 'block': return statement.branches
        .map(({ label, statements: inner }, i) => `${i === 0 ? `${statement.type} ` : ''}${oneLine(label)} (${inner.map(describe).join('; ')})`)
        .join(', ');
    }
  };

  return [[...names.values()].join(', '), ...statements.map(describe)].join('; ');
}

export function describeClassDiagram({ classes, relationships }: ClassDiagramAST): string {
  const name = (id: string) => {
    const cls = classes.get(id);
    return cls ? oneLine(classTitle(cls)) : id;
  };

  return [
    ...[...classes.values()].map(({ id, annotation, members }) => {
      const parts = [annotation && `«${annotation}»`, ...members.map(({ raw }) => raw)].filter(Boolean);
      return parts.length > 0 ? `${name(id)} (${parts.join(', ')})` : name(id);
    }),
    ...relationships.map((rel) => {
      const from = [name(rel.from), rel.fromCardinality].filter(Boolean).join(' ');
      const to = [name(rel.to), rel.toCardinality].filter(Boolean).join(' ');
      const type = rel.type.startsWith('link') ? '' : ` (${rel.type})`;
      const ends = rel.head === 'from' ? `${to} → ${from}` : `${from} ${rel.head ? '→' : '–'} ${to}`;
      return withText(ends + type, rel.label);
    }),
  ].join('; ');
}

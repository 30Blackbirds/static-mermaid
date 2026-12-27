import { describe, expect, it } from 'vitest';
import { render } from '../src/index';
import { layoutFlowchart } from '../src/layout/flowchart';
import { parseClassDiagram } from '../src/parse/class-diagram';
import { parseFlowchart } from '../src/parse/flowchart';
import { measureLabelSize } from '../src/render/measure';

const SOURCE = `
  A[Start] --> B{Ready to go?}
  B -->|Yes, all of it| C((Go))
  B -->|No, not at all yet| D([Wait])
  D -->|try again| B
  A -->|the long way round| E{{Encore}}
  C --> E
  D --> F[(Data)]
  F --> E`;

const DIRECTIONS = ['TD', 'BT', 'LR', 'RL'];
const layout = (direction: string) => layoutFlowchart(parseFlowchart(`flowchart ${direction}${SOURCE}`));

describe.each(DIRECTIONS)('edges in a flowchart that goes %s', (direction) => {
  const { nodes, edges, width, height } = layout(direction);
  const node = (id: string) => nodes.find((n) => n.id === id)!;
  const labels = edges.flatMap(({ labelAt, data }) => {
    const text = (data as { label?: string }).label;
    return text ? [{ text, ...labelAt!, ...measureLabelSize(text) }] : [];
  });

  it('end at the border of a node and not inside it', () => {
    for (const { source, target, points } of edges) {
      for (const [id, end] of [[source, points[0]], [target, points[points.length - 1]]] as const) {
        const box = node(id);
        const dx = Math.abs(end.x - box.x) / (box.width / 2);
        const dy = Math.abs(end.y - box.y) / (box.height / 2);
        const shape = (box.data as { shape: string }).shape;
        if (shape === 'circle') expect(Math.hypot(dx, dy)).toBeCloseTo(1, 1);
        else if (shape === 'diamond') expect(dx + dy).toBeCloseTo(1, 1);
        else if (shape === 'rect' || shape === 'cylinder') expect(Math.max(dx, dy)).toBeCloseTo(1, 1);
        else expect(Math.max(dx, dy)).toBeGreaterThan(0.7);
      }
    }
  });

  it('have labels that cover no node and no other label', () => {
    expect(labels).toHaveLength(4);
    const apart = (a: typeof labels[number], b: Omit<typeof labels[number], 'text'>) =>
      Math.abs(a.x - b.x) >= (a.width + b.width) / 2 || Math.abs(a.y - b.y) >= (a.height + b.height) / 2;
    for (const label of labels) {
      for (const other of [...nodes, ...labels.filter((l) => l !== label)]) {
        expect(apart(label, other), `${label.text} and ${'text' in other ? other.text : other.id}`).toBe(true);
      }
      expect(label.x - label.width / 2).toBeGreaterThanOrEqual(-1);
      expect(label.x + label.width / 2).toBeLessThanOrEqual(width + 1);
      expect(label.y + label.height / 2).toBeLessThanOrEqual(height + 1);
    }
  });
});

it('gives the background of a label the size of the text', () => {
  const width = (label: string) =>
    Number(/width="([\d.]+)"[^>]*vp-d-edge-label-bg/.exec(render(`graph LR\n  A -->|${label}| B`)!)![1]);
  expect(width('a much longer label')).toBeGreaterThan(2 * width('short'));
});

describe('the arrowhead of a relationship', () => {
  it.each([
    ['A <|-- B', 'inheritance', 'from'],
    ['A --|> B', 'inheritance', 'to'],
    ['A *-- B', 'composition', 'from'],
    ['A --o B', 'aggregation', 'to'],
    ['A <|.. B', 'realization', 'from'],
    ['A ..|> B', 'realization', 'to'],
    ['A <.. B', 'dependency', 'from'],
    ['A ..> B', 'dependency', 'to'],
    ['A <-- B', 'association', 'from'],
    ['A -- B', 'link_solid', undefined],
  ])('is at the right end in %s', (line, type, head) => {
    const source = `classDiagram\n  ${line}`;
    const { classes, relationships } = parseClassDiagram(source);
    expect([...classes.keys()]).toEqual(['A', 'B']);
    expect(relationships[0]).toMatchObject({ from: 'A', to: 'B', type });
    expect(relationships[0].head).toBe(head);

    const svg = render(source)!;
    expect(svg.includes('marker-start=')).toBe(head === 'from');
    expect(svg.includes('marker-end=')).toBe(head === 'to');
  });
});

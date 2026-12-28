import { describe, expect, it, vi } from 'vitest';
import MarkdownIt from 'markdown-it';
import {
  detectDiagramType, diagramPlugin, layoutFlowchart, parseClassDiagram, parseFlowchart, parseSequence, render, viteDiagramPlugin, type RenderOptions,
} from '../src/index';

const edges = (line: string) => parseFlowchart(`graph TD\n${line}`).edges.map(({ source, target }) => `${source}>${target}`);
const edge = (line: string) => parseFlowchart(`graph TD\n${line}`).edges[0];
const label = (text: string) => parseFlowchart(`graph TD\nA[${text}]`).nodes.get('A')?.label;
const texts = (svg: string | null) => [...svg!.matchAll(/<t(?:ext|span)[^>]*>([^<]+)</g)].map((match) => match[1]);

describe('flowchart syntax', () => {
  it.each([
    ['A-->B', ['A>B']],
    ['A-->B-->C', ['A>B', 'B>C']],
    ['Første-->Andet', ['Første>Andet']],
    ['front-page --> back-page', ['front-page>back-page']],
    ['A & B --> C & D', ['A>C', 'A>D', 'B>C', 'B>D']],
    ['A:::loud --> B[Text]:::quiet', ['A>B']],
    ['A-->B; B-->C;', ['A>B', 'B>C']],
  ])('reads %s', (line, expected) => {
    expect(edges(line)).toEqual(expected);
  });

  it.each([
    ['A -- is played by --> B', { label: 'is played by', lineStyle: 'solid', arrowType: 'arrow' }],
    ['A -- is played by --- B', { label: 'is played by', lineStyle: 'solid', arrowType: 'none' }],
    ['A == loudly ==> B', { label: 'loudly', lineStyle: 'thick', arrowType: 'arrow' }],
    ['A -. quietly .-> B', { label: 'quietly', lineStyle: 'dotted', arrowType: 'arrow' }],
    ['A <--> B', { startArrow: 'arrow', arrowType: 'arrow' }],
    ['A o--o B', { startArrow: 'circle', arrowType: 'circle' }],
    ['A -.- B', { lineStyle: 'dotted', arrowType: 'none' }],
    ['A ~~~ B', { lineStyle: 'invisible' }],
    ['A ----> B', { minLength: 3 }],
    ['A -..-> B', { minLength: 2 }],
  ])('reads %s', (line, expected) => {
    expect(edge(line)).toMatchObject(expected);
  });

  it('reads labels as text', () => {
    expect(label('"Stage (left) [main]"')).toBe('Stage (left) [main]');
    expect(label('"Black<br/>Rain"')).toBe('Black\nRain');
    expect(label('<b>Loud</b>')).toBe('Loud');
    expect(label('"#quot;Rain#quot; &amp; #35;1"')).toBe('"Rain" & #1');
    expect(label('5 < 6')).toBe('5 < 6');
  });

  it('reads the names of subgraphs', () => {
    const { subgraphs } = parseFlowchart(
      'graph TD\nsubgraph one[The stage]\nA\nend\nsubgraph "Back stage"\nB\nend\nsubgraph Front of house\nC\nend');
    expect(subgraphs.map(({ id, title }) => [id, title])).toEqual([
      ['one', 'The stage'], ['Back stage', 'Back stage'], ['Front of house', 'Front of house'],
    ]);
  });
});

describe('sequence syntax', () => {
  const messages = (source: string) => parseSequence(`sequenceDiagram\n${source}`).statements;

  it('does not make the + a part of the name', () => {
    const ast = parseSequence('sequenceDiagram\nA->>+B: play\nB-->>-A: done');
    expect(ast.participants.map(({ id }) => id)).toEqual(['A', 'B']);
    expect(ast.statements).toMatchObject([{ activate: true }, { deactivate: true }]);
  });

  it('does not take a name for a block', () => {
    expect(messages('Parser->>Option: go')).toMatchObject([{ kind: 'message', from: 'Parser', to: 'Option' }]);
  });

  it('reads messages with colons, without text and with a - in the name', () => {
    expect(messages('A->>B: at 10:30: play\nA->>B\nstage-left->>x-ray: hi')).toMatchObject([
      { text: 'at 10:30: play' }, { to: 'B', text: '' }, { from: 'stage-left', to: 'x-ray' },
    ]);
  });

  it('numbers the messages', () => {
    expect(texts(render('sequenceDiagram\nautonumber\nA->>B: play\nB->>A: done'))).toEqual(
      expect.arrayContaining(['1. play', '2. done']));
  });

  it('keeps what comes after an inner block in the outer one', () => {
    const [outer, last] = messages('loop a\nopt b\nA->>B: in\nend\nA->>B: after\nend\nA->>B: last');
    expect(outer).toMatchObject({ branches: [{ statements: [{ kind: 'block' }, { text: 'after' }] }] });
    expect(last).toMatchObject({ text: 'last' });
  });
});

describe('class syntax', () => {
  it('reads classes with members in a namespace', () => {
    const ast = parseClassDiagram('classDiagram\nnamespace Band {\nclass Singer {\n+sing()\n}\nclass Drummer\n}\nSinger --> Drummer');
    expect(ast.classes.get('Singer')?.members).toHaveLength(1);
    expect(ast.namespaces[0].classIds).toEqual(['Singer', 'Drummer']);
    expect(ast.relationships).toHaveLength(1);
  });

  it('does not take the first letter of a name for a head', () => {
    const { relationships } = parseClassDiagram('classDiagram\nBand -- order\nBand o-- order\nBand --o Song');
    expect(relationships.map(({ type, to }) => [type, to])).toEqual([
      ['link_solid', 'order'], ['aggregation', 'order'], ['aggregation', 'Song'],
    ]);
  });

  it('shows the label of a class', () => {
    expect(texts(render('classDiagram\nclass A["Black Rain"]'))).toEqual(['Black Rain']);
  });
});

describe('what comes before a diagram', () => {
  it.each([
    ['a comment', '%% By "the band"\ngraph TD\nA-->B'],
    ['settings', '%%{init: {"theme": "dark"}}%%\ngraph TD\nA-->B'],
    ['frontmatter', '---\nconfig:\n  theme: dark\n---\ngraph TD\nA-->B'],
    ['Windows line endings', '\r\ngraph TD\r\nA-->B\r\n'],
  ])('allows %s', (_, source) => {
    expect(detectDiagramType(source)).toBe('flowchart');
    expect(texts(render(source))).toEqual(['A', 'B']);
  });

  it('does not hide a title', () => {
    expect(render('---\ntitle: Black Rain\n---\ngraph TD\nA-->B')).toBeNull();
  });

  it('keeps %% in a label', () => {
    expect(label('"100 %% loud"')).toBe('100 %% loud');
  });
});

describe('what is not understood', () => {
  const unknown: [string, string][] = [
    ['graph TD\nA --> B\n???', '???'],
    ['graph TD\nA --> B\nA@{ shape: rect }', 'A@{ shape: rect }'],
    ['graph TD\nA -->', 'A -->'],
    ['graph TD\nsubgraph one\nA', 'subgraph one (without an end)'],
    ['graph TD\nsubgraph one\nA\nend\nB --> one', 'one (used as a node and a subgraph)'],
    ['sequenceDiagram\nA<<->>B: hi', 'A<<->>B: hi'],
    ['sequenceDiagram\nloop often\nA->>B: hi', 'loop often (without an end)'],
    ['classDiagram\nclass A\nnote "hi"', 'note "hi"'],
    ['classDiagram\nA <|--|> B', 'A <|--|> B'],
    ['classDiagram\nclass A {\n+x', 'class A (without an end)'],
  ];

  it.each(unknown)('does not draw %j with something left out', (source, line) => {
    const onSkipped = vi.fn();
    expect(render(source, { onSkipped })).toBeNull();
    expect(onSkipped).toHaveBeenCalledExactlyOnceWith([line]);
  });

  it.each(unknown)('draws the rest of %j when asked to', (source) => {
    expect(render(source, { lenient: true })).toContain('<svg');
  });

  it('shows the code and writes a warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = new MarkdownIt().use(diagramPlugin, { preview: true }).render('```mermaid\ngraph TD\nA --> B\n???\n```');
    expect(html).toContain('<pre><code class="language-mermaid">');
    expect(html).toContain('???');
    expect(warn.mock.calls[0][0]).toContain('???');
    warn.mockRestore();
  });

  it.each([
    ['a very long line', `graph TD\nA[${'x'.repeat(3000)}]`],
    ['a very long diagram', `graph TD\n${'A --> B\n'.repeat(10_000)}`],
    ['very many edges', `graph TD\n${'A --> B\n'.repeat(501)}`],
  ])('does not draw %s', (_, source) => {
    const onSkipped = vi.fn();
    expect(render(source, { onSkipped })).toBeNull();
    expect(onSkipped).toHaveBeenCalledOnce();
  });
});

describe('edges that used to disappear', () => {
  it('draws two edges between the same nodes', () => {
    const svg = render('graph TD\nA -->|one| B\nA -->|two| B')!;
    expect(texts(svg)).toEqual(expect.arrayContaining(['one', 'two']));
    const lines = [...svg.matchAll(/<path d="([^"]+)"[^>]*class="vp-d-edge"/g)].map((match) => match[1]);
    expect(new Set(lines).size).toBe(2);
  });

  it('draws an edge from a node to itself', () => {
    const svg = render('graph TD\nA -->|again| A')!;
    expect(texts(svg)).toContain('again');
    expect(svg.match(/class="vp-d-edge"/g)).toHaveLength(1);
  });

  it('draws the outer subgraph around the inner one', () => {
    const svg = render('graph TD\nsubgraph out[Outer]\nsubgraph in[Inner]\nA-->B\nend\nend')!;
    const [outer, inner] = [...svg.matchAll(/<rect x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)"[^>]*class="vp-d-subgraph"/g)]
      .map((match) => match.slice(1).map(Number));
    expect(outer[0]).toBeGreaterThanOrEqual(0);
    expect(outer[0]).toBeLessThan(inner[0]);
    expect(outer[1]).toBeLessThan(inner[1]);
    expect(outer[2]).toBeGreaterThan(inner[2]);
  });
});

describe('subgraphs', () => {
  const source = (direction: string) => `graph ${direction}
    subgraph Out
      subgraph In
        A --> B
      end
      C
    end
    D -->|to| C
    E --> B
    D --> F --> G
    A --> G`;

  it.each(['TB', 'BT', 'LR', 'RL'])('have only their own nodes inside them (%s)', (direction) => {
    const ast = parseFlowchart(source(direction));
    const { nodes, groups } = layoutFlowchart(ast);
    const members: Record<string, string[]> = { Out: ['A', 'B', 'C'], In: ['A', 'B'] };
    for (const group of groups) {
      const touching = nodes.filter((n) =>
        Math.abs(n.x - group.x - group.width / 2) < (n.width + group.width) / 2
        && Math.abs(n.y - group.y - group.height / 2) < (n.height + group.height) / 2);
      expect(touching.map(({ id }) => id).sort(), group.id).toEqual(members[group.id]);
    }
  });
});

describe('.mmd files', () => {
  const transform = (code: string, options?: RenderOptions) => {
    const context = { error: vi.fn((text: string) => { throw new Error(text); }), warn: vi.fn() };
    const hook = viteDiagramPlugin(options).transform as unknown as (this: typeof context, code: string, id: string) => { code: string } | null;
    return { context, run: () => hook.call(context, code, 'band.mmd') };
  };

  it('become SVG', () => {
    expect(transform('graph TD\nA --> B').run()?.code).toContain('<svg');
  });

  it('stop the build when they are not understood', () => {
    expect(transform('graph TD\nA --> B\n???').run).toThrow('???');
    expect(transform('pie\n"a": 1').run).toThrow('the type of diagram');
  });

  it('give a warning with lenient', () => {
    const { context, run } = transform('graph TD\nA --> B\n???', { lenient: true });
    expect(run()?.code).toContain('<svg');
    expect(context.warn).toHaveBeenCalledOnce();
  });
});

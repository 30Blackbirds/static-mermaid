import MarkdownIt from 'markdown-it';
import { describe, expect, it } from 'vitest';
import { diagramPlugin, render } from '../src/index';

const SOURCES = {
  flowchart: 'graph LR\n  A[River] --> B{Storm}',
  sequence: 'sequenceDiagram\n  River->>Storm: Riff',
  classDiagram: 'classDiagram\n  River <|-- Storm',
};

const ids = (html: string) => [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
const used = (html: string) => [...html.matchAll(/url\(#([^)]+)\)/g)].map(([, id]) => id);

const page = (source: string, preview = false) =>
  new MarkdownIt().use(diagramPlugin, { preview }).render(source);
const fence = (source: string) => `\`\`\`mermaid\n${source}\n\`\`\`\n`;

describe('ids', () => {
  it.each(Object.entries(SOURCES))('point to something in the same %s', (_, source) => {
    const svg = render(source)!;
    expect(used(svg).length).toBeGreaterThan(0);
    expect(ids(svg)).toEqual(expect.arrayContaining(used(svg)));
  });

  it('are used once on a page, also when a diagram is there twice', () => {
    const all = ids(page(Object.values(SOURCES).concat(SOURCES.flowchart).map(fence).join('\n')));
    expect(new Set(all).size).toBe(all.length);
  });

  it('are the same each time, as the server and the browser must agree', () => {
    expect(page(fence(SOURCES.flowchart))).toBe(page(fence(SOURCES.flowchart)));
  });

  it('leave a label that looks like one alone', () => {
    const svg = render('sequenceDiagram\n  River->>Storm: id="a" ="url(#shadow)"');
    expect(svg).toContain('id=&quot;a&quot; =&quot;url(#shadow)&quot;</text>');
  });
});

it.each([false, true])('shows text in braces as it is written (preview: %s)', (preview) => {
  const html = page(fence('graph LR\n  A[Hi {{ name }}] --> B'), preview);
  expect(html).not.toContain('{{');
  expect(html).toContain('&#123;&#123; name');
});

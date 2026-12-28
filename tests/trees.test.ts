import { compile } from '@mdx-js/mdx';
import MarkdownIt from 'markdown-it';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { markdownToHtml, mdxToJs } from 'satteri';
import { unified } from 'unified';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { diagramPlugin, type RenderOptions } from '../src/index';
import { remarkDiagram, type RemarkDiagramOptions } from '../src/remark';
import { satteriDiagram } from '../src/satteri';

afterEach(() => vi.restoreAllMocks());

const fence = (code: string, language = 'mermaid') => `\`\`\`${language}\n${code}\n\`\`\`\n`;

const FLOWCHART = fence('graph LR\nA["Sound & light"] -->|Ready| B{Doors?}\nB --> C[(Tickets)]');
const SEQUENCE = fence('sequenceDiagram\nFan->>Shop: Buy {{ ticket }} <now>\nNote over Fan,Shop: Front row');
const CLASSES = fence('classDiagram\nclass Musician {\n  +play() void\n}\nMusician <|-- Drummer');

const adapters: Record<string, (source: string, options?: RemarkDiagramOptions) => string> = {
  remark: (source, options) =>
    String(unified().use(remarkParse).use(remarkDiagram, options).use(remarkRehype).use(rehypeStringify).processSync(source)),
  Sätteri: (source, options) => markdownToHtml(source, { mdastPlugins: [satteriDiagram(options)] }).html,
};

/** The same markup can be written in more ways: `<path/>` or `<path></path>`, `&lt;` or `&#x3C;` */
function normalize(html: string): string {
  return html
    .replace(/<([\w:-]+)([^<>]*?)\s*\/>/g, '<$1$2></$1>')
    .replace(/&#(?:x([\da-f]+)|(\d+));/gi, (_, hex, decimal) => String.fromCodePoint(hex ? parseInt(hex, 16) : Number(decimal)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .trim();
}

const markdownIt = (source: string, options?: RenderOptions) => new MarkdownIt().use(diagramPlugin, options).render(source);

describe.each(Object.entries(adapters))('%s', (_, toHtml) => {
  it.each([['flowchart', FLOWCHART], ['sequence', SEQUENCE], ['class diagram', CLASSES]])('draws a %s as markdown-it does', (_, source) => {
    expect(normalize(toHtml(source))).toBe(normalize(markdownIt(source)));
  });

  it('passes the options on', () => {
    expect(toHtml(FLOWCHART, { theme: { processFill: '#123456' }, idPrefix: 'post-' })).toMatch(/id="post-b0-[^"]*grad-123456"/);
  });

  it('draws diagrams in lists and quotes', () => {
    const inList = `- Tour\n\n  ${FLOWCHART.trim().replace(/\n/g, '\n  ')}\n`;
    const inQuote = `> ${FLOWCHART.trim().replace(/\n/g, '\n> ')}\n`;
    expect(toHtml(inList)).toMatch(/<li>[^]*<svg[^]*<\/li>/);
    expect(toHtml(inQuote)).toMatch(/<blockquote>[^]*<svg[^]*<\/blockquote>/);
  });

  it('gives the same diagram its own ids each time', () => {
    const ids = [...toHtml(`${FLOWCHART}\n${FLOWCHART}`).matchAll(/ id="([^"]*)"/g)].map(([, id]) => id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives a page the same ids at every build', () => {
    expect(toHtml(FLOWCHART)).toBe(toHtml(FLOWCHART));
  });

  it('leaves other code alone', () => {
    const html = toHtml(`${fence('const amp = 11', 'js')}\n    graph LR\n`);
    expect(html).not.toContain('<svg');
    expect(html).toContain('const amp = 11');
  });

  it('shows the code, with a warning, when a part is not understood', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = toHtml(fence('graph LR\nA --> B\nwhat is this'));
    expect(html).not.toContain('<svg');
    expect(html).toContain('what is this');
    expect(warn.mock.calls[0][0]).toContain('what is this');
  });
});

it('keeps count for each document, when Sätteri uses one plugin for all', () => {
  const mdastPlugins = [satteriDiagram()];
  expect(markdownToHtml(FLOWCHART, { mdastPlugins }).html).toBe(markdownToHtml(FLOWCHART, { mdastPlugins }).html);
});

describe('MDX', () => {
  const source = `import Stage from './stage'\n\n<Stage />\n\n${FLOWCHART}\n${SEQUENCE}`;
  const compilers = {
    remark: async () => String(await compile(source, { remarkPlugins: [remarkDiagram] })),
    Sätteri: async () => mdxToJs(source, { mdastPlugins: [satteriDiagram()] }).code,
  };

  it.each(Object.entries(compilers))('draws diagrams with %s, with the names that React uses', async (_, compileMdx) => {
    const code = await compileMdx();
    expect(code.match(/_components\.svg, /g)).toHaveLength(2);
    expect(code).toContain('strokeWidth: "');
    expect(code).toContain('Buy {{ ticket }} <now>');
    expect(code).not.toMatch(/"(?:stroke|fill|font|text|marker|stop|flood|dominant)-[a-z-]+":|\bclass:/);
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

const guide = readFileSync('docs/config/index.md', 'utf8');
const readme = readFileSync('README.md', 'utf8');
const api = readFileSync('docs/api/index.md', 'utf8');

describe('documentation', () => {
  it('imports the plugins for other generators from where they are', async () => {
    const page = readFileSync('docs/guide/other-generators.md', 'utf8');
    const imports = [...page.matchAll(/import \{ (\w+) \} from 'static-mermaid(?:\/(\w+))?'/g)];
    expect(new Set(imports.map(([, name]) => name))).toEqual(new Set(['diagramPlugin', 'remarkDiagram', 'satteriDiagram']));
    for (const [, name, entry = 'index'] of imports) {
      expect(await import(`../src/${entry}.ts`), name).toHaveProperty(name);
    }
  });

  it('lists the colors with their defaults', () => {
    const rows = [...guide.matchAll(/^\| `(\w+)` \| `(#\w+)` \|/gm)];
    expect(rows.length).toBeGreaterThan(30);
    for (const [, name, value] of rows) {
      expect(plugin.defaultTheme, name).toHaveProperty(name, value);
    }
  });

  it('has only examples that are drawn', () => {
    const pages = readdirSync('docs', { recursive: true, encoding: 'utf8' })
      .filter((page) => page.endsWith('.md') && !page.includes('node_modules'));
    const examples = [...pages.map((page) => `docs/${page}`), 'README.md'].flatMap((page) =>
      [...readFileSync(page, 'utf8').matchAll(/^```mermaid\n([^]*?)^```/gm)].map(([, source]) => ({ page, source })));
    expect(examples.length).toBeGreaterThan(30);
    for (const { page, source } of examples) {
      expect(plugin.render(source, { onSkipped: (lines) => expect(lines, page).toEqual([]) }), page).toContain('<svg');
    }
  });

  it('only imports what the package exports', () => {
    const imports = [...(guide + readme + api).matchAll(/import \{([^}]+)\} from 'static-mermaid'/g)];
    const names = imports.flatMap(([, list]) => list.split(',').map((name) => name.trim()).filter(Boolean));
    expect(names).toContain('generateDarkModeStyles');
    for (const name of names) {
      expect(plugin[name as keyof typeof plugin], name).toBeDefined();
    }
  });
});

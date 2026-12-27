import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as plugin from '../src/index';

const guide = readFileSync('docs/config/index.md', 'utf8');
const readme = readFileSync('README.md', 'utf8');

describe('documentation', () => {
  it('lists the colors with their defaults', () => {
    const rows = [...guide.matchAll(/^\| `(\w+)` \| `(#\w+)` \|/gm)];
    expect(rows.length).toBeGreaterThan(30);
    for (const [, name, value] of rows) {
      expect(plugin.defaultTheme, name).toHaveProperty(name, value);
    }
  });

  it('only imports what the package exports', () => {
    const imports = [...(guide + readme).matchAll(/import \{([^}]+)\} from 'vitepress-plugin-mermaid-diagram'/g)];
    const names = imports.flatMap(([, list]) => list.split(',').map((name) => name.trim()).filter(Boolean));
    expect(names).toContain('generateDarkModeStyles');
    for (const name of names) {
      expect(plugin[name as keyof typeof plugin], name).toBeDefined();
    }
  });
});

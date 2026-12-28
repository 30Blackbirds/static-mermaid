import type { Plugin } from 'vite';
import { render, type RenderOptions } from './diagram.js';

export function viteDiagramPlugin(options?: RenderOptions): Plugin {
  return {
    name: 'vite-plugin-diagram',
    enforce: 'pre',

    transform(code, id) {
      if (!id.endsWith('.mmd')) return null;

      let skipped: string[] = [];
      const svg = render(code, { ...options, onSkipped: (lines) => { skipped = lines; options?.onSkipped?.(lines); } });
      const problem = `Not understood in the diagram:\n${skipped.join('\n') || 'the type of diagram'}`;
      if (!svg) this.error(problem);
      if (skipped.length > 0) this.warn(problem);
      return { code: `export default ${JSON.stringify(svg)};`, map: null };
    },
  };
}

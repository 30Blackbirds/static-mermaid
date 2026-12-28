import { render, type RenderOptions } from './diagram.js';

/** What the adapters for Markdown parsers (markdown-it, remark, Sätteri) have in common */

function warn(lines: string[]): void {
  console.warn(`[vitepress-plugin-mermaid-diagram] Not understood in a diagram:\n${lines.map((line) => `  ${line}`).join('\n')}`);
}

/** Whether a code block with this language is a diagram */
export function isDiagram(language: string | null | undefined): boolean {
  return language === 'mermaid' || language === 'diagram';
}

/**
 * The SVG for a code block, or `null` when the code is to be shown as it is.
 * Dark mode comes from `diagram-dark.css`, as Vue does not allow a `<style>` in a page.
 */
export function renderFence(source: string, index: number, options?: RenderOptions): string | null {
  return render(source, { onSkipped: warn, ...options, darkTheme: false, idPrefix: `${options?.idPrefix ?? ''}b${index}-` });
}

/** Centers a diagram, and lets a wide one scroll */
export function frame(svg: string): string {
  return `<div class="vp-diagram" style="display:flex;justify-content:center"><div style="max-width:100%;overflow-x:auto">${svg}</div></div>`;
}

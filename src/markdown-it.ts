import type MarkdownIt from 'markdown-it';
import { render, type RenderOptions } from './diagram.js';
import { escapeXml } from './util/text.js';

/** Vue would run what is between two braces, so they are written as entities. */
function escapeBraces(html: string): string {
  return html.replace(/\{\{/g, '&#123;&#123;');
}

function warn(lines: string[]): void {
  console.warn(`[vitepress-plugin-mermaid-diagram] Not understood in a diagram:\n${lines.map((line) => `  ${line}`).join('\n')}`);
}

export function diagramPlugin(md: MarkdownIt, options?: RenderOptions): void {
  const originalFence = md.renderer.rules.fence!;

  md.renderer.rules.fence = function (tokens, idx, mdOptions, env, self) {
    const token = tokens[idx];
    const info = token.info.trim();

    if (info === 'mermaid' || info === 'diagram') {
      try {
        // Disable inline dark mode <style> to avoid Vue template compiler error
        // ("Tags with side effect are ignored in client component templates").
        // Dark mode is handled via an external CSS file instead.
        const rendered = render(token.content, { onSkipped: warn, ...options, darkTheme: false, idPrefix: `${options?.idPrefix ?? ''}b${idx}-` });
        if (rendered) {
          const svg = escapeBraces(rendered);
          if (options?.preview) {
            const escaped = escapeBraces(escapeXml(token.content.trim()));
            return [
              '<DiagramPreview>',
              `<template #preview>${svg}</template>`,
              `<template #code><pre class="vp-dp-source" tabindex="0"><code>${escaped}</code></pre></template>`,
              '</DiagramPreview>',
            ].join('\n');
          }
          return `<div class="vp-diagram" style="display:flex;justify-content:center"><div style="max-width:100%;overflow-x:auto">${svg}</div></div>`;
        }
      } catch {
        // Fall through to default on parse error
      }
    }

    return originalFence.call(this, tokens, idx, mdOptions, env, self);
  };
}

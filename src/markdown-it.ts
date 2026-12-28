import type MarkdownIt from 'markdown-it';
import type { RenderOptions } from './diagram.js';
import { frame, isDiagram, renderFence } from './fence.js';
import { escapeXml } from './util/text.js';

/** Vue would run what is between two braces, so they are written as entities. */
function escapeBraces(html: string): string {
  return html.replace(/\{\{/g, '&#123;&#123;');
}

export function diagramPlugin(md: MarkdownIt, options?: RenderOptions): void {
  const originalFence = md.renderer.rules.fence!;

  md.renderer.rules.fence = function (tokens, idx, mdOptions, env, self) {
    const token = tokens[idx];
    const rendered = isDiagram(token.info.trim()) ? renderFence(token.content, idx, options) : null;
    if (!rendered) return originalFence.call(this, tokens, idx, mdOptions, env, self);

    const svg = escapeBraces(rendered);
    if (!options?.preview) return frame(svg);

    const escaped = escapeBraces(escapeXml(token.content.trim()));
    return [
      '<DiagramPreview>',
      `<template #preview>${svg}</template>`,
      `<template #code><pre class="vp-dp-source" tabindex="0"><code>${escaped}</code></pre></template>`,
      '</DiagramPreview>',
    ].join('\n');
  };
}

import type { LayoutResult } from '../layout/types.js';
import type { Theme } from './theme.js';
import { wrap } from './svg.js';
import { renderFlowchart } from './flowchart.js';
import { renderSequence } from './sequence.js';
import { renderClassDiagram } from './class-diagram.js';
import { generateDarkModeStyles } from './theme.js';
import { hash } from '../util/text.js';

export type DiagramKind = 'flowchart' | 'sequence' | 'classDiagram';

/**
 * Give the gradients, shadow and arrowheads ids that no other diagram on the page has. A browser
 * uses the first element with an id, and draws nothing when that one is hidden.
 * Labels are left alone: their quotes are escaped, so they never match.
 */
function withOwnIds(content: string, idPrefix = ''): string {
  const own = `${idPrefix}d${hash(content)}-`;
  return content.replace(/ id="|="url\(#/g, (start) => start + own);
}

export function renderSVG(layout: LayoutResult, kind: DiagramKind, theme: Theme, dark?: Theme, idPrefix?: string): string {
  let content: string;

  switch (kind) {
    case 'flowchart':    content = renderFlowchart(layout, theme); break;
    case 'sequence':     content = renderSequence(layout, theme); break;
    case 'classDiagram': content = renderClassDiagram(layout, theme); break;
  }

  const styleBlock = dark ? generateDarkModeStyles(dark) : undefined;
  return wrap(withOwnIds(content, idPrefix), layout.width, layout.height, 20, styleBlock);
}

export { defaultTheme, darkTheme, darkModeCSS, generateDarkModeStyles, type Theme } from './theme.js';
export { measureText, measureNodeSize } from './measure.js';

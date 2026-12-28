import type { RenderOptions } from './diagram.js';
import { frame, isDiagram, renderFence } from './fence.js';
import { toHast, type HastElement } from './util/hast.js';

/** `preview` is a Vue component, and dark mode comes from `diagram-dark.css` */
export type TreeOptions = Omit<RenderOptions, 'preview' | 'darkTheme'>;

/** A code block in the tree that remark and Sätteri make of Markdown */
export interface CodeNode {
  type: string;
  lang?: string | null;
  value?: string;
}

/** Any node can say which element it becomes. That works in MDX too, where HTML does not. */
export interface DiagramNode {
  type: 'paragraph';
  children: [];
  data: { hName: string; hProperties: HastElement['properties']; hChildren: HastElement['children'] };
}

/** The node to put in the place of a code block, or `null` when the block stays */
export function diagramNode(node: CodeNode, index: number, options?: TreeOptions): DiagramNode | null {
  const svg = isDiagram(node.lang) ? renderFence(node.value ?? '', index, options) : null;
  if (!svg) return null;
  const { tagName, properties, children } = toHast(frame(svg));
  return { type: 'paragraph', children: [], data: { hName: tagName, hProperties: properties, hChildren: children } };
}

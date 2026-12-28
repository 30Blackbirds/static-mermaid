import { diagramNode, type CodeNode, type TreeOptions } from './tree.js';

export type { CodeNode, TreeOptions };
export type RemarkDiagramOptions = TreeOptions;

interface MarkdownNode extends CodeNode {
  children?: MarkdownNode[];
}

/**
 * remark plugin that draws `mermaid` and `diagram` code blocks, in Markdown and in MDX.
 *
 * ```ts
 * remarkPlugins: [[remarkDiagram, { lenient: true }]]
 * ```
 */
export function remarkDiagram(options?: RemarkDiagramOptions): (tree: MarkdownNode) => void {
  return (tree) => {
    let index = 0;
    const visit = (parent: MarkdownNode): void => {
      parent.children?.forEach((node, i, siblings) => {
        const diagram = node.type === 'code' ? diagramNode(node, index++, options) : null;
        if (diagram) siblings[i] = diagram;
        else visit(node);
      });
    };
    visit(tree);
  };
}

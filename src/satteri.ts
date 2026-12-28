import { diagramNode, type CodeNode, type DiagramNode, type TreeOptions } from './tree.js';

export type { CodeNode, DiagramNode, TreeOptions };
export type SatteriDiagramOptions = TreeOptions;

/** The part of a Sätteri plugin that is used here */
interface SatteriPlugin {
  name: string;
  code(node: Readonly<CodeNode>, context: { replaceNode(node: Readonly<CodeNode>, by: DiagramNode): void }): void;
}

/**
 * Plugin for Sätteri, the Markdown parser in Astro, that draws `mermaid` and `diagram`
 * code blocks in Markdown and in MDX.
 *
 * ```ts
 * satteri({ mdastPlugins: [satteriDiagram({ lenient: true })] })
 * ```
 */
export function satteriDiagram(options?: SatteriDiagramOptions): () => SatteriPlugin {
  // Sätteri calls this for every document, so each one counts from the start
  return () => {
    let index = 0;
    return {
      name: 'vitepress-plugin-mermaid-diagram',
      code(node, context) {
        const diagram = diagramNode(node, index++, options);
        if (diagram) context.replaceNode(node, diagram);
      },
    };
  };
}

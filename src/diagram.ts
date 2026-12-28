import { describeClassDiagram, describeFlowchart, describeSequence } from './describe.js';
import { detectDiagramType, readAccessibility } from './parse/tokenizer.js';
import { parseFlowchart } from './parse/flowchart.js';
import { parseSequence } from './parse/sequence.js';
import { parseClassDiagram } from './parse/class-diagram.js';
import { layoutFlowchart, type FlowchartLayoutConfig } from './layout/flowchart.js';
import { layoutSequence, type SequenceLayoutConfig } from './layout/sequence.js';
import { layoutClassDiagram, type ClassLayoutConfig } from './layout/class-diagram.js';
import { renderSVG } from './render/index.js';
import { defaultTheme, darkTheme as defaultDarkTheme, type Theme } from './render/theme.js';
import type { LayoutResult } from './layout/types.js';

export interface RenderOptions {
  theme?: Partial<Theme>;
  /** Dark mode theme. Set to `false` to disable dark mode styles. Default: built-in dark theme. */
  darkTheme?: Partial<Theme> | false;
  /** Wrap diagrams in DiagramPreview component with tabs, code view, and fullscreen. */
  preview?: boolean;
  /** Put before the ids in the SVG. Only needed when the same diagram is on a page twice. */
  idPrefix?: string;
  /** Draw a diagram even when parts of it are not understood, and leave those parts out. Default: `false`. */
  lenient?: boolean;
  /** Called with the lines that are not understood. `diagramPlugin` writes a warning by default. */
  onSkipped?: (lines: string[]) => void;
  flowchart?: FlowchartLayoutConfig;
  sequence?: SequenceLayoutConfig;
  classDiagram?: ClassLayoutConfig;
}

/** Far more than anyone can read in one diagram, and little enough to be quick */
const MAX_LENGTH = 50_000;
/** The same as in Mermaid */
const MAX_EDGES = 500;

/**
 * Parse Mermaid-compatible source and render to an SVG string.
 * Returns `null` if the diagram type or a part of the diagram is not understood. Nothing is
 * left out without a word: see `lenient` and `onSkipped`.
 */
export function render(source: string, options?: RenderOptions): string | null {
  if (source.length > MAX_LENGTH || /[^\n]{2001}/.test(source)) {
    options?.onSkipped?.(['The diagram is too long']);
    return null;
  }
  const type = detectDiagramType(source);
  if (!type) return null;

  const { title, description: ownDescription } = readAccessibility(source);

  try {
    const theme: Theme = { ...defaultTheme, ...options?.theme };
    const dark: Theme | undefined = options?.darkTheme === false
      ? undefined
      : { ...defaultDarkTheme, ...(typeof options?.darkTheme === 'object' ? options.darkTheme : {}) };
    /** Stops a diagram that would lack something, or that is too big */
    const accept = <T extends { skipped: string[] }>(ast: T, edges: unknown[] = []): T => {
      if (edges.length > MAX_EDGES) {
        options?.onSkipped?.([`The diagram has more than ${MAX_EDGES} edges`]);
        throw new Error('Too many edges');
      }
      if (ast.skipped.length > 0) {
        options?.onSkipped?.(ast.skipped);
        if (!options?.lenient) throw new Error(`Not understood: ${ast.skipped[0]}`);
      }
      return ast;
    };
    let layout: LayoutResult;
    let description: string;

    switch (type) {
      case 'flowchart': {
        const ast = parseFlowchart(source);
        layout = layoutFlowchart(accept(ast, ast.edges), options?.flowchart);
        description = describeFlowchart(ast);
        break;
      }
      case 'sequence': {
        const ast = parseSequence(source);
        layout = layoutSequence(accept(ast), options?.sequence);
        description = describeSequence(ast);
        break;
      }
      case 'classDiagram': {
        const ast = parseClassDiagram(source);
        layout = layoutClassDiagram(accept(ast, ast.relationships), options?.classDiagram);
        description = describeClassDiagram(ast);
        break;
      }
    }

    return renderSVG(layout, type, theme, dark, options?.idPrefix, { title, description: ownDescription ?? description });
  } catch {
    return null;
  }
}

// Re-export everything for advanced usage
export * from './parse/index.js';
export * from './layout/index.js';
export { renderSVG, defaultTheme, darkTheme, darkModeCSS, generateDarkModeStyles, measureText, measureNodeSize } from './render/index.js';
export type { Theme } from './render/theme.js';
export type { DiagramKind } from './render/index.js';
export type { Point } from './util/math.js';

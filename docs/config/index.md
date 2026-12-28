# Configuration

## Theme

Customize the appearance of diagrams with a theme object:

```ts
import { defineConfig } from 'vitepress';
import { diagramPlugin } from 'vitepress-plugin-mermaid-diagram';

export default defineConfig({
  markdown: {
    config(md) {
      md.use(diagramPlugin, {
        theme: {
          processFill: '#dbeafe',
          processStroke: '#3b82f6',
          decisionFill: '#fef3c7',
          decisionStroke: '#f59e0b',
          fontSize: 13,
        },
      });
    },
  },
});
```

A color can be anything that CSS knows, such as `#abc`, `teal` or `var(--vp-c-brand-1)`. Colors in hex get a light gradient, and others are flat. The default colors have a contrast of at least 4.5:1 for text and 3:1 for lines.

## Dark mode

Diagrams use CSS classes on all SVG elements (e.g. `vp-d-process`, `vp-d-decision`). To enable dark mode, add CSS rules that override colors when `.dark` is on an ancestor. SVG presentation attributes have lower specificity than CSS rules, so the overrides work automatically.

### VitePress setup

Import the CSS file of the package in your theme:

```ts
// .vitepress/theme/index.ts
import 'vitepress-plugin-mermaid-diagram/diagram-dark.css'
```

### Programmatic access

```ts
import { darkTheme, darkModeCSS, generateDarkModeStyles } from 'vitepress-plugin-mermaid-diagram';

// Pre-generated CSS string using default dark palette
console.log(darkModeCSS);

// Generate CSS from a custom dark theme
const customCSS = generateDarkModeStyles({ ...darkTheme, processFill: '#1e293b' });
```

### Standalone usage (non-VitePress)

When using `render()` directly (not through the markdown-it plugin), set `darkTheme` to embed a `<style>` block inside the SVG:

```ts
import { render } from 'vitepress-plugin-mermaid-diagram';

// Dark mode styles embedded in SVG (default)
const svg = render('graph TD\n  A --> B');

// Disable embedded dark mode styles
const svgNoDark = render('graph TD\n  A --> B', { darkTheme: false });

// Custom dark palette
const svgCustom = render('graph TD\n  A --> B', {
  darkTheme: { processFill: '#1e293b' },
});
```

## Multiline labels

Use `\n` in node labels to create multiline text:

````md
```mermaid
graph TD
  A[First line\nSecond line] --> B[Single line]
```
````

Multiline labels are rendered using `<tspan>` elements, centered vertically within the node.

## Responsive SVG

Diagrams render with `width`, `height`, and `viewBox` attributes. The wrapper `<div>` has inline styles for responsive behavior (`max-width: 100%`, overflow scroll). No external CSS is needed — diagrams scale down on small screens automatically.

## Flowchart theme

| Property | Default | Description |
| -------- | ------- | ----------- |
| `processFill` | `#e6f5f0` | Fill for rect, rounded, subroutine, hexagon |
| `processStroke` | `#2a9d8f` | Stroke for process nodes |
| `decisionFill` | `#fdebd0` | Fill for diamond nodes |
| `decisionStroke` | `#d95f40` | Stroke for diamond nodes |
| `terminalFill` | `#e8f0e4` | Fill for circle, stadium nodes |
| `terminalStroke` | `#588157` | Stroke for terminal nodes |
| `dataFill` | `#ede4f5` | Fill for parallelogram, cylinder |
| `dataStroke` | `#7c6a93` | Stroke for data nodes |
| `nodeTextColor` | `#264653` | Node label text color |
| `subgraphFill` | `#f6f7f8` | Subgraph background |
| `subgraphStroke` | `#80929e` | Subgraph border |
| `subgraphLabelColor` | `#5c6b77` | Subgraph label text |

## Edge theme

| Property | Default | Description |
| -------- | ------- | ----------- |
| `edgeColor` | `#6a8291` | Edge line color |
| `edgeLabelColor` | `#4a5c6a` | Edge label text |
| `edgeLabelBg` | `#ffffffdd` | Edge label background |
| `arrowColor` | `#6a8291` | Arrowhead fill |

## Sequence diagram theme

| Property | Default | Description |
| -------- | ------- | ----------- |
| `participantFill` | `#e6f5f0` | Participant box fill |
| `participantStroke` | `#2a9d8f` | Participant box border |
| `participantTextColor` | `#264653` | Participant label color |
| `actorColor` | `#2a9d8f` | Actor stick figure color |
| `lifeline` | `#80929e` | Lifeline dash color |
| `activationFill` | `#b7dfd5` | Activation bar fill |
| `noteFill` | `#fdf6e3` | Note background |
| `noteStroke` | `#b5782f` | Note border |
| `noteTextColor` | `#5a3e1b` | Note text color |
| `messageLabelColor` | `#264653` | Message label text |
| `blockStroke` | `#6a8291` | Fragment block border |
| `blockLabelFill` | `#eef1f4` | Fragment label background |
| `blockLabelColor` | `#4a5c6a` | Fragment label text |

## Class diagram theme

| Property | Default | Description |
| -------- | ------- | ----------- |
| `classHeaderFill` | `#1a6e63` | Class header background |
| `classHeaderTextColor` | `#ffffff` | Class header text |
| `classBodyFill` | `#fdfdfd` | Class body background |
| `classStroke` | `#2a9d8f` | Class border |
| `classTextColor` | `#3d4f5f` | Member text color |
| `classSectionStroke` | `#dfe5ea` | Section divider |
| `annotationColor` | `#6b7f8e` | Stereotype annotation |
| `namespaceFill` | `#f6f7f8` | Namespace background |
| `namespaceStroke` | `#6a8291` | Namespace border |
| `namespaceLabelColor` | `#4a5c6a` | Namespace label text |
| `relationLabelColor` | `#4a5c6a` | Relationship label |

## Global theme

| Property | Default | Description |
| -------- | ------- | ----------- |
| `fontSize` | `14` | Base font size (px) |
| `fontFamily` | system fonts | Font stack |

## Layout configuration

### Flowchart

```ts
md.use(diagramPlugin, {
  flowchart: {
    nodeSpacing: 60,  // Spacing between nodes in the same rank
    rankSpacing: 60,  // Spacing between ranks
  },
});
```

The direction is set in the diagram itself, such as `graph LR`.

### Sequence

```ts
md.use(diagramPlugin, {
  sequence: {
    participantSpacing: 160,  // Spacing between participants
    messageSpacing: 44,       // Spacing between messages
    headerHeight: 54,         // Header area height
    noteWidth: 120,           // Default note width
    padding: 24,              // Diagram padding
  },
});
```

### Class Diagram

```ts
md.use(diagramPlugin, {
  classDiagram: {
    nodeSpacing: 70,  // Spacing between classes
    rankSpacing: 90,  // Spacing between hierarchy levels
  },
});
```

## Preview component

Enable `preview: true` to wrap diagrams in a `DiagramPreview` component:

```ts
md.use(diagramPlugin, { preview: true });
```

This requires registering the component in your VitePress theme:

```ts
// .vitepress/theme/index.ts
import DefaultTheme from 'vitepress/theme'
import DiagramPreview from 'vitepress-plugin-mermaid-diagram/DiagramPreview.vue'
import 'vitepress-plugin-mermaid-diagram/diagram-dark.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('DiagramPreview', DiagramPreview)
  },
}
```

Features:
- **Preview / Code tabs** — toggle between rendered diagram and mermaid source
- **Fullscreen** — open in a full-screen overlay with pan & zoom
- **Pan & zoom** — scroll to zoom (0.1x–10x), drag to pan, reset button
- **Keyboard** — in fullscreen: `+` and `-` to zoom, arrow keys to pan, `0` to reset, Esc to close

## Standalone usage

The `render` function can be used outside VitePress:

```ts
import { render } from 'vitepress-plugin-mermaid-diagram';

const svg = render(`graph TD
  A --> B --> C
`, {
  theme: { processFill: '#dff0d8' },
});

// svg is a string containing <svg>...</svg>
```

Returns `null` if the diagram type or a part of the diagram is not understood. Use `onSkipped` to get
the lines, and `lenient: true` to draw the rest anyway.

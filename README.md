# vitepress-plugin-mermaid-diagram

[![npm version](https://img.shields.io/npm/v/vitepress-plugin-mermaid-diagram)](https://www.npmjs.com/package/vitepress-plugin-mermaid-diagram)
[![npm downloads](https://img.shields.io/npm/dm/vitepress-plugin-mermaid-diagram)](https://www.npmjs.com/package/vitepress-plugin-mermaid-diagram)
[![CI](https://github.com/30Blackbirds/vitepress-plugin-diagram/actions/workflows/ci.yml/badge.svg)](https://github.com/30Blackbirds/vitepress-plugin-diagram/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/vitepress-plugin-mermaid-diagram)](LICENSE)

Build-time Mermaid diagram renderer for VitePress. Write standard Mermaid syntax in fenced code blocks and get static SVG output — no mermaid.js runtime, no browser, no headless Chrome.

[Live Demo](https://30blackbirds.github.io/vitepress-plugin-diagram/) | [npm](https://www.npmjs.com/package/vitepress-plugin-mermaid-diagram) | [GitHub](https://github.com/30Blackbirds/vitepress-plugin-diagram)

## Features

- **Zero runtime dependencies** — no mermaid.js (1MB+), no D3, no dagre
- **Build-time rendering** — diagrams become static SVG during your build, not in the browser
- **Custom Sugiyama layout engine** — from-scratch layered graph layout, replaces dagre entirely
- **Mermaid-compatible syntax** — uses the same fenced code blocks your team already knows
- **Semantic theming** — decision nodes get amber, terminals get green, data gets purple
- **Dark mode** — built-in dark theme with CSS class overrides, works with VitePress theme switching
- **Preview component** — optional DiagramPreview with code view, fullscreen, pan & zoom
- **Multiline labels** — use `\n` in node labels for multi-line text via `<tspan>`
- **Not only VitePress** — also for Astro, Docusaurus, Eleventy, and others with remark, MDX or markdown-it
- **TypeScript-first** — fully typed API with exported types for everything

### Supported diagrams

| Diagram | Syntax | Features |
| ------- | ------ | -------- |
| Flowchart | `graph TD`, `graph LR` | 10 shapes, 4 edge styles, 4 arrow types, subgraphs, all directions |
| Sequence | `sequenceDiagram` | Participants, actors, messages, notes, alt/opt/loop/par/critical/break |
| Class | `classDiagram` | Attributes, methods, visibility, generics, annotations, namespaces, 6 relationship types |

### Supported flowchart shapes

| Shape | Syntax | Theme color |
| ----- | ------ | ----------- |
| Rectangle | `[text]` | Blue (process) |
| Rounded | `(text)` | Blue (process) |
| Diamond | `{text}` | Amber (decision) |
| Circle | `((text))` | Green (terminal) |
| Stadium | `([text])` | Green (terminal) |
| Hexagon | `{{text}}` | Blue (process) |
| Subroutine | `[[text]]` | Blue (process) |
| Cylinder | `[(text)]` | Purple (data) |
| Parallelogram | `[/text/]` | Purple (data) |
| Double circle | `(((text)))` | Green (terminal) |

## Install

```bash
npm install vitepress-plugin-mermaid-diagram
```

## Setup

### VitePress config

```ts
// .vitepress/config.ts
import { defineConfig } from 'vitepress'
import { diagramPlugin } from 'vitepress-plugin-mermaid-diagram'

export default defineConfig({
  markdown: {
    config(md) {
      md.use(diagramPlugin)
    },
  },
})
```

Using Astro, Docusaurus, Eleventy or something else with remark or MDX? See
[Other site generators](https://30blackbirds.github.io/vitepress-plugin-diagram/guide/other-generators).

Any fenced code block with the language `mermaid` or `diagram` is rendered to static SVG at build time. The output is wrapped in a `<div class="vp-diagram">` with responsive inline styles.

### With preview component (recommended)

Enable `preview: true` for an interactive diagram viewer with tabs (Preview/Code), fullscreen mode, and pan & zoom:

```ts
// .vitepress/config.ts
import { defineConfig } from 'vitepress'
import { diagramPlugin } from 'vitepress-plugin-mermaid-diagram'

export default defineConfig({
  markdown: {
    config(md) {
      md.use(diagramPlugin, { preview: true })
    },
  },
})
```

Then register the component and import dark mode CSS in your theme:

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

The DiagramPreview component provides:
- **Preview / Code tabs** — switch between rendered diagram and source
- **Fullscreen** — open diagram in a full-screen overlay
- **Pan & zoom** — scroll to zoom (0.1x–10x), drag to pan, reset button
- **Keyboard** — in fullscreen: `+` and `-` to zoom, arrow keys to pan, `0` to reset, Esc to close

### Dark mode

Import the pre-built CSS file for automatic dark mode support:

```ts
import 'vitepress-plugin-mermaid-diagram/diagram-dark.css'
```

Or generate custom dark mode CSS programmatically:

```ts
import { darkTheme, generateDarkModeStyles } from 'vitepress-plugin-mermaid-diagram'

const css = generateDarkModeStyles({ ...darkTheme, processFill: '#1e293b' })
```

### With theme and layout options

```ts
md.use(diagramPlugin, {
  theme: {
    processFill: '#dbeafe',
    processStroke: '#3b82f6',
    decisionFill: '#fef3c7',
    decisionStroke: '#f59e0b',
    fontSize: 13,
  },
  flowchart: {
    nodeSpacing: 60,
    rankSpacing: 80,
  },
})
```

## Usage

### Flowchart

````md
```mermaid
graph TD
  A[Start] --> B{Decision}
  B -->|Yes| C((Done))
  B -->|No| D[/Load Data/]
  D --> B
```
````

Edges support solid (`-->`), dotted (`-.->`), and thick (`==>`), with labels (`-->|label|`) and arrow types (arrow, open, circle, cross). Subgraphs group related nodes:

````md
```mermaid
graph LR
  subgraph Backend
    API[REST API] --> DB[(Database)]
  end
  subgraph Frontend
    UI[Web App] --> API
  end
```
````

### Sequence diagram

````md
```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  participant DB as Database
  C->>S: POST /login
  S->>DB: SELECT user
  DB-->>S: user row
  alt valid
    S-->>C: 200 OK
  else invalid
    S-->>C: 401 Unauthorized
  end
  Note over C,S: Connection closed
```
````

Supports `participant` (box) and `actor` (stick figure), solid and dotted messages, notes (`Note left of`, `Note right of`, `Note over`), and combined fragments (`alt/else`, `opt`, `loop`, `par`, `critical`, `break`).

### Class diagram

````md
```mermaid
classDiagram
  namespace Models {
    class Animal {
      <<abstract>>
      +String name
      #int age
      +makeSound()* void
    }
    class Dog {
      +fetch() void
    }
  }
  Animal <|-- Dog : extends
  Animal "1" --> "*" Food
```
````

Supports visibility modifiers (`+` public, `-` private, `#` protected, `~` internal), generics (`class List~T~`), annotations (`<<interface>>`, `<<abstract>>`, `<<enum>>`), and all relationship types: inheritance (`<|--`), composition (`*--`), aggregation (`o--`), association (`-->`), dependency (`..>`), realization (`..|>`), with cardinality labels.

### Vite plugin for `.mmd` files

Import `.mmd` files directly as SVG strings in Vue components:

```ts
// .vitepress/config.ts
import { viteDiagramPlugin } from 'vitepress-plugin-mermaid-diagram'

export default defineConfig({
  vite: {
    plugins: [viteDiagramPlugin()],
  },
})
```

```vue
<script setup>
import diagram from './architecture.mmd'
</script>

<template>
  <div v-html="diagram" />
</template>
```

## Configuration

All theme colors and layout options, with their defaults, are listed in the
[configuration guide](https://30blackbirds.github.io/vitepress-plugin-diagram/config/).

## API

### `diagramPlugin(md, options?)`

markdown-it plugin. Renders `mermaid` and `diagram` fenced code blocks to static SVG.

Options:
- `preview` — wrap output in `<DiagramPreview>` component with tabs and fullscreen (default: `false`)
- `theme` — partial theme overrides
- `darkTheme` — dark mode theme overrides, or `false` to disable (default: built-in dark theme for standalone, disabled for VitePress)
- `flowchart` / `sequence` / `classDiagram` — layout options
- `lenient` — draw a diagram even when parts of it are not understood, and leave those parts out (default: `false`, which shows the code block instead)
- `onSkipped` — called with the lines that are not understood (default: a warning in the build)
- `idPrefix` — put before the ids in the SVG. Only needed when `render()` gives the same diagram to a page twice

### `remarkDiagram(options?)` and `satteriDiagram(options?)`

The same for remark, from `vitepress-plugin-mermaid-diagram/remark`, and for Sätteri, the Markdown
parser in Astro, from `vitepress-plugin-mermaid-diagram/satteri`. Both work in MDX too. They take the
options above, but not `preview` and `darkTheme`.

### `viteDiagramPlugin(options?)`

Vite plugin. Transforms `.mmd` file imports into SVG string exports. The build stops at a diagram that
is not understood, unless `lenient` is set.

### `render(source, options?)`

Core render function. Parses Mermaid syntax and returns an SVG string, or `null` if the
diagram type or a part of the diagram is not understood.

```ts
import { render } from 'vitepress-plugin-mermaid-diagram'

const svg = render('graph TD\n  A --> B')
```

### Parsers (advanced)

```ts
import {
  parseFlowchart,
  parseSequence,
  parseClassDiagram,
  detectDiagramType,
} from 'vitepress-plugin-mermaid-diagram'

const ast = parseFlowchart('graph TD\n  A --> B')
```

### Layout (advanced)

```ts
import {
  layoutFlowchart,
  layoutSequence,
  layoutClassDiagram,
  renderSVG,
  defaultTheme,
} from 'vitepress-plugin-mermaid-diagram'

const layout = layoutFlowchart(ast, { nodeSpacing: 80 })
const svg = renderSVG(layout, 'flowchart', defaultTheme)
```

## How it works

1. VitePress processes your markdown through markdown-it
2. The plugin intercepts fenced code blocks tagged `mermaid` or `diagram`
3. A custom parser converts the Mermaid syntax into an AST
4. A Sugiyama layout engine (6-phase pipeline) positions all nodes and edges
5. An SVG renderer generates a static SVG string
6. The SVG is inserted into the HTML — no JavaScript is sent to the browser

### Sugiyama layout pipeline

| Phase | Algorithm | Purpose |
| ----- | --------- | ------- |
| 1 | DFS back-edge reversal | Remove cycles to ensure a DAG |
| 2 | Kahn's topological sort + longest path | Assign vertical ranks |
| 3 | Dummy node insertion | Handle edges spanning multiple ranks |
| 4 | Barycenter heuristic | Minimize edge crossings |
| 5 | Median alignment + spacing | Assign x/y coordinates |
| 6 | Dummy removal + bend points | Clean up edge routing |

## Styling

The rendered SVGs are wrapped in `<div class="vp-diagram">` with inline responsive styles (centering, `max-width: 100%`, overflow scroll). No external CSS is required for basic usage.

For dark mode, import the pre-built CSS:

```ts
import 'vitepress-plugin-mermaid-diagram/diagram-dark.css'
```

Or write your own overrides using the CSS classes on SVG elements (`vp-d-process`, `vp-d-decision`, `vp-d-terminal`, `vp-d-data`, `vp-d-node-text`, `vp-d-edge`, etc.).

## Contributors

<!-- ALL-CONTRIBUTORS-LIST:START -->
<table>
  <tr>
    <td align="center"><a href="https://github.com/allanasp"><img src="https://github.com/allanasp.png" width="80px;" alt=""/><br /><sub><b>Allan Asp</b></sub></a></td>
  </tr>
</table>
<!-- ALL-CONTRIBUTORS-LIST:END -->

## License

MIT

# API

## `diagramPlugin(md, options?)`

The markdown-it plugin. It draws code blocks with the language `mermaid` or `diagram`.

| Option | What it does | Default |
| ------ | ------------ | ------- |
| `preview` | Shows the diagram in `<DiagramPreview>`, with tabs and fullscreen. Only for VitePress | `false` |
| `theme` | [Colors and fonts](/config/) to change | |
| `darkTheme` | Colors to change in dark mode, or `false` for none | The built-in dark colors, but none in VitePress |
| `flowchart`, `sequence`, `classDiagram` | [Layout](/config/#layout-configuration) | |
| `lenient` | Draws a diagram even when parts of it are not understood, and leaves those parts out | `false`, which shows the code instead |
| `onSkipped` | Is called with the lines that are not understood | A warning in the build |
| `idPrefix` | Is put before the ids in the SVG. Only needed when `render()` gives the same diagram to a page twice | |

## `remarkDiagram(options?)`

From `static-mermaid/remark`. The same for remark and MDX. It takes the options above, but not `preview` and `darkTheme`.

## `satteriDiagram(options?)`

From `static-mermaid/satteri`. The same for Sätteri, the Markdown parser in Astro, with the same options as `remarkDiagram`.

## `viteDiagramPlugin(options?)`

Lets you import a `.mmd` file as an SVG string. The build stops at a diagram that is not understood, unless `lenient` is set. See [an example](/guide/getting-started#vite-plugin-for-mmd-files).

## `render(source, options?)`

Gives the SVG as a string, or `null` if the diagram type or a part of the diagram is not understood.

```ts
import { render } from 'static-mermaid'

const svg = render('graph TD\n  A --> B')
```

## Parsers and layout

The steps inside `render()` can be used one by one:

```ts
import { defaultTheme, layoutFlowchart, parseFlowchart, renderSVG } from 'static-mermaid'

const ast = parseFlowchart('graph TD\n  A --> B')
const layout = layoutFlowchart(ast, { nodeSpacing: 80 })
const svg = renderSVG(layout, 'flowchart', defaultTheme)
```

`parseSequence`, `parseClassDiagram`, `layoutSequence` and `layoutClassDiagram` do the same for the other diagrams, and `detectDiagramType` tells which kind a source is.

## Classes for CSS

The SVG is in a `<div class="vp-diagram">`. Its parts have classes such as `vp-d-process`, `vp-d-decision`, `vp-d-terminal`, `vp-d-data`, `vp-d-node-text` and `vp-d-edge`, for styles of your own.

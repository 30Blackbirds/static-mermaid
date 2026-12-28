# static-mermaid

Mermaid diagrams without mermaid.js in the browser. `static-mermaid` draws the diagrams in your Markdown as SVG while the site is built, so readers get a finished picture. For VitePress, Astro, Starlight, Docusaurus, Eleventy, and anything else with markdown-it or remark.

[![npm version](https://img.shields.io/npm/v/static-mermaid)](https://www.npmjs.com/package/static-mermaid)
[![CI](https://github.com/30Blackbirds/static-mermaid/actions/workflows/ci.yml/badge.svg)](https://github.com/30Blackbirds/static-mermaid/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/static-mermaid)](LICENSE)

![A Mermaid code block, and below it the flowchart it becomes](https://raw.githubusercontent.com/30Blackbirds/static-mermaid/main/images/flowchart.png)

**[See it live](https://30blackbirds.github.io/static-mermaid/)** · [Documentation](https://30blackbirds.github.io/static-mermaid/guide/getting-started) · [Changelog](CHANGELOG.md)

## Why use it

- **Nothing to load.** The diagram is part of the page. It does not jump into place, and it is there without JavaScript.
- **An easy build.** No headless browser and no runtime dependencies.
- **The syntax you know.** The same `mermaid` code blocks as on GitHub.
- **Colors with a meaning.** Decisions are amber, start and end are green, and data is purple. You can change all of them, and there is a dark style.
- **Honest about what it cannot draw.** A diagram it does not understand is shown as code, with a warning in the build.

It draws flowcharts, sequence diagrams and class diagrams. If you need other kinds, such as Gantt or pie charts, use mermaid.js.

## Quick start with VitePress

```bash
npm install static-mermaid
```

```ts
// .vitepress/config.ts
import { defineConfig } from 'vitepress'
import { diagramPlugin } from 'static-mermaid'

export default defineConfig({
  markdown: {
    config(md) {
      md.use(diagramPlugin, { preview: true })
    },
  },
})
```

```ts
// .vitepress/theme/index.ts
import DefaultTheme from 'vitepress/theme'
import DiagramPreview from 'static-mermaid/DiagramPreview.vue'
import 'static-mermaid/diagram-dark.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('DiagramPreview', DiagramPreview)
  },
}
```

`preview: true` gives each diagram a tab with its code, and a fullscreen view with zoom. Leave it out, together with the component, if you only want the picture.

## Use it with something else

| You use | Import | Setup |
| ------- | ------ | ----- |
| Astro and Starlight | `satteriDiagram` from `static-mermaid/satteri` | [Astro](https://30blackbirds.github.io/static-mermaid/guide/other-generators#astro) |
| Docusaurus | `remarkDiagram` from `static-mermaid/remark` | [Docusaurus](https://30blackbirds.github.io/static-mermaid/guide/other-generators#docusaurus) |
| Eleventy | `diagramPlugin` from `static-mermaid` | [Eleventy](https://30blackbirds.github.io/static-mermaid/guide/other-generators#eleventy) |
| remark or MDX | `remarkDiagram` from `static-mermaid/remark` | `remarkPlugins: [remarkDiagram]` |
| markdown-it | `diagramPlugin` from `static-mermaid` | `md.use(diagramPlugin)` |
| Your own code | `render` from `static-mermaid` | [See below](#use-it-in-your-own-code) |

## What you can draw

### Flowcharts

Ten shapes, solid, dotted and thick lines, labels, groups and all four directions. The picture at the top comes from this:

````md
```mermaid
graph LR
  A([Order received]) --> B{In stock?}
  B -->|Yes| C[Pack the order]
  B -->|No| D[Order more]
  D --> C
  C --> E[(Update stock)]
  E --> F([Shipped])
```
````

[More about flowcharts](https://30blackbirds.github.io/static-mermaid/diagrams/flowchart)

### Sequence diagrams

Participants and actors, notes, activation, and blocks such as `alt`, `loop` and `par`.

````md
```mermaid
sequenceDiagram
  actor U as User
  participant W as Website
  participant A as API
  U->>W: Sign in
  W->>A: POST /login
  alt valid
    A-->>W: 200 OK
    W-->>U: Welcome back
  else invalid
    A-->>W: 401 Unauthorized
    W-->>U: Try again
  end
```
````

![A sequence diagram with a user, a website and an API, and an alt block with two outcomes](https://raw.githubusercontent.com/30Blackbirds/static-mermaid/main/images/sequence.png)

[More about sequence diagrams](https://30blackbirds.github.io/static-mermaid/diagrams/sequence)

### Class diagrams

Attributes and methods with visibility, generics, annotations, namespaces, and all six kinds of relationship.

````md
```mermaid
classDiagram
  class Instrument {
    <<abstract>>
    +String name
    +play()* void
  }
  class Guitar {
    -int strings
    +tune() void
  }
  class Band {
    +String name
    +perform() void
  }
  Instrument <|-- Guitar
  Band "1" o-- "*" Instrument : plays
```
````

![A class diagram where Guitar extends Instrument, and a Band has many instruments](https://raw.githubusercontent.com/30Blackbirds/static-mermaid/main/images/class.png)

[More about class diagrams](https://30blackbirds.github.io/static-mermaid/diagrams/class-diagram)

The [syntax reference](https://30blackbirds.github.io/static-mermaid/guide/mermaid-syntax) lists everything that is supported, and what is not.

## Make it yours

```ts
md.use(diagramPlugin, {
  theme: { processFill: '#dbeafe', processStroke: '#3b82f6', fontSize: 13 },
  flowchart: { nodeSpacing: 60, rankSpacing: 80 },
})
```

The [configuration guide](https://30blackbirds.github.io/static-mermaid/config/) has every color and distance with its default. For dark mode, import `static-mermaid/diagram-dark.css`. It follows the class `dark` and `data-theme="dark"`.

## Use it in your own code

```ts
import { render } from 'static-mermaid'

const svg = render('graph TD\n  A --> B')
```

You get the SVG as a string, or `null` if the diagram is not understood. There is also a Vite plugin for `.mmd` files. See the [API reference](https://30blackbirds.github.io/static-mermaid/api/).

## Coming from vitepress-plugin-mermaid-diagram?

This is the same package with a new name. Install `static-mermaid`, and change the name in your imports.

## Contributing

Ideas, bug reports and pull requests are welcome in the [issues](https://github.com/30Blackbirds/static-mermaid/issues). Have a look at [markdown-swatches](https://github.com/30Blackbirds/markdown-swatches) if your pages need colors too.

<!-- ALL-CONTRIBUTORS-LIST:START -->
<table>
  <tr>
    <td align="center"><a href="https://github.com/allanasp"><img src="https://github.com/allanasp.png" width="80px;" alt=""/><br /><sub><b>Allan Asp</b></sub></a></td>
  </tr>
</table>
<!-- ALL-CONTRIBUTORS-LIST:END -->

## License

[MIT](LICENSE)

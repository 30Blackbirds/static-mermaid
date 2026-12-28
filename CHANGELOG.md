# Changelog

## 0.5.1 - 2026-12-28

### Changed

- The repository and the documentation have moved to [30Blackbirds/static-mermaid](https://github.com/30Blackbirds/static-mermaid) and [30blackbirds.github.io/static-mermaid](https://30blackbirds.github.io/static-mermaid/)
- A new README, with pictures and a setup for each generator. The API has [a page of its own](https://30blackbirds.github.io/static-mermaid/api/)

### Fixed

- `else`, `and` and `option` in a sequence diagram are drawn, with a line and their text. They were left out, so the parts of a block looked like one

## 0.5.0 - 2026-12-28

### Added

- `remarkDiagram`, from `static-mermaid/remark`, for Docusaurus and others with remark or MDX
- `satteriDiagram`, from `static-mermaid/satteri`, for Astro 7
- A guide for [other site generators](https://30blackbirds.github.io/static-mermaid/guide/other-generators)

### Changed

- The package has a new name, `static-mermaid`, since it is not only for VitePress. Install it instead of `vitepress-plugin-mermaid-diagram` and change the name in your imports. Nothing else is different
- Dark mode also works when the page has `data-theme="dark"`, as in Docusaurus and Starlight
- `markdown-it` is an optional peer dependency, since the new plugins do not use it

### Fixed

- The text on edges, messages and notes has the font of the theme. It took the font of the page, which could be wider than the room for it

## 0.4.0 - 2026-12-28

### Added

- `idPrefix`, for pages that show the same diagram twice through `render()`
- Flowcharts: `A & B --> C`, `A -- text --> B`, `A <--> B`, `A ~~~ B`, `A:::name`, `;` between statements, names in any language, `A-->B` without spaces, and a header without a direction
- Labels: quotes, `<br/>` and codes such as `#quot;` are read as in Mermaid
- Sequence diagrams: `A->>+B`, messages without text, and `autonumber`
- Class diagrams: classes with members inside a namespace, and labels of classes
- Edges from a node to itself, more edges between the same two nodes, and subgraphs around other subgraphs are drawn
- Comments, `%%{init}%%` and frontmatter with settings are allowed before a diagram
- `lenient` and `onSkipped`, see below
- Screen readers say what a diagram shows. `accTitle` and `accDescr` are read as in Mermaid, and replace the text that is made from the diagram
- Fullscreen can be used with the keyboard: `+`, `-`, the arrow keys and `0`. It also has buttons for zoom, keeps the focus inside, and gives it back when it closes
- Theme colors can be anything that CSS knows, such as `#abc`, `teal` or `var(--brand)`
- `generateDarkModeStyles`, which the documentation described, can now be imported

### Changed

- **A diagram is no longer drawn with parts of it missing.** When something is not understood, the code block is shown and the lines are written as a warning. Set `lenient: true` to draw the rest, as before
- `subgraph Front of house` has the whole text as its title, as in Mermaid. Before, the first word was the ID. Write `subgraph front [Front of house]` for that
- Edges, arrowheads, lifelines, some borders and the header of classes are darker, so that they are easier to see. Set `edgeColor`, `arrowColor` and `classHeaderFill` to get the old look: `#8fa3b0`, `#8fa3b0` and `#2a9d8f`
- `.mmd` files that are not understood stop the build with a message about the lines
- Diagrams with more than 500 edges, 50,000 characters, or 2,000 characters in a line are not drawn
- The project has moved to [30Blackbirds](https://github.com/30Blackbirds/static-mermaid)
- `vite` and `vue` are listed as optional peer dependencies, since the Vite plugin and the preview component use them

### Fixed

- A subgraph only has its own nodes inside it
- Participants with names such as `Parser` and `Option` are not taken for blocks
- What comes after an inner block in a sequence diagram stays in the outer one
- Arrowheads are visible. They were hidden behind the nodes
- Labels on edges are visible too, with a background that fits and room between the nodes. Diagrams with labels are laid out a little differently
- In class diagrams, the arrowhead is at the right end: `Animal <|-- Dog` points at `Animal`. `<|..` and `<..` are read correctly
- Lifelines do not go through the condition of a block, such as `in stock` in `alt in stock`
- Sources with thousands of empty lines are read quickly
- Circles take up the room that they are drawn with
- Shapes no longer disappear in Chrome, Edge and Firefox when another diagram on the page is hidden, for example by its Code tab
- Text in double braces, such as `{{ name }}`, is shown as it is written
- The documentation shows the right option names, `nodeSpacing` and `rankSpacing`, and the colors in use today

Earlier versions are listed under [releases on npm](https://www.npmjs.com/package/vitepress-plugin-mermaid-diagram?activeTab=versions).

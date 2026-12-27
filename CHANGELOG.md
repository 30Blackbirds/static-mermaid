# Changelog

## Unreleased

### Added

- `idPrefix`, for pages that show the same diagram twice through `render()`
- `generateDarkModeStyles`, which the documentation described, can now be imported

### Changed

- The project has moved to [30Blackbirds](https://github.com/30Blackbirds/vitepress-plugin-diagram)
- `vite` and `vue` are listed as optional peer dependencies, since the Vite plugin and the preview component use them

### Fixed

- Arrowheads are visible. They were hidden behind the nodes
- Labels on edges are visible too, with a background that fits and room between the nodes. Diagrams with labels are laid out a little differently
- In class diagrams, the arrowhead is at the right end: `Animal <|-- Dog` points at `Animal`. `<|..` and `<..` are read correctly
- Circles take up the room that they are drawn with
- Shapes no longer disappear in Chrome, Edge and Firefox when another diagram on the page is hidden, for example by its Code tab
- Text in double braces, such as `{{ name }}`, is shown as it is written
- The documentation shows the right option names, `nodeSpacing` and `rankSpacing`, and the colors in use today

Earlier versions are listed under [releases on npm](https://www.npmjs.com/package/vitepress-plugin-mermaid-diagram?activeTab=versions).

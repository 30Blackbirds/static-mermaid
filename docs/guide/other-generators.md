# Other site generators

The diagrams are plain SVG, so they are not only for VitePress. The syntax and the options for
[colors and layout](/config/) are the same everywhere.

| Generator | What to use |
|-----------|-------------|
| [Astro](#astro) | `satteriDiagram`, or `remarkDiagram` with the remark processor |
| [Docusaurus](#docusaurus) | `remarkDiagram` |
| [Eleventy](#eleventy), and others with markdown-it | `diagramPlugin` |
| Others with remark or MDX | `remarkDiagram` |

The preview with tabs and fullscreen is a Vue component, and is only for VitePress.

## Astro

Astro 7 reads Markdown with Sätteri. This also covers `.mdx` files, when `@astrojs/mdx` is installed.

```bash
npm install vitepress-plugin-mermaid-diagram @astrojs/markdown-satteri
```

```js
// astro.config.mjs
import { defineConfig } from 'astro/config'
import { satteri } from '@astrojs/markdown-satteri'
import { satteriDiagram } from 'vitepress-plugin-mermaid-diagram/satteri'

export default defineConfig({
  markdown: {
    processor: satteri({ mdastPlugins: [satteriDiagram()] }),
  },
})
```

If your site uses the remark processor, add the plugin there:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config'
import { unified } from '@astrojs/markdown-remark'
import { remarkDiagram } from 'vitepress-plugin-mermaid-diagram/remark'

export default defineConfig({
  markdown: {
    processor: unified({ remarkPlugins: [remarkDiagram] }),
  },
})
```

For [dark mode](#dark-mode), import the CSS in your layout. In Starlight, add it to `customCss`:

```js
starlight({
  title: 'My docs',
  customCss: ['vitepress-plugin-mermaid-diagram/diagram-dark.css'],
})
```

## Docusaurus

```bash
npm install vitepress-plugin-mermaid-diagram
```

```js
// docusaurus.config.js
import { remarkDiagram } from 'vitepress-plugin-mermaid-diagram/remark'

export default {
  // …
  presets: [
    ['classic', {
      docs: { remarkPlugins: [remarkDiagram] },
      blog: { remarkPlugins: [remarkDiagram] },
      theme: { customCss: './src/css/custom.css' },
    }],
  ],
}
```

```css
/* src/css/custom.css */
@import "vitepress-plugin-mermaid-diagram/diagram-dark.css";
```

Leave out `@docusaurus/theme-mermaid`, which draws the same code blocks in the browser.

## Eleventy

```bash
npm install vitepress-plugin-mermaid-diagram
```

```js
// eleventy.config.js
import { diagramPlugin } from 'vitepress-plugin-mermaid-diagram'

export default function (eleventyConfig) {
  eleventyConfig.amendLibrary('md', (md) => md.use(diagramPlugin))
}
```

Eleventy runs Liquid before Markdown, so <code v-pre>{{ name }}</code> in a diagram is filled in as in the rest of the page.

## Options

All three take the same options:

```js
remarkPlugins: [[remarkDiagram, { theme: { processFill: '#dbeafe' }, lenient: true }]]
mdastPlugins: [satteriDiagram({ theme: { processFill: '#dbeafe' }, lenient: true })]
md.use(diagramPlugin, { theme: { processFill: '#dbeafe' }, lenient: true })
```

A diagram that is not understood is shown as code, with a warning in the build.

## Dark mode

`diagram-dark.css` works when the page has the class `dark`, or `data-theme="dark"` as in
Docusaurus and Starlight.

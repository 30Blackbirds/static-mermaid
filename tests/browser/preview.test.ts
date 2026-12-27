import { chromium, firefox, webkit, type Browser, type Page } from 'playwright';
import { preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// The docs site as it is published. Run `pnpm docs:build` first.
let server: PreviewServer;
let url: string;

beforeAll(async () => {
  server = await preview({
    configFile: false,
    root: 'docs/.vitepress',
    base: '/vitepress-plugin-diagram/',
    preview: { port: 0, host: '127.0.0.1' },
  });
  url = `${server.resolvedUrls!.local[0]}diagrams/flowchart.html`;
});

afterAll(() => server.close());

describe.each([chromium, firefox, webkit].map((type) => [type.name(), type] as const))('%s', (_, type) => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await type.launch();
  });

  afterAll(() => browser.close());

  async function open() {
    page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(url, { waitUntil: 'networkidle' });
    // Pictures are compared, so nothing may move by a part of a pixel.
    await page.addStyleTag({ content: '.vp-diagram-preview { height: 600px }' });
    return page.locator('.vp-diagram-preview');
  }

  it('keeps the other diagrams when one shows its code', async () => {
    const diagrams = await open();
    const other = diagrams.nth(1).locator('.vp-dp-preview svg');
    const before = await other.screenshot();
    await diagrams.first().getByText('Code', { exact: true }).click();
    expect((await other.screenshot()).equals(before)).toBe(true);
    await page.close();
  });

  it('shows the diagram in fullscreen, also from the code', async () => {
    const diagrams = await open();
    const fullscreen = page.locator('.vp-dp-fs-svg-wrap svg');
    await diagrams.first().getByTitle('Fullscreen').click();
    const before = await fullscreen.screenshot();
    await page.keyboard.press('Escape');
    await diagrams.first().getByText('Code', { exact: true }).click();
    await diagrams.first().getByTitle('Fullscreen').click();
    expect((await fullscreen.screenshot()).equals(before)).toBe(true);

    const ids = await page.locator('.vp-dp-preview svg [id], .vp-dp-fs-svg-wrap [id]').evaluateAll((all) => all.map(({ id }) => id));
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    await page.close();
  });
});

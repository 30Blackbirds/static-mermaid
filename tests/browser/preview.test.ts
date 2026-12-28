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

  it('has names for a screen reader, also in fullscreen', async () => {
    const diagram = (await open()).first();
    const image = diagram.getByRole('img', { name: 'Flowchart' });
    const text = await image.evaluate((svg) => document.getElementById(svg.getAttribute('aria-describedby')!)!.textContent);
    expect(text).toContain('→');

    const [preview, code] = [diagram.getByRole('button', { name: 'Preview' }), diagram.getByRole('button', { name: 'Code' })];
    await code.click();
    expect(await preview.getAttribute('aria-pressed')).toBe('false');
    expect(await code.getAttribute('aria-pressed')).toBe('true');

    await diagram.getByRole('button', { name: 'Fullscreen' }).click();
    const copy = page.getByRole('dialog', { name: 'Diagram' }).getByRole('img', { name: 'Flowchart' });
    expect(await copy.evaluate((svg) => svg.querySelector('desc')!.id === svg.getAttribute('aria-describedby'))).toBe(true);
    await page.close();
  });

  it('can be used with the keyboard in fullscreen', async () => {
    const button = (await open()).first().getByRole('button', { name: 'Fullscreen' });
    await button.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Diagram' });
    const view = () => dialog.locator('.vp-dp-fs-svg-wrap').evaluate((el) => {
      const { a, e, f } = new DOMMatrix((el as HTMLElement).style.transform);
      return { zoom: Number(a.toFixed(3)), x: e, y: f };
    });
    await dialog.waitFor();

    await page.keyboard.press('+');
    await page.keyboard.press('ArrowRight');
    expect(await view()).toEqual({ zoom: 1.25, x: -60, y: 0 });
    await page.keyboard.press('0');
    expect(await view()).toEqual({ zoom: 1, x: 0, y: 0 });
    await dialog.getByRole('button', { name: 'Zoom out' }).click();
    expect(await view()).toEqual({ zoom: 0.8, x: 0, y: 0 });

    // The focus never gets to the page behind
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement!.closest('dialog'))).toBe(true);
    }

    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    expect(await button.evaluate((el) => el === document.activeElement)).toBe(true);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
    await page.close();
  });
});

import { describe, expect, it } from 'vitest';
import { darkTheme, defaultTheme, render, type Theme } from '../src/index';

const name = (svg: string | null) => svg?.match(/^<svg[^>]* aria-label="([^"]*)"/)?.[1];
const description = (svg: string | null) => {
  const [, id, text] = svg?.match(/<desc id="([^"]+)">([^<]*)<\/desc>/) ?? [];
  expect(svg).toContain(` aria-describedby="${id}"`);
  return text;
};

describe('what a screen reader says', () => {
  it.each([
    ['Flowchart', 'graph TD\nA["Pick<br>band"] -- yes --> B{Free?}\nB --- C\nC <--> D\nD ~~~ E', 'Pick band → Free?: yes; Free? – C; C ↔ D; E'],
    ['Flowchart', 'graph TD\nsubgraph s [Stage]\nA --> B\nend', 'A → B; Stage (A, B)'],
    ['Sequence diagram', 'sequenceDiagram\nparticipant F as Fan\nF->>Shop: Buy\nalt in stock\nShop-->>F: Ticket\nelse sold out\nShop-->>F: Sorry\nend\nnote over F,Shop: Bye',
      'Fan, Shop; Fan → Shop: Buy; alt in stock (Shop → Fan: Ticket), sold out (Shop → Fan: Sorry); Fan, Shop: Bye'],
    ['Class diagram', 'classDiagram\nMusician <|-- Drummer : is\nclass Musician {\n<<abstract>>\n+play()\n}\nBand "1" --> "2..*" Musician',
      'Musician («abstract», +play()); Drummer; Band; Drummer → Musician (inheritance): is; Band 1 → Musician 2..* (association)'],
  ])('%s', (kind, source, text) => {
    const svg = render(source, { onSkipped: (lines) => expect(lines).toEqual([]) });
    expect(name(svg)).toBe(kind);
    expect(description(svg)).toBe(text);
  });

  it.each(['graph TD', 'sequenceDiagram', 'classDiagram'])('is what the author wrote in %s', (header) => {
    const body = header === 'sequenceDiagram' ? 'A->>B: Hi' : 'A --> B';
    const one = render(`${header}\naccTitle: The "tour" & more\naccDescr: From Oslo <to> Rome\n${body}`);
    expect(name(one)).toBe('The &quot;tour&quot; &amp; more');
    expect(description(one)).toBe('From Oslo &lt;to&gt; Rome');
    const more = render(`${header}\n${body}\naccDescr {\n  From Oslo\n  to Rome\n}`);
    expect(description(more)).toBe('From Oslo to Rome');
  });

  it('belongs to the right one of two diagrams that look the same', () => {
    const [a, b] = ['First', 'Second'].map((text) => render(`graph TD\naccDescr: ${text}\nA --> B`)!.match(/<desc id="([^"]+)"/)![1]);
    expect(a).not.toBe(b);
  });
});

describe('theme colors', () => {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const luminance = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a: number[], b: number[]) => {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
  };
  /** The lightest and darkest part of the gradient */
  const ends = (hex: string) => [14, -10].map((d) => channels(hex).map((v) => Math.min(255, Math.max(0, v + d))));
  const TEXT: [keyof Theme, keyof Theme][] = [
    ['nodeTextColor', 'processFill'], ['nodeTextColor', 'decisionFill'], ['nodeTextColor', 'terminalFill'], ['nodeTextColor', 'dataFill'],
    ['subgraphLabelColor', 'subgraphFill'], ['edgeLabelColor', 'edgeLabelBg'], ['participantTextColor', 'participantFill'],
    ['noteTextColor', 'noteFill'], ['blockLabelColor', 'blockLabelFill'], ['classHeaderTextColor', 'classHeaderFill'],
    ['classTextColor', 'classBodyFill'], ['namespaceLabelColor', 'namespaceFill'], ['relationLabelColor', 'edgeLabelBg'],
  ];
  const LINES: (keyof Theme)[] = ['edgeColor', 'arrowColor', 'lifeline', 'actorColor', 'blockStroke', 'processStroke', 'decisionStroke',
    'terminalStroke', 'dataStroke', 'noteStroke', 'classStroke', 'subgraphStroke', 'namespaceStroke'];

  it.each([['light', defaultTheme, '#ffffff'], ['dark', darkTheme, '#1b1b1f']] as const)('are easy to see in the %s theme', (_, theme, page) => {
    for (const [text, fill] of TEXT) {
      for (const end of ends(theme[fill] as string)) {
        expect(ratio(channels(theme[text] as string), end), `${text} on ${fill}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const line of LINES) {
      expect(ratio(channels(theme[line] as string), channels(page)), line).toBeGreaterThanOrEqual(3);
    }
  });

  it.each([
    ['#abc', '#b8c9da'], ['#abcd', '#b8c9dadd'], ['#aabbcc80', '#b8c9da80'], ['teal', 'teal'], ['var(--brand)', 'var(--brand)'],
  ])('can be %s', (color, top) => {
    const svg = render('graph TD\nA --> B', { darkTheme: false, theme: { processFill: color } })!;
    expect(svg).toContain(`<stop offset="0%" stop-color="${top}"/>`);
    expect(svg).not.toContain('NaN');
    const id = svg.match(/fill="url\(#([^)]+)\)"/)![1];
    expect(svg).toContain(`<linearGradient id="${id}"`);
  });

  it('cannot add anything else to the SVG', () => {
    const value = '"/><script>x</script></style>{}';
    const theme = Object.fromEntries(Object.keys(defaultTheme).map((key) => [key, key === 'fontSize' ? 14 : value]));
    for (const source of ['graph TD\nA([x]) -->|a| B[(y)]\nsubgraph s\nC{z}\nend', 'sequenceDiagram\nactor A\nA->>B: x\nnote over A: y\nloop z\nA->>B: x\nend', 'classDiagram\nA --> B : x']) {
      const svg = render(source, { theme, darkTheme: theme })!;
      expect(svg.match(/<\/?(script|style)/g)).toEqual(['<style', '</style']);
    }
  });
});

it('reads thousands of empty lines quickly', () => {
  const start = performance.now();
  expect(render(`graph TD\n${' \n'.repeat(20_000)}A --> B`)).toContain('<svg');
  expect(performance.now() - start).toBeLessThan(1500);
});

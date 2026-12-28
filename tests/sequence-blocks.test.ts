import { describe, expect, it } from 'vitest';
import { render } from '../src/index';

const texts = (svg: string) => [...svg.matchAll(/<text[^>]*?y="([\d.]+)"[^>]*>(?:<tspan[^>]*>)?([^<]*)/g)].map(([, y, text]) => ({ y: Number(y), text }));
const dividers = (svg: string) => [...svg.matchAll(/<line[^>]*class="vp-d-block"[^>]*>/g)].map(([line]) => Number(line.match(/y1="([\d.]+)"/)![1]));

describe('the parts of a sequence block', () => {
  it.each([
    ['alt', 'else'], ['par', 'and'], ['critical', 'option'],
  ])('draws %s with every %s', (type, next) => {
    const svg = render(`sequenceDiagram\n${type} one\nA->>B: first\n${next} two\nA->>B: second\n${next} three\nA->>B: third\nend`)!;
    const y = Object.fromEntries(texts(svg).map(({ y, text }) => [text, y]));
    const [a, b, ...more] = dividers(svg);
    expect(more).toEqual([]);
    const order = [y.one, y.first, a, y.two, y.second, b, y.three, y.third];
    expect(order).toEqual([...order].sort((p, q) => p - q));
  });

  it('draws the line when there is no text', () => {
    expect(dividers(render('sequenceDiagram\nalt one\nA->>B: x\nelse\nA->>B: y\nend')!)).toHaveLength(1);
  });

  it('has no line in a block with one part', () => {
    expect(dividers(render('sequenceDiagram\nloop often\nA->>B: x\nend')!)).toEqual([]);
  });

  it('escapes the text', () => {
    expect(render('sequenceDiagram\nalt one\nA->>B: x\nelse a < b\nA->>B: y\nend')).toContain('a &lt; b');
  });
});

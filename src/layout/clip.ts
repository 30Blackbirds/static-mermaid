import type { Point } from '../util/math.js';

interface Box { x: number; y: number; width: number; height: number }

/** Whether a point, seen from the middle of the shape, is inside it */
type Inside = (dx: number, dy: number) => boolean;

function insideOf(shape: string | undefined, { width, height }: Box): Inside {
  const w = width / 2, h = height / 2;
  switch (shape) {
    case 'circle': case 'doubleCircle':
      return (dx, dy) => Math.hypot(dx, dy) <= Math.max(w, h);
    case 'diamond':
      return (dx, dy) => Math.abs(dx) / w + Math.abs(dy) / h <= 1;
    case 'hexagon':
      return (dx, dy) => Math.abs(dy) <= h && Math.abs(dx) <= w - (width * 0.15 * Math.abs(dy)) / h;
    case 'stadium':
      return (dx, dy) => Math.hypot(Math.max(Math.abs(dx) - (w - h), 0), dy) <= h;
    default:
      return (dx, dy) => Math.abs(dx) <= w && Math.abs(dy) <= h;
  }
}

/** Where the line from the middle of a node to a point outside it crosses the border */
function borderPoint(node: Box, to: Point, shape?: string): Point {
  const inside = insideOf(shape, node);
  const dx = to.x - node.x, dy = to.y - node.y;
  if (inside(dx, dy)) return { x: node.x, y: node.y };

  let near = 0, far = 1;
  for (let i = 0; i < 20; i++) {
    const middle = (near + far) / 2;
    if (inside(dx * middle, dy * middle)) near = middle; else far = middle;
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return { x: round(node.x + dx * far), y: round(node.y + dy * far) };
}

/**
 * Edges are laid out from middle to middle. Let them start and end at the border,
 * so the nodes do not cover the arrowheads.
 */
export function clipEdge(
  points: Point[], source: Box, target: Box, sourceShape?: string, targetShape?: string,
): Point[] {
  if (points.length < 2) return points;
  return [
    borderPoint(source, points[1], sourceShape),
    ...points.slice(1, -1),
    borderPoint(target, points[points.length - 2], targetShape),
  ];
}

import type { Point } from '../util/math.js';

export interface LayoutNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  data: unknown;
}

export interface LayoutEdge {
  id: string;
  source: string;
  target: string;
  points: Point[];
  /** The middle of the label */
  labelAt?: Point;
  data: unknown;
}

export interface LayoutGroup {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label?: string;
  data: unknown;
  /** The lines between the parts of a sequence block, such as `else` */
  dividers?: { y: number; label?: string }[];
}

export interface LayoutResult {
  width: number;
  height: number;
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  groups: LayoutGroup[];
}

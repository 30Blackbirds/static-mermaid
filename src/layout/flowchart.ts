import type { FlowchartAST, Direction } from '../parse/flowchart.js';
import type { LayoutResult } from './types.js';
import type { EngineConfig, InputNode } from './engine.js';
import { measureNodeSize, measureLabelSize } from '../render/measure.js';
import { layeredLayout } from './engine.js';
import { clipEdge } from './clip.js';

export interface FlowchartLayoutConfig {
  nodeSpacing?: number;
  rankSpacing?: number;
  marginX?: number;
  marginY?: number;
}

const DIRECTION_MAP: Record<Direction, EngineConfig['rankdir']> = {
  TD: 'TB', TB: 'TB', BT: 'BT', LR: 'LR', RL: 'RL',
};

export function layoutFlowchart(ast: FlowchartAST, config: FlowchartLayoutConfig = {}): LayoutResult {
  const inputNodes: InputNode[] = [];
  const nodeDataMap = new Map<string, unknown>();

  for (const [id, node] of ast.nodes) {
    const size = measureNodeSize(node.label);
    const round = node.shape === 'circle' || node.shape === 'doubleCircle';
    const w = node.shape === 'diamond' ? size.width * 1.4 : size.width;
    const h = node.shape === 'diamond' ? size.height * 1.4 : round ? size.width : size.height;
    inputNodes.push({ id, width: w, height: h });
    nodeDataMap.set(id, node);
  }

  for (const sg of ast.subgraphs) {
    inputNodes.push({ id: sg.id, width: 0, height: 0 });
    for (const nid of sg.nodeIds) {
      const n = inputNodes.find((n) => n.id === nid);
      // A node belongs to the first subgraph it is in
      if (n && !n.parent) n.parent = sg.id;
    }
  }

  const inputEdges = ast.edges.map((edge, i) => ({
    id: String(i), source: edge.source, target: edge.target, minlen: edge.minLength,
    label: edge.label ? measureLabelSize(edge.label) : undefined,
  }));

  const result = layeredLayout(inputNodes, inputEdges, {
    rankdir: DIRECTION_MAP[ast.direction],
    nodesep: config.nodeSpacing ?? 60,
    ranksep: config.rankSpacing ?? 60,
    marginx: config.marginX ?? 24,
    marginy: config.marginY ?? 24,
  });

  return {
    width: result.width,
    height: result.height,
    nodes: [...result.nodes.entries()]
      .map(([id, pos]) => ({ id, ...pos, data: nodeDataMap.get(id) }))
      .filter((n) => n.data !== undefined),
    edges: [...result.edges].map(([id, points]) => {
      const data = ast.edges[Number(id)];
      const { source, target } = data;
      return {
        id, source, target, data,
        points: clipEdge(points, result.nodes.get(source)!, result.nodes.get(target)!, ast.nodes.get(source)?.shape, ast.nodes.get(target)?.shape),
        labelAt: result.labels.get(id),
      };
    }),
    groups: [...result.groups.entries()].map(([id, box]) => {
      const sg = ast.subgraphs.find((s) => s.id === id);
      return { id, ...box, label: sg?.title, data: sg };
    }),
  };
}

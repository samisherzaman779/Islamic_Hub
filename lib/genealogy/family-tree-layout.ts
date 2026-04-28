/**
 * Family tree layout for prophet trees - VERTICAL flow (root at top, flow downward)
 * Handles direct, sibling, spouse, skip_generation, collateral edges
 */

const NODE_WIDTH = 140;
const NODE_HEIGHT = 56;
const HORIZONTAL_GAP = 32;
const VERTICAL_GAP = 48;

interface TreeEdge {
  source: string;
  target: string;
  type: string;
}

function getParentChildEdges(edges: TreeEdge[]): Map<string, string[]> {
  const children = new Map<string, string[]>();
  for (const e of edges) {
    if (["direct", "sibling", "skip_generation", "collateral", "spouse"].includes(e.type)) {
      const list = children.get(e.source) ?? [];
      if (!list.includes(e.target)) list.push(e.target);
      children.set(e.source, list);
    }
  }
  return children;
}

function findRoot(nodes: { id: string }[], edges: TreeEdge[]): string {
  const hasParent = new Set<string>();
  for (const e of edges) {
    if (["direct", "sibling", "skip_generation", "collateral", "spouse"].includes(e.type)) {
      hasParent.add(e.target);
    }
  }
  const root = nodes.find((n) => !hasParent.has(n.id));
  return root?.id ?? nodes[0]?.id ?? "";
}

interface TreeNode {
  id: string;
  children: TreeNode[];
}

function buildTree(childrenMap: Map<string, string[]>, rootId: string): TreeNode | null {
  const nodeMap = new Map<string, TreeNode>();
  for (const [parent, childIds] of childrenMap) {
    if (!nodeMap.has(parent)) nodeMap.set(parent, { id: parent, children: [] });
    const node = nodeMap.get(parent)!;
    for (const cid of childIds) {
      if (!nodeMap.has(cid)) nodeMap.set(cid, { id: cid, children: [] });
      node.children.push(nodeMap.get(cid)!);
    }
  }
  return nodeMap.get(rootId) ?? null;
}

function getSubtreeWidth(node: TreeNode): number {
  if (node.children.length === 0) return NODE_WIDTH;
  const childWidths = node.children.map((c) => getSubtreeWidth(c));
  return Math.max(
    NODE_WIDTH,
    childWidths.reduce((a, b) => a + b, 0) + (node.children.length - 1) * HORIZONTAL_GAP
  );
}

function layoutTree(
  node: TreeNode,
  level: number,
  left: number,
  positions: Map<string, { x: number; y: number }>
): void {
  const y = level * (NODE_HEIGHT + VERTICAL_GAP);
  const childCount = node.children.length;

  if (childCount === 0) {
    positions.set(node.id, { x: left, y });
    return;
  }

  const childWidths = node.children.map((c) => getSubtreeWidth(c));
  const totalWidth = childWidths.reduce((a, b) => a + b, 0) + (childCount - 1) * HORIZONTAL_GAP;
  let x = left;

  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i]!;
    const cw = childWidths[i]!;
    layoutTree(child, level + 1, x, positions);
    x += cw + HORIZONTAL_GAP;
  }

  const centerX = left + totalWidth / 2 - NODE_WIDTH / 2;
  positions.set(node.id, { x: centerX, y });
}

function getBoundingBox(positions: Map<string, { x: number; y: number }>, nodeIds: Set<string>) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const id of nodeIds) {
    const p = positions.get(id);
    if (p) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x + NODE_WIDTH);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y + NODE_HEIGHT);
    }
  }
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}

export function computeFamilyTreeLayout(
  nodes: Array<{ id: string }>,
  edges: TreeEdge[],
  rootId?: string
): Map<string, { x: number; y: number }> {
  const rid = rootId ?? findRoot(nodes, edges);
  const childrenMap = getParentChildEdges(edges);
  const tree = buildTree(childrenMap, rid);

  const positions = new Map<string, { x: number; y: number }>();

  if (tree) {
    layoutTree(tree, 0, 0, positions);
    const placedIds = new Set(positions.keys());
    const box = getBoundingBox(positions, placedIds);
    const centerOffsetX = -(box.minX + box.maxX) / 2 + NODE_WIDTH / 2;
    for (const [id, p] of positions) {
      positions.set(id, { x: p.x + centerOffsetX, y: p.y });
    }
  }

  // Orphan nodes: stack vertically at bottom, centered under the tree
  let maxY = 0;
  let orphanCenterX = 0;
  if (positions.size > 0) {
    const xs = [...positions.values()].flatMap((p) => [p.x, p.x + NODE_WIDTH]);
    orphanCenterX = (Math.min(...xs) + Math.max(...xs)) / 2 - NODE_WIDTH / 2;
    for (const p of positions.values()) maxY = Math.max(maxY, p.y);
  }

  for (const n of nodes) {
    if (!positions.has(n.id)) {
      positions.set(n.id, { x: orphanCenterX, y: maxY + VERTICAL_GAP });
      maxY += NODE_HEIGHT + VERTICAL_GAP;
    }
  }

  return positions;
}

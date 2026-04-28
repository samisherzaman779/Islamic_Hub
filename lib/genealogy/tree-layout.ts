/**
 * Tree layout for genealogy - VERTICAL flow
 * Adam at top, lineages flow downward. Roots stacked vertically (chronological).
 */

const NODE_WIDTH = 140;
const NODE_HEIGHT = 56;
const HORIZONTAL_GAP = 36;
const VERTICAL_GAP = 48;
const TREE_GAP = 64;

/** Preferred root order for vertical stacking (Adam first → Muhammad last) */
const ROOT_ORDER: Record<string, number> = {
  adam: 1,
  nuh: 2,
  hud: 3,
  salih: 4,
  lut: 5,
  ibrahim: 6,
  ismail: 7,
  ishaq: 8,
  imran: 9,
  ayyub: 10,
  shuayb: 11,
  "dhul-kifl": 12,
  dawud: 13,
  ilyas: 14,
  alyasa: 15,
  yunus: 16,
  zakariya: 17,
  maryam: 18,
};

interface TreeNode {
  id: string;
  children: TreeNode[];
}

function buildTree(
  edges: Array<{ source: string; target: string; relation?: string }>,
  nodeIds: Set<string>
): Map<string, TreeNode> {
  const childrenMap = new Map<string, string[]>();
  for (const e of edges) {
    if (e.relation === "parent_of" || e.relation === "ancestor_of") {
      const children = childrenMap.get(e.source) ?? [];
      if (!children.includes(e.target)) children.push(e.target);
      childrenMap.set(e.source, children);
    }
  }
  const treeMap = new Map<string, TreeNode>();
  for (const id of nodeIds) {
    treeMap.set(id, { id, children: [] });
  }
  for (const [parent, childIds] of childrenMap) {
    const node = treeMap.get(parent);
    if (node) node.children = childIds.map((c) => treeMap.get(c)!).filter(Boolean);
  }
  return treeMap;
}

function getRoots(
  edges: Array<{ source: string; target: string; relation?: string }>,
  nodeIds: Set<string>
): string[] {
  const hasParent = new Set<string>();
  for (const e of edges) {
    if (e.relation === "parent_of" || e.relation === "ancestor_of") hasParent.add(e.target);
  }
  return Array.from(nodeIds).filter((id) => !hasParent.has(id));
}

function getSubtreeWidth(node: TreeNode): number {
  if (node.children.length === 0) return NODE_WIDTH;
  const childWidths = node.children.map((c) => getSubtreeWidth(c));
  return Math.max(
    NODE_WIDTH,
    childWidths.reduce((a, b) => a + b, 0) + (node.children.length - 1) * HORIZONTAL_GAP
  );
}

function getSubtreeHeight(node: TreeNode): number {
  if (node.children.length === 0) return NODE_HEIGHT + VERTICAL_GAP;
  const maxChildHeight = Math.max(...node.children.map((c) => getSubtreeHeight(c)));
  return NODE_HEIGHT + VERTICAL_GAP + maxChildHeight;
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

function getSubtreeNodeIds(node: TreeNode): Set<string> {
  const ids = new Set<string>([node.id]);
  for (const c of node.children) {
    for (const id of getSubtreeNodeIds(c)) ids.add(id);
  }
  return ids;
}

export function computeTreeLayout(
  nodes: Array<{ id: string }>,
  edges: Array<{ source: string; target: string; relation?: string }>
): Map<string, { x: number; y: number }> {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const treeMap = buildTree(edges, nodeIds);
  let rootIds = getRoots(edges, nodeIds);

  // Sort roots: Adam first, then chronological order
  rootIds = rootIds.sort((a, b) => (ROOT_ORDER[a] ?? 999) - (ROOT_ORDER[b] ?? 999));

  const positions = new Map<string, { x: number; y: number }>();
  let offsetY = 0;
  const subtreePositions = new Map<string, { x: number; y: number }>();

  // Find max width across all subtrees for centering
  let maxSubtreeWidth = 0;
  for (const rid of rootIds) {
    const root = treeMap.get(rid);
    if (root) maxSubtreeWidth = Math.max(maxSubtreeWidth, getSubtreeWidth(root));
  }
  maxSubtreeWidth = Math.max(maxSubtreeWidth, NODE_WIDTH);

  for (const rid of rootIds) {
    const root = treeMap.get(rid);
    if (root) {
      const subPositions = new Map<string, { x: number; y: number }>();
      layoutTree(root, 0, 0, subPositions);
      const ids = getSubtreeNodeIds(root);
      const box = getBoundingBox(subPositions, ids);
      const centerOffsetX = (maxSubtreeWidth - box.width) / 2 - box.minX;

      for (const [id, p] of subPositions) {
        positions.set(id, {
          x: p.x + centerOffsetX,
          y: p.y + offsetY,
        });
      }
      offsetY += box.height + TREE_GAP;
    }
  }

  // Orphan nodes (disconnected) - stack vertically at bottom, centered
  for (const id of nodeIds) {
    if (!positions.has(id)) {
      positions.set(id, { x: maxSubtreeWidth / 2 - NODE_WIDTH / 2, y: offsetY });
      offsetY += NODE_HEIGHT + VERTICAL_GAP;
    }
  }

  return positions;
}

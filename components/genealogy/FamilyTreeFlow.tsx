"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeTypes,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { computeFamilyTreeLayout } from "@/lib/genealogy/family-tree-layout";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface TreeNode {
  id: string;
  name: string;
  arabic?: string;
  type: string;
  mentionedInQuran?: boolean;
  relation?: string;
}

interface TreeEdge {
  source: string;
  target: string;
  type: string;
}

function FamilyTreeNode({
  id,
  data,
  selected,
}: {
  id: string;
  data: { label?: unknown; arabic?: unknown; type?: unknown; mentionedInQuran?: unknown; relation?: unknown };
  selected?: boolean;
}) {
  const isProphet = data.type === "prophet";
  const inQuran = data.mentionedInQuran === true;

  return (
    <div
      className={cn(
        "rounded-md border-2 px-2 py-1.5 sm:px-3 sm:py-2 min-w-[90px] sm:min-w-[110px] text-center transition-all cursor-pointer relative",
        "bg-card shadow-sm hover:shadow-md",
        isProphet && "border-primary/70 bg-primary/5 dark:bg-primary/10 font-semibold",
        inQuran && "ring-1 ring-amber-400/50",
        selected && "ring-2 ring-primary"
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary !w-2 !h-2 !border-2 !border-background" />
      <Link href={isProphet ? `/entity/${id}` : "#"} className="block" onClick={(e) => e.stopPropagation()}>
        <div className="font-medium text-[10px] sm:text-xs truncate">{String(data.label ?? "")}</div>
        {data.arabic ? (
          <div dir="rtl" lang="ar" className="font-arabic text-[9px] sm:text-[10px] text-muted-foreground truncate">
            {String(data.arabic)}
          </div>
        ) : null}
        {data.relation ? (
          <div className="text-[9px] text-muted-foreground mt-0.5">{String(data.relation)}</div>
        ) : null}
      </Link>
      <Handle type="source" position={Position.Bottom} className="!bg-primary !w-2 !h-2 !border-2 !border-background" />
    </div>
  );
}

const nodeTypes: NodeTypes = { family: FamilyTreeNode };

export function FamilyTreeFlow({ prophetId }: { prophetId: string }) {
  const [treeData, setTreeData] = useState<{
    title: string;
    rootId: string;
    nodes: TreeNode[];
    edges: TreeEdge[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/genealogy/trees/${encodeURIComponent(prophetId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setTreeData)
      .catch(() => setTreeData(null))
      .finally(() => setLoading(false));
  }, [prophetId]);

  const { initialNodes, initialEdges } = useMemo(() => {
    if (!treeData?.nodes?.length) return { initialNodes: [], initialEdges: [] };

    const positions = computeFamilyTreeLayout(
      treeData.nodes.map((n) => ({ id: n.id })),
      treeData.edges,
      treeData.rootId
    );

    const nodes: Node[] = treeData.nodes.map((n) => ({
      id: n.id,
      type: "family",
      position: positions.get(n.id) ?? { x: 0, y: 0 },
      data: {
        label: n.name,
        arabic: n.arabic,
        type: n.type,
        mentionedInQuran: n.mentionedInQuran,
        relation: n.relation,
      },
    }));

    const edges: Edge[] = treeData.edges.map((e, i) => {
      const isDashed = e.type === "skip_generation";
      const isCollateral = e.type === "collateral";
      return {
        id: `e-${e.source}-${e.target}-${i}`,
        source: e.source,
        target: e.target,
        type: "smoothstep",
        style: {
          stroke: isCollateral ? "#a78bfa" : "#cbd5e1",
          strokeWidth: 2.5,
          strokeDasharray: isDashed || isCollateral ? (isCollateral ? "5 4" : "6 4") : undefined,
        },
      };
    });

    return { initialNodes: nodes, initialEdges: edges };
  }, [treeData]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  if (loading) {
    return (
      <div className="h-[min(350px,45vh)] sm:h-[450px] flex items-center justify-center animate-pulse text-muted-foreground text-sm">
        Loading family tree...
      </div>
    );
  }

  if (!treeData) {
    return (
      <div className="h-[min(350px,45vh)] sm:h-[450px] flex items-center justify-center text-muted-foreground text-sm px-4 text-center">
        Tree not available. View card layout below.
      </div>
    );
  }

  return (
    <div className="h-[min(400px,50vh)] sm:h-[min(500px,55vh)] md:h-[550px] lg:h-[600px] rounded-xl border bg-background overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={{ type: "smoothstep", style: { stroke: "#cbd5e1", strokeWidth: 2.5 } }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.5}
      >
        <Background />
        <Controls />
        <MiniMap
          nodeColor={(n) =>
            n.data?.type === "prophet" ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))"
          }
        />
        <Panel position="top-left" className="m-1.5 sm:m-2 bg-background/95 rounded px-2 py-1 text-[10px] sm:text-xs max-w-[85%] sm:max-w-none">
          <div className="font-medium truncate">{treeData.title}</div>
          <div className="text-muted-foreground mt-0.5 hidden sm:block">
            Solid = direct · Dashed = skip gen · Purple = collateral
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}

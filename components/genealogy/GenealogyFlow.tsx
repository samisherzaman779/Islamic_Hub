"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  type Connection,
  type Node,
  type Edge,
  type NodeTypes,
  Panel,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { GenealogyNode } from "./GenealogyNode";
import { computeTreeLayout } from "@/lib/genealogy/tree-layout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, X, Filter } from "lucide-react";
import Link from "next/link";

const nodeTypes: NodeTypes = { genealogy: GenealogyNode };

interface GenealogyNodeRaw {
  id: string;
  name: string;
  arabic?: string;
  type: "prophet" | "person";
  data: { label: string; arabic?: string; type: string; isProphet: boolean };
}

interface GenealogyEdgeRaw {
  id: string;
  source: string;
  target: string;
  relation: string;
}

export function GenealogyFlow() {
  const [rawNodes, setRawNodes] = useState<GenealogyNodeRaw[]>([]);
  const [rawEdges, setRawEdges] = useState<GenealogyEdgeRaw[]>([]);
  const [lineageBranches, setLineageBranches] = useState<Array<{ id: string; name: string; rootId: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterProphetOnly, setFilterProphetOnly] = useState(false);
  const [branchFilter, setBranchFilter] = useState<string>("all");
  const [selectedNode, setSelectedNode] = useState<GenealogyNodeRaw | null>(null);
  const [lineagePath, setLineagePath] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/genealogy")
      .then((r) => r.json())
      .then((d) => {
        setRawNodes(d.nodes ?? []);
        setRawEdges(d.edges ?? []);
        setLineageBranches(d.lineageBranches ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const { initialNodes, initialEdges } = useMemo(() => {
    if (rawNodes.length === 0 || rawEdges.length === 0) {
      return { initialNodes: [], initialEdges: [] };
    }

    const getBranchNodeIds = (rootId: string): Set<string> => {
      const ids = new Set<string>([rootId]);
      const queue = [rootId];
      while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const e of rawEdges) {
          if ((e.relation === "parent_of" || e.relation === "ancestor_of") && e.source === cur) {
            ids.add(e.target);
            queue.push(e.target);
          }
        }
      }
      return ids;
    };

    let candidateNodes = rawNodes;
    if (branchFilter !== "all") {
      const branch = lineageBranches.find((b) => b.id === branchFilter);
      if (branch) {
        const branchIds = getBranchNodeIds(branch.rootId);
        candidateNodes = rawNodes.filter((n) => branchIds.has(n.id));
      }
    }

    const filteredNodes = candidateNodes.filter((n) => {
      if (filterProphetOnly && n.type !== "prophet") return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          n.name.toLowerCase().includes(q) ||
          (n.arabic ?? "").includes(searchQuery)
        );
      }
      return true;
    });

    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    const filteredEdges = rawEdges.filter(
      (e) => nodeIds.has(e.source) && nodeIds.has(e.target)
    );

    const positions = computeTreeLayout(
      filteredNodes.map((n) => ({ id: n.id })),
      filteredEdges.map((e) => ({ source: e.source, target: e.target, relation: e.relation }))
    );

    const nodes: Node[] = filteredNodes.map((n) => ({
      id: n.id,
      type: "genealogy",
      position: positions.get(n.id) ?? { x: 0, y: 0 },
      data: {
        ...n.data,
        label: n.name,
        arabic: n.arabic,
        type: n.type,
        isProphet: n.type === "prophet",
      },
    }));

    const edges: Edge[] = filteredEdges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: "smoothstep",
    }));

    return { initialNodes: nodes, initialEdges: edges };
  }, [rawNodes, rawEdges, searchQuery, filterProphetOnly, branchFilter, lineageBranches]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds: Edge[]) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const raw = rawNodes.find((n) => n.id === node.id);
      setSelectedNode(raw ?? null);
      if (node.id) {
        fetch(`/api/genealogy/${encodeURIComponent(node.id)}`)
          .then((r) => r.json())
          .then((d) => setLineagePath(new Set((d.lineagePath ?? []).map((p: { id: string }) => p.id))))
          .catch(() => setLineagePath(new Set()));
      }
    },
    [rawNodes]
  );

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setLineagePath(new Set());
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[70vh]">
        <div className="animate-pulse text-muted-foreground">Loading genealogy...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 h-[min(calc(100vh-14rem),800px)] min-h-[400px] sm:min-h-[500px]">
      <div className="flex-1 min-w-0 min-h-[350px] sm:min-h-[400px] rounded-xl border bg-background overflow-hidden">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={1.5}
        >
          <Background />
          <Controls />
          <MiniMap nodeColor={(n: Node) => (n.data?.isProphet ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))")} />
          <Panel position="top-left" className="m-1.5 sm:m-2 flex flex-col gap-1.5 sm:gap-2 max-w-[calc(100%-1rem)]">
            <div className="relative">
              <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
              <Input
                placeholder="Search prophet..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 sm:pl-9 w-36 sm:w-48 bg-background/95 text-sm"
              />
            </div>
            <Button
              variant={filterProphetOnly ? "secondary" : "outline"}
              size="sm"
              onClick={() => setFilterProphetOnly((v) => !v)}
              className="w-fit text-xs sm:text-sm"
            >
              <Filter className="h-3 w-3 sm:h-3.5 sm:w-3.5 mr-1 sm:mr-1.5 shrink-0" />
              Prophets only
            </Button>
            {lineageBranches.length > 0 && (
              <select
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="w-full min-w-0 max-w-48 h-8 sm:h-9 rounded-md border bg-background px-2.5 sm:px-3 text-xs sm:text-sm"
              >
                <option value="all">All lineages</option>
                {lineageBranches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </Panel>
        </ReactFlow>
      </div>

      {selectedNode && (
        <aside className="w-full lg:w-80 shrink-0">
          <Card className="sticky top-4">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <h3 className="font-semibold">Details</h3>
              <Button variant="ghost" size="icon" onClick={() => setSelectedNode(null)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="font-semibold">{selectedNode.name}</p>
                {selectedNode.arabic && (
                  <p dir="rtl" lang="ar" className="font-arabic text-sm text-muted-foreground">
                    {selectedNode.arabic}
                  </p>
                )}
                <p className="text-xs text-muted-foreground capitalize mt-1">
                  {selectedNode.type}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                {selectedNode.type === "prophet" && (
                  <Button asChild size="sm" className="flex-1 min-w-0">
                    <Link href={`/prophets/genealogy/${selectedNode.id}`}>
                      View family tree →
                    </Link>
                  </Button>
                )}
                <Button asChild size="sm" variant="outline" className="flex-1 min-w-0">
                  <Link href={`/entity/${selectedNode.id}`}>
                    View profile →
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </aside>
      )}
    </div>
  );
}

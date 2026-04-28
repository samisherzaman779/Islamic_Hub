/**
 * Islamic Knowledge Graph API
 * GET /api/graph?node=id | relations=id | neighbors=id | full=1
 *
 * ?node=id returns node + neighbors + relations (enriched)
 */

import { NextResponse } from "next/server";
import { getNode, getRelations, getNeighbors, getGraphData } from "@/lib/graph/knowledge-graph";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const nodeId = searchParams.get("node");
  const relationsId = searchParams.get("relations");
  const neighborsId = searchParams.get("neighbors");
  const full = searchParams.get("full");
  const detail = searchParams.get("detail");

  try {
    if (full === "1") {
      const data = await getGraphData();
      return NextResponse.json(data);
    }

    if (nodeId) {
      const node = await getNode(nodeId);
      if (!node) return NextResponse.json({ error: "Node not found" }, { status: 404 });

      if (detail === "1") {
        const relations = await getRelations(nodeId);
        const neighbors = relations.map((r) => ({
          id: r.target.id,
          name: r.target.name,
          type: r.target.type,
          relation: r.relation,
          href: r.target.href,
        }));
        return NextResponse.json({
          node: node.name,
          type: node.type,
          arabic: node.arabic,
          href: node.href,
          neighbors,
        });
      }

      return NextResponse.json(node);
    }

    if (relationsId) {
      const relations = await getRelations(relationsId);
      return NextResponse.json({ relations });
    }

    if (neighborsId) {
      const depth = parseInt(searchParams.get("depth") ?? "1", 10);
      const { nodes, edges } = await getNeighbors(neighborsId, Math.min(depth, 3));
      return NextResponse.json({ nodes, edges });
    }

    return NextResponse.json(
      { error: "Specify node=, relations=, neighbors=, or full=1" },
      { status: 400 }
    );
  } catch (err) {
    console.error("[API] /api/graph:", err);
    return NextResponse.json(
      { error: "Graph request failed" },
      { status: 500 }
    );
  }
}

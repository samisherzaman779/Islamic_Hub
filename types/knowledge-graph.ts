/**
 * Islamic Knowledge Graph schema
 * Connects Quran, Hadith, Sahaba, Ahl al-Bayt, Scholars, Battles, Locations
 */

export type GraphNodeType =
  | "sahabi"
  | "ahl_al_bayt"
  | "prophet"
  | "miracle"
  | "quran"
  | "hadith"
  | "scholar"
  | "battle"
  | "location"
  | "topic";

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  name: string;
  arabic?: string;
  /** Optional: link to detail page */
  href?: string;
}

export interface GraphEdge {
  source: string;
  relation: string;
  target: string;
}

export interface GraphRelation {
  source: GraphNode;
  relation: string;
  target: GraphNode;
}

"use client";

import { useState, useCallback, useEffect } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useExplore } from "@/contexts/ExploreContext";
import { fetchKnowledgeGraphFull } from "@/lib/explore/knowledge-graph-full";

interface ExploreSearchProps {
  className?: string;
}

export function ExploreSearch({ className }: ExploreSearchProps) {
  const { view, searchQuery, setSearchQuery, setSelectedEntity, setView } = useExplore();
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  const handleSearch = useCallback(async () => {
    setSearchQuery(localQuery);
    if (view === "graph" && localQuery.trim().length >= 2) {
      setSearching(true);
      try {
        const data = await fetchKnowledgeGraphFull();
        const nodes = data.nodes ?? [];
        const q = localQuery.trim().toLowerCase();
        const match = nodes.find(
          (n: { id: string; name: string }) =>
            n.name?.toLowerCase().includes(q) || n.id?.toLowerCase().includes(q)
        );
        if (match) {
          setView("graph");
          setSelectedEntity({
            id: match.id,
            type: match.type ?? "unknown",
            name: match.name ?? match.id,
            arabic: match.arabic,
            href: match.href,
          });
        }
      } catch {
        /* ignore */
      } finally {
        setSearching(false);
      }
    }
  }, [localQuery, setSearchQuery, setSelectedEntity, setView, view]);

  return (
    <div className={`flex gap-2 ${className ?? ""}`}>
      <Input
        placeholder="Search entities..."
        value={localQuery}
        onChange={(e) => setLocalQuery(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        className="h-9"
        disabled={searching}
      />
      <Button size="sm" variant="secondary" onClick={handleSearch} className="h-9" disabled={searching}>
        <Search className="h-4 w-4" />
      </Button>
    </div>
  );
}

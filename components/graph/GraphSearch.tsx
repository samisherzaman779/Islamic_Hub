"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Search } from "lucide-react";
import { formatGraphNodeDisplayName } from "@/lib/islamic/salawat";

export interface GraphNodeOption {
  id: string;
  name: string;
  type: string;
  arabic?: string;
}

interface GraphSearchProps {
  nodes: GraphNodeOption[];
  onSelect: (nodeId: string) => void;
  placeholder?: string;
  className?: string;
}

export function GraphSearch({
  nodes,
  onSelect,
  placeholder = "Search entity...",
  className,
}: GraphSearchProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query.length >= 2
    ? nodes.filter(
        (n) =>
          n.name.toLowerCase().includes(query.toLowerCase()) ||
          (n.arabic ?? "").includes(query) ||
          n.id.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 10)
    : [];

  const handleSelect = useCallback(
    (id: string) => {
      onSelect(id);
      setQuery("");
      setOpen(false);
      inputRef.current?.blur();
    },
    [onSelect]
  );

  useEffect(() => {
    setOpen(query.length >= 2 && filtered.length > 0);
  }, [query, filtered.length]);

  return (
    <div className={`relative ${className ?? ""}`}>
      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => query.length >= 2 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder}
        className="pl-8"
      />
      {open && (
        <Command className="absolute top-full left-0 right-0 mt-1 z-50 border rounded-md shadow-lg bg-popover" value={query}>
          <CommandList>
            <CommandEmpty>No entity found.</CommandEmpty>
            <CommandGroup>
              {filtered.map((n) => (
                <CommandItem
                  key={n.id}
                  value={`${n.name} ${n.arabic ?? ""} ${n.id}`}
                  onSelect={() => handleSelect(n.id)}
                  onPointerDown={(e) => e.preventDefault()}
                >
                  <span className="font-medium">
                    {formatGraphNodeDisplayName({ id: n.id, type: n.type, name: n.name })}
                  </span>
                  <span className="ml-2 text-xs text-muted-foreground capitalize">
                    {n.type.replace(/_/g, " ")}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      )}
    </div>
  );
}

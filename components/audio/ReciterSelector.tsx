"use client";

import { Mic } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QURAN_RECITERS, type ReciterId } from "@/lib/audio/quran-audio";
import { useReciter } from "@/contexts/ReciterContext";
import { cn } from "@/lib/utils";

interface ReciterSelectorProps {
  className?: string;
  size?: "sm" | "default";
}

export function ReciterSelector({ className, size = "sm" }: ReciterSelectorProps) {
  const { reciter, setReciter } = useReciter();

  return (
    <Select value={reciter} onValueChange={(v) => setReciter(v as ReciterId)}>
      <SelectTrigger
        className={cn(
          "gap-1.5 min-w-[100px] sm:min-w-[140px]",
          size === "sm" && "h-8 text-xs",
          className
        )}
      >
        <Mic className="h-3.5 w-3.5 shrink-0 opacity-70" />
        <SelectValue placeholder="Reciter" />
      </SelectTrigger>
      <SelectContent>
        {QURAN_RECITERS.map((r) => (
          <SelectItem key={r.id} value={r.id}>
            {r.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

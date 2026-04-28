"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export interface GenealogyNodeData {
  label: string;
  arabic?: string;
  type: "prophet" | "person";
  isProphet: boolean;
}

function GenealogyNodeComponent(props: NodeProps) {
  const { id, data, selected } = props;
  const d = data as unknown as GenealogyNodeData;
  const isProphet = d.isProphet ?? d.type === "prophet";

  return (
    <div
      className={cn(
        "rounded-lg border-2 px-2.5 py-1.5 sm:px-4 sm:py-2 min-w-[100px] sm:min-w-[120px] md:min-w-[140px] text-center transition-all",
        "bg-card shadow-sm hover:shadow-md",
        isProphet
          ? "border-primary/60 bg-primary/5 dark:bg-primary/10"
          : "border-muted-foreground/30 bg-muted/30",
        selected && "ring-2 ring-primary ring-offset-2"
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary !w-2 !h-2" />
      <Link
        href={isProphet ? `/prophets/genealogy/${id}` : `/entity/${id}`}
        className="block hover:underline focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="font-semibold text-xs sm:text-sm truncate">{d.label}</div>
        {d.arabic && (
          <div dir="rtl" lang="ar" className="font-arabic text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
            {d.arabic}
          </div>
        )}
      </Link>
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1 block">
        {isProphet ? "Prophet" : "Person"}
      </span>
      <Handle type="source" position={Position.Bottom} className="!bg-primary !w-2 !h-2" />
    </div>
  );
}

export const GenealogyNode = memo(GenealogyNodeComponent);

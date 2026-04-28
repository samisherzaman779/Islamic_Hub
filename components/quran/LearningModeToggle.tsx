"use client";

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLearningMode, type LearningSubMode } from "@/contexts/LearningModeContext";
import { cn } from "@/lib/utils";

const SUB_MODES: { id: LearningSubMode; label: string }[] = [
  { id: "repeat", label: "Repeat After Reciter" },
  { id: "memorize", label: "Memorization (tap to reveal)" },
  { id: "test", label: "Ayah Test (fill blanks)" },
];

export function LearningModeToggle() {
  const { state, setMode, setSubMode, setSlowMode } = useLearningMode();
  const isLearning = state.mode === "learning";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-lg border bg-muted/30 p-0.5">
        <Button
          variant={state.mode === "read" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setMode("read")}
          className={cn(
            "rounded-md px-3",
            state.mode === "read" && "shadow-sm"
          )}
        >
          Read Mode
        </Button>
        <Button
          variant={state.mode === "learning" ? "secondary" : "ghost"}
          size="sm"
          onClick={() => setMode("learning")}
          className={cn(
            "rounded-md px-3",
            state.mode === "learning" && "shadow-sm"
          )}
        >
          Learning Mode
        </Button>
      </div>

      {isLearning && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1">
                {state.subMode
                  ? SUB_MODES.find((m) => m.id === state.subMode)?.label ?? "Select"
                  : "Select mode"}
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {SUB_MODES.map((m) => (
                <DropdownMenuItem
                  key={m.id ?? "null"}
                  onClick={() => setSubMode(m.id)}
                >
                  {m.label}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={state.slowMode}
                onCheckedChange={(checked) => setSlowMode(!!checked)}
              >
                Slow playback (0.75x)
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {state.subMode && (
            <span className="text-xs text-muted-foreground">
              {state.subMode === "repeat" && "Pause after each ayah"}
              {state.subMode === "memorize" && "Tap words to reveal"}
              {state.subMode === "test" && "Fill in missing words"}
              {state.slowMode && " · Slow"}
            </span>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookmarkPlus, Download } from "lucide-react";

interface ResearchNotesProps {
  type: "ayah" | "hadith" | "sahabi";
  surah?: number;
  ayah?: number | null;
  hadithRef?: string;
  sahabiId?: string;
}

export function ResearchNotes({ type, surah, ayah, hadithRef, sahabiId }: ResearchNotesProps) {
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    const key = `research-notes-${type}-${surah ?? ""}-${ayah ?? ""}-${hadithRef ?? ""}-${sahabiId ?? ""}`;
    localStorage.setItem(key, note);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleExport = () => {
    const key = `research-notes-${type}-${surah ?? ""}-${ayah ?? ""}-${hadithRef ?? ""}-${sahabiId ?? ""}`;
    const savedNote = localStorage.getItem(key);
    const text = savedNote || note;
    if (!text) return;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `research-note-${type}-${surah ?? ""}-${ayah ?? ""}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canSave = (type === "ayah" && surah && ayah) || (type === "hadith" && hadithRef) || (type === "sahabi" && sahabiId);

  return (
    <Card className="border-primary/20 dark:border-primary/30">
      <div className="p-3 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookmarkPlus className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">Research Notes</h3>
        </div>
        {canSave && (
          <Button size="sm" variant="ghost" className="h-7" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      <CardContent className="p-3">
        {canSave ? (
          <>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add your research notes..."
              className="w-full min-h-[80px] rounded-md border bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
              rows={4}
            />
            <Button
              size="sm"
              className="mt-2 w-full"
              onClick={handleSave}
              disabled={saved}
            >
              {saved ? "Saved!" : "Save Note"}
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Select an ayah, hadith, or companion to add notes.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

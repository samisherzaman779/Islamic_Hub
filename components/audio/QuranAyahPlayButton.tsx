"use client";

import { useCallback, useRef, useState } from "react";
import { Play, Pause, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPlaybackUrls, type ReciterId } from "@/lib/audio/quran-audio";
import { cn } from "@/lib/utils";

interface QuranAyahPlayButtonProps {
  surah: number;
  ayah: number;
  reciter?: ReciterId;
  size?: "sm" | "icon";
  className?: string;
}

export function QuranAyahPlayButton({
  surah,
  ayah,
  reciter = "Alafasy_128kbps",
  size = "icon",
  className,
}: QuranAyahPlayButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);

  const toggle = useCallback(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }

    setLoading(true);
    const urls = getPlaybackUrls(surah, ayah, reciter);
    let urlIndex = 0;

    if (!audioRef.current) {
      audioRef.current = new Audio();
    }

    const audio = audioRef.current;

    const playNext = () => {
      if (urlIndex >= urls.length) {
        setIsPlaying(false);
        setLoading(false);
        return;
      }
      audio.src = urls[urlIndex]!;
      audio.load();
      audio.onended = () => {
        urlIndex++;
        playNext();
      };
      audio.onerror = () => setLoading(false);
      audio.play().then(() => {
        setIsPlaying(true);
        setLoading(false);
      }).catch(() => setLoading(false));
    };

    playNext();
  }, [surah, ayah, reciter, isPlaying]);

  return (
    <Button
      variant="ghost"
      size={size}
      className={cn("h-8 w-8", className)}
      onClick={toggle}
      disabled={loading}
      aria-label={isPlaying ? "Pause recitation" : "Play recitation"}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : isPlaying ? (
        <Pause className="h-4 w-4" />
      ) : (
        <Play className="h-4 w-4" />
      )}
    </Button>
  );
}

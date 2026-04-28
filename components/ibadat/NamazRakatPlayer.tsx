"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, Square, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface NamazItem {
  arabic: string;
  urdu: string;
  english: string;
  transliteration?: string;
}

interface NamazRakatPlayerProps {
  items: NamazItem[];
  lang?: string;
  className?: string;
}

export function NamazRakatPlayer({
  items,
  lang = "ur",
  className,
}: NamazRakatPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      synthRef.current = window.speechSynthesis;
    }
    return () => {
      synthRef.current?.cancel();
    };
  }, []);

  const getArabicVoice = useCallback(() => {
    const voices = window.speechSynthesis.getVoices();
    const ar = voices.find((v) => v.lang.startsWith("ar"));
    return ar ?? voices[0] ?? null;
  }, []);

  const speak = useCallback(
    (item: NamazItem, onEnd: () => void) => {
      if (!synthRef.current || items.length === 0) return;

      synthRef.current.cancel();

      const arUtterance = new SpeechSynthesisUtterance(item.arabic);
      arUtterance.lang = "ar";
      arUtterance.rate = 0.85;
      const arVoice = getArabicVoice();
      if (arVoice) arUtterance.voice = arVoice;

      const translation = lang === "ur" ? item.urdu : item.english;
      const trUtterance = new SpeechSynthesisUtterance(translation);
      trUtterance.lang = lang === "ur" ? "ur-PK" : "en";
      trUtterance.rate = 0.9;

      arUtterance.onend = () => {
        synthRef.current?.speak(trUtterance);
      };
      trUtterance.onend = onEnd;
      trUtterance.onerror = onEnd;
      arUtterance.onerror = onEnd;

      utteranceRef.current = arUtterance;
      synthRef.current.speak(arUtterance);
    },
    [getArabicVoice, items.length, lang]
  );

  const indexRef = useRef(0);

  const playNext = useCallback(() => {
    if (indexRef.current >= items.length) {
      setIsPlaying(false);
      setLoading(false);
      return;
    }
    const item = items[indexRef.current];
    if (!item) {
      setIsPlaying(false);
      setLoading(false);
      return;
    }
    speak(item, () => {
      indexRef.current += 1;
      setCurrentIndex(indexRef.current);
      if (indexRef.current < items.length) {
        setTimeout(() => playNext(), 400);
      } else {
        setIsPlaying(false);
        setLoading(false);
      }
    });
  }, [items, speak]);

  const handlePlay = useCallback(() => {
    if (!synthRef.current || items.length === 0) return;
    if (isPlaying || loading) return;

    indexRef.current = 0;
    setLoading(true);
    setCurrentIndex(0);
    setIsPlaying(true);

    setTimeout(() => playNext(), 100);
  }, [isPlaying, loading, items, playNext]);

  const handleStop = useCallback(() => {
    synthRef.current?.cancel();
    indexRef.current = 0;
    setIsPlaying(false);
    setLoading(false);
    setCurrentIndex(0);
  }, []);

  if (items.length === 0) return null;

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={isPlaying || loading ? handleStop : handlePlay}
      className={cn("gap-1.5", className)}
      aria-label={isPlaying || loading ? "Stop" : "Play this rakat"}
    >
      {loading || isPlaying ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Stop
        </>
      ) : (
        <>
          <Volume2 className="h-4 w-4" />
          Play Rakat
        </>
      )}
    </Button>
  );
}

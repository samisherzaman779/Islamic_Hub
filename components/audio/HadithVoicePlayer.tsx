"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, Pause, Square, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HadithVoicePlayerProps {
  /** Arabic text - read first */
  arabic?: string;
  /** Translation text - read after Arabic */
  translation?: string;
  /** @deprecated Use arabic + translation instead */
  text?: string;
  lang?: string;
  className?: string;
  /** Called when playback completes (for auto-advance) */
  onComplete?: () => void;
  /** Auto-start playback when mounted (for guided mode) */
  autoPlay?: boolean;
  /** If true, only speak Arabic (Namaz visual guide — no Urdu/English TTS). */
  arabicOnly?: boolean;
  /** Namaz visual guide: Arabic-only button copy, never queue translation audio. */
  namazVisualGuide?: boolean;
}

export function HadithVoicePlayer({
  arabic = "",
  translation = "",
  text,
  lang = "en",
  className,
  onComplete,
  autoPlay = false,
  arabicOnly = false,
  namazVisualGuide = false,
}: HadithVoicePlayerProps) {
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [supported, setSupported] = useState(true);
  const [voicesReady, setVoicesReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unsupportedMessage, setUnsupportedMessage] = useState<string | null>(null);

  // Wait for voices to load (Chrome/Edge often return [] until onvoiceschanged).
  // Safari/Edge may start with speechSynthesis paused — resume() is required.
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      setUnsupportedMessage("Voice narration is not supported in this browser.");
      return;
    }
    synthRef.current = window.speechSynthesis;

    const checkVoices = () => {
      try {
        window.speechSynthesis.resume?.();
      } catch {
        /* ignore */
      }
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        setVoicesReady(true);
        return true;
      }
      return false;
    };

    if (!checkVoices()) {
      window.speechSynthesis.onvoiceschanged = () => {
        checkVoices();
      };
      setTimeout(checkVoices, 100);
      setTimeout(checkVoices, 500);
    }

    // Poll: some Windows builds never fire onvoiceschanged with length > 0 until speak();
    // still allow TTS with default voice after a short wait.
    let attempts = 0;
    const poll = setInterval(() => {
      attempts += 1;
      if (checkVoices()) {
        clearInterval(poll);
        return;
      }
      if (attempts >= 25) {
        setVoicesReady(true);
        clearInterval(poll);
      }
    }, 120);

    const fallback = setTimeout(() => setVoicesReady(true), 2000);

    return () => {
      clearInterval(poll);
      clearTimeout(fallback);
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const getArabicVoice = useCallback((): { voice: SpeechSynthesisVoice | null; isFallback: boolean } => {
    const voices = window.speechSynthesis.getVoices();
    const arPatterns = ["ar-SA", "ar-EG", "ar-AE", "ar-XA", "ar"];
    for (const p of arPatterns) {
      const v = voices.find((x) => x.lang === p || x.lang.startsWith(p + "-"));
      if (v) return { voice: v, isFallback: false };
    }
    const arByLang = voices.find((v) => v.lang.toLowerCase().startsWith("ar"));
    if (arByLang) return { voice: arByLang, isFallback: false };
    const arByName = voices.find((v) => /arabic|عربي/i.test(v.name));
    if (arByName) return { voice: arByName, isFallback: false };
    const defaultVoice = voices[0] ?? null;
    return { voice: defaultVoice, isFallback: !!defaultVoice };
  }, []);

  const stop = useCallback(() => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsPlaying(false);
      setLoading(false);
      setError(null);
    }
  }, []);

  const toggle = useCallback(() => {
    if (!synthRef.current || !voicesReady) return;

    const arabicText = arabic?.trim() ?? "";
    const translationText =
      namazVisualGuide || arabicOnly ? "" : (translation?.trim() ?? "");
    const legacyText = text?.trim() ?? "";
    const hasContent = arabicText || translationText || legacyText;

    if (!hasContent) return;

    if (isPlaying || loading) {
      stop();
      return;
    }

    setError(null);
    setLoading(true);

    const synth = synthRef.current!;
    synth.resume?.();
    synth.cancel();

    const handleError = (err: string) => {
      setError(err);
      setIsPlaying(false);
      setLoading(false);
    };

    const done = () => {
      setIsPlaying(false);
      setLoading(false);
      onComplete?.();
    };

    /** Speech has been queued; show playing state (not stuck on "Loading voice...") */
    const started = () => {
      setLoading(false);
      setIsPlaying(true);
    };

    if (arabicOnly || namazVisualGuide) {
      if (arabicText) {
        const { voice: arVoice } = getArabicVoice();
        const arUtterance = new SpeechSynthesisUtterance(arabicText);
        arUtterance.lang = "ar";
        arUtterance.rate = 0.85;
        if (arVoice) arUtterance.voice = arVoice;
        arUtterance.onend = done;
        arUtterance.onerror = () => handleError("Failed to play Arabic.");
        synth.speak(arUtterance);
        started();
      } else {
        setLoading(false);
      }
      return;
    }

    if (arabicText && translationText && !namazVisualGuide) {
      const { voice: arVoice } = getArabicVoice();
      const arUtterance = new SpeechSynthesisUtterance(arabicText);
      arUtterance.lang = "ar";
      arUtterance.rate = 0.85;
      if (arVoice) arUtterance.voice = arVoice;
      arUtterance.onend = () => {
        const trUtterance = new SpeechSynthesisUtterance(translationText);
        trUtterance.lang = lang === "ur" ? "ur-PK" : "en";
        trUtterance.rate = 0.9;
        trUtterance.onend = done;
        trUtterance.onerror = () => handleError("Failed to play translation.");
        synth.speak(trUtterance);
      };
      arUtterance.onerror = () => handleError("Failed to play Arabic.");
      synth.speak(arUtterance);
      started();
    } else if (legacyText) {
      const u = new SpeechSynthesisUtterance(legacyText);
      u.lang = lang === "ur" ? "ur-PK" : lang === "ar" ? "ar" : "en";
      u.rate = 0.9;
      if (lang === "ar") {
        const { voice: arVoice } = getArabicVoice();
        if (arVoice) u.voice = arVoice;
      }
      u.onend = done;
      u.onerror = () => handleError("Failed to play audio.");
      synth.speak(u);
      started();
    } else if (arabicText) {
      const { voice: arVoice } = getArabicVoice();
      const arUtterance = new SpeechSynthesisUtterance(arabicText);
      arUtterance.lang = "ar";
      arUtterance.rate = 0.85;
      if (arVoice) arUtterance.voice = arVoice;
      arUtterance.onend = done;
      arUtterance.onerror = () => handleError("Failed to play Arabic.");
      synth.speak(arUtterance);
      started();
    } else if (translationText) {
      const trUtterance = new SpeechSynthesisUtterance(translationText);
      trUtterance.lang = lang === "ur" ? "ur-PK" : "en";
      trUtterance.rate = 0.9;
      trUtterance.onend = done;
      trUtterance.onerror = () => handleError("Failed to play translation.");
      synth.speak(trUtterance);
      started();
    } else {
      setLoading(false);
    }
  }, [arabic, translation, text, lang, arabicOnly, namazVisualGuide, isPlaying, loading, voicesReady, getArabicVoice, stop, onComplete]);

  const handleRetry = useCallback(() => {
    setError(null);
    toggle();
  }, [toggle]);

  useEffect(() => {
    return () => {
      if (synthRef.current) synthRef.current.cancel();
    };
  }, []);

  const autoPlayedRef = useRef(false);
  const prevContentRef = useRef("");
  const arabicOnlyPlayback = arabicOnly || namazVisualGuide;
  useEffect(() => {
    const content = arabicOnlyPlayback
      ? (arabic?.trim() ?? "")
      : (arabic?.trim() || translation?.trim() || text?.trim()) ?? "";
    if (content !== prevContentRef.current) {
      prevContentRef.current = content;
      autoPlayedRef.current = false;
    }
    if (autoPlay && voicesReady && content && !autoPlayedRef.current) {
      autoPlayedRef.current = true;
      toggle();
    }
    if (!autoPlay) autoPlayedRef.current = false;
  }, [autoPlay, voicesReady, arabic, translation, text, toggle, arabicOnlyPlayback]);

  if (!supported) {
    return (
      <p className={cn("text-sm text-muted-foreground", className)}>
        {unsupportedMessage}
      </p>
    );
  }

  const hasContent = arabicOnlyPlayback
    ? !!(arabic?.trim())
    : !!((arabic?.trim() || translation?.trim() || text?.trim()) ?? "");

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={toggle}
          disabled={!hasContent || !voicesReady}
          className="gap-1.5"
          aria-label={
            isPlaying
              ? "Pause"
              : arabicOnlyPlayback
                ? "Play Arabic only"
                : "Play"
          }
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading voice...
            </>
          ) : isPlaying ? (
            <>
              <Pause className="h-4 w-4" />
              Pause
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4" />
              {arabicOnlyPlayback ? "Play Arabic" : "Listen to Hadith"}
            </>
          )}
        </Button>
        {(isPlaying || loading) && (
          <Button variant="ghost" size="sm" onClick={stop} aria-label="Stop">
            <Square className="h-4 w-4" />
          </Button>
        )}
      </div>
      {error && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-destructive">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetry}
            className="gap-1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}

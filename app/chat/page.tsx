"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/layout/Container";
import { SuggestedQueries } from "@/components/chat/SuggestedQueries";
import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { useChatContext, type ChatMessage } from "@/contexts/ChatContext";
import { cn } from "@/lib/utils";
import type { ChatCitation, ChatSource } from "@/types/chat";
import type { ChatUiLanguage } from "@/lib/chat/language";
import type { AnswerMode } from "@/lib/agents";
import { hrefForChatRef } from "@/lib/references/chat-source-href";
import { LinkifiedAnswerText } from "@/components/chat/LinkifiedAnswerText";

export default function ChatPage() {
  const {
    messages,
    setMessages,
    input,
    setInput,
    loading,
    setLoading,
    error,
    setError,
  } = useChatContext();
  const scrollRef = useRef<HTMLDivElement>(null);
  const didMountRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("q");
      if (q) setInput(q);
    }
  }, [setInput]);

  /** Scroll the thread container only — never scrollIntoView (it can scroll outer `main` and jump). */
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const id = requestAnimationFrame(() => {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: didMountRef.current ? "smooth" : "auto",
      });
      didMountRef.current = true;
    });
    return () => cancelAnimationFrame(id);
  }, [messages, loading]);

  async function submitQuery(
    overrideQuery?: string,
    isRetry?: boolean,
    threadOverride?: ChatMessage[],
    opts?: { answerMode?: AnswerMode }
  ) {
    const text = (overrideQuery ?? input).trim();
    if (!text || loading) return;

    let threadForApi: ChatMessage[];

    if (!isRetry) {
      const userMessage: ChatMessage = { role: "user", content: text };
      threadForApi = [...messages, userMessage];
      setMessages(threadForApi);
      setInput("");
    } else {
      threadForApi = threadOverride ?? messages;
    }

    setLoading(true);
    setError(null);

    const answerMode: AnswerMode = opts?.answerMode ?? "default";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          messages: threadForApi,
          answerMode,
        }),
      });

      const data = (await res.json()) as {
        answer?: string;
        citations?: ChatCitation[];
        sources?: ChatSource[];
        language?: ChatUiLanguage;
        error?: string;
        lowConfidence?: boolean;
        warning?: string;
        topicFallback?: boolean;
      };

      const assistantMsg: ChatMessage = {
        role: "assistant",
        content:
          data.answer ??
          data.error ??
          "Something went wrong. Please try again.",
        citations: data.citations ?? [],
        sources: data.sources ?? [],
        language: data.language,
        lowConfidence: data.lowConfidence,
        warning: data.warning,
        topicFallback: data.topicFallback,
      };

      if (!res.ok) {
        setError(data.error ?? "Request failed");
        setMessages((prev) => [...prev, assistantMsg]);
        return;
      }

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setError("Failed to connect. Please try again.");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Something went wrong. Please try again.",
          citations: [],
          sources: [],
          language: "en",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitQuery(undefined, false, undefined, { answerMode: "default" });
  }

  function refineAt(assistantIndex: number, mode: "simple" | "detailed") {
    const thread = messages.slice(0, assistantIndex);
    const lastUser = [...thread].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    setMessages(thread);
    submitQuery(lastUser.content, true, thread, { answerMode: mode });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submitQuery(undefined, false, undefined, { answerMode: "default" });
    }
  }

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden">
      {/* Fills the PageTransition / app main row; single scroll: thread only */}
      <section
        className="shrink-0 border-b border-border/50 bg-gradient-hero/80 px-0 pb-3 pt-1 backdrop-blur-sm transition-theme sm:pt-2"
        aria-label="AI Scholar header"
      >
        <Container maxWidth="lg" className="pt-1">
          <div className="flex items-start gap-3 sm:items-center sm:gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-sm sm:h-12 sm:w-12">
              <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-bold tracking-tight sm:text-2xl">AI Scholar</h1>
              <p className="text-xs leading-snug text-muted-foreground sm:text-sm sm:leading-normal">
                Ask about Quran, Hadith, and worship (ibadat). Answers use only material indexed
                on this platform.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className={cn(
          "min-h-0 flex-1 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch]",
          "scroll-smooth [scrollbar-gutter:stable] px-0 py-3 sm:py-4"
        )}
      >
        <Container maxWidth="lg" className="space-y-4">
          {messages.length === 0 && !loading && (
            <div className="rounded-lg border border-dashed border-primary/20 bg-card/30 p-3 sm:p-4">
              <p className="mb-2 text-xs font-medium text-muted-foreground sm:text-sm">Suggested</p>
              <SuggestedQueries onSelect={(q) => setInput(q)} />
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageBubble
              key={i}
              message={msg}
              showRefine={
                msg.role === "assistant" &&
                i === messages.length - 1 &&
                !loading
              }
              onRefine={(mode) => refineAt(i, mode)}
            />
          ))}

          {loading && <TypingIndicator />}

          {error && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3">
              <p className="text-sm text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => {
                  setError(null);
                  const lastUser = [...messages]
                    .reverse()
                    .find((m) => m.role === "user");
                  if (lastUser) {
                    const trimmed = messages.slice(0, -1);
                    setMessages(trimmed);
                    submitQuery(lastUser.content, true, trimmed, {
                      answerMode: "default",
                    });
                  }
                }}
              >
                Retry
              </Button>
            </div>
          )}
        </Container>
      </div>

      <div className="shrink-0 border-t border-border/60 bg-background/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-4px_24px_-4px_rgba(0,0,0,0.06)] backdrop-blur-md supports-[backdrop-filter]:bg-background/85 dark:shadow-[0_-4px_24px_-8px_rgba(0,0,0,0.35)]">
        <form onSubmit={handleSubmit} className="w-full min-w-0">
          <Container maxWidth="lg" className="px-3 pb-1 pt-0 sm:px-6">
            <div className="flex gap-2 sm:gap-3">
              <Input
                placeholder="Ask about Quran or Hadith… / …قرآن یا حدیث کے بارے میں سوال پوچھیں"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                className="h-12 min-h-12 flex-1 text-base shadow-sm"
                autoComplete="off"
              />
              <Button
                type="submit"
                size="icon"
                disabled={loading || !input.trim()}
                className="h-12 w-12 shrink-0"
                aria-label="Send"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
            {messages.length > 0 && (
              <div className="mt-3 max-h-[7.5rem] overflow-y-auto sm:max-h-none">
                <p className="mb-1.5 text-xs text-muted-foreground">Suggested</p>
                <SuggestedQueries onSelect={(q) => setInput(q)} />
              </div>
            )}
          </Container>
        </form>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start" aria-live="polite" aria-busy="true">
      <div className="flex items-center gap-1 rounded-xl border border-border/60 bg-muted/40 px-4 py-3 shadow-sm">
        <span className="sr-only">Assistant is typing</span>
        <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
      </div>
    </div>
  );
}

function messageDir(lang: ChatUiLanguage | undefined, isUser: boolean): "rtl" | "ltr" {
  if (isUser) return "rtl";
  if (lang === "ar" || lang === "ur") return "rtl";
  return "ltr";
}

function MessageBubble({
  message,
  showRefine,
  onRefine,
}: {
  message: ChatMessage;
  showRefine?: boolean;
  onRefine?: (mode: "simple" | "detailed") => void;
}) {
  const isUser = message.role === "user";
  const dir = messageDir(message.language, isUser);

  return (
    <div className={isUser ? "flex justify-end" : "flex justify-start"}>
      <div
        className={cn(
          isUser
            ? "max-w-[min(100%,20rem)] rounded-2xl bg-primary/15 px-3 py-2.5 shadow-sm sm:max-w-[min(100%,24rem)]"
            : "w-full min-w-0 sm:max-w-[min(100%,42rem)]"
        )}
      >
        {isUser ? (
          <p className="text-sm leading-relaxed" dir="auto" lang="und">
            {message.content}
          </p>
        ) : (
          <AssistantMessage
            message={message}
            dir={dir}
            showRefine={showRefine}
            onRefine={onRefine}
          />
        )}
      </div>
    </div>
  );
}

function AssistantMessage({
  message,
  dir,
  showRefine,
  onRefine,
}: {
  message: ChatMessage;
  dir: "rtl" | "ltr";
  showRefine?: boolean;
  onRefine?: (mode: "simple" | "detailed") => void;
}) {
  const { language } = useTranslationLanguage();
  const { content, citations, sources } = message;
  const hasRefs = (sources?.length ?? 0) > 0 || (citations?.length ?? 0) > 0;
  const refTitle = dir === "rtl" ? "📚 حوالہ جات" : "📚 References";

  return (
    <Card className="overflow-hidden border-border/60 shadow-md transition-shadow hover:shadow-lg dark:hover:shadow-glow-sm">
      <CardHeader className="space-y-2 pb-2 sm:space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
          <CardTitle className="text-base sm:text-lg">
            {dir === "rtl" ? "📖 جواب" : "📖 Answer"}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-1">
            {showRefine && onRefine && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => onRefine("simple")}
                >
                  {dir === "rtl" ? "آسان وضاحت" : "Explain Simply"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs"
                  onClick={() => onRefine("detailed")}
                >
                  {dir === "rtl" ? "مزید تفصیل" : "More Detail"}
                </Button>
              </>
            )}
            <CopyButton text={content} />
          </div>
        </div>
        {message.topicFallback && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            {dir === "rtl"
              ? "عام اسلامی تعلیمات پر مبنی خلاصہ — تفصیلی حوالوں کے لیے ڈیٹابیس تلاش کریں۔"
              : "Summary from general Islamic teaching — search the app for database-backed citations."}
          </p>
        )}
        {message.lowConfidence && (
          <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
            {dir === "rtl"
              ? "⚠️ اعتماد کم — حوالے ضرور چیک کریں۔"
              : "⚠️ Low confidence — please verify citations."}
          </p>
        )}
        {message.warning && (
          <p className="text-xs text-muted-foreground border-l-2 border-primary/40 pl-2">
            {message.warning}
          </p>
        )}
        {sources && sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {sources.map((s, i) => {
              const href = hrefForChatRef(s.type, s.ref);
              const variant =
                s.type === "quran"
                  ? "quran"
                  : s.type === "ibadat"
                    ? "ibadat"
                    : s.type === "knowledge"
                      ? "knowledge"
                      : "hadith";
              const kind =
                s.type === "quran"
                  ? "Quran"
                  : s.type === "ibadat"
                    ? "Ibadat"
                    : s.type === "knowledge"
                      ? "Info"
                      : "Hadith";
              const label = `${kind} · ${s.ref}`;
              if (!href) {
                return (
                  <Badge key={`${s.ref}-${i}`} variant={variant} className="text-xs font-normal">
                    {label}
                  </Badge>
                );
              }
              return (
                <Link
                  key={`${s.ref}-${i}`}
                  href={href}
                  scroll={false}
                  className="inline-block max-w-full rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  <Badge variant={variant} className="cursor-pointer text-xs font-normal">
                    {label}
                  </Badge>
                </Link>
              );
            })}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div
          className={cn(
            "prose prose-sm max-w-none dark:prose-invert sm:prose-base prose-p:leading-relaxed",
            dir === "rtl" && "text-right"
          )}
          dir={dir}
          lang={dir === "rtl" ? "ur" : "en"}
        >
          <div className="min-w-0">
            <LinkifiedAnswerText text={content} />
          </div>
        </div>
        {hasRefs && (
          <div className="space-y-3 border-t border-border/50 pt-4 sm:space-y-4">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">{refTitle}</h3>
            {(citations?.length ?? 0) > 0 ? (
              (citations ?? []).map((citation, i) => (
                <CitationCard key={i} citation={citation} uiLang={language} />
              ))
            ) : (
              <p className="text-xs text-muted-foreground">
                {dir === "rtl"
                  ? "اوپر مختصر حوالے دیکھیں۔"
                  : "See short references above."}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Button variant="ghost" size="icon" onClick={handleCopy} type="button">
      {copied ? (
        <Check className="h-4 w-4 text-green-600" />
      ) : (
        <Copy className="h-4 w-4" />
      )}
    </Button>
  );
}

function CitationCard({
  citation,
  uiLang,
}: {
  citation: ChatCitation;
  uiLang: string;
}) {
  const isQuran = citation.type === "quran";
  const isIbadat = citation.type === "ibadat";
  const isKnowledge = citation.type === "knowledge";
  const [copied, setCopied] = useState(false);

  const showUrdu = uiLang === "urdu" || !citation.english_translation;
  const showEnglish = uiLang === "english" && !!citation.english_translation;
  const displayTranslation = showUrdu
    ? citation.urdu_translation
    : showEnglish
      ? citation.english_translation
      : citation.urdu_translation;

  const copyText = [
    citation.ref,
    citation.arabic,
    citation.urdu_translation,
    citation.english_translation,
  ]
    .filter(Boolean)
    .join("\n\n");

  async function handleCopy() {
    await navigator.clipboard.writeText(copyText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const openHref = hrefForChatRef(citation.type, citation.ref);
  const openLabel =
    isQuran ? "Quran" : isIbadat ? "Guide" : isKnowledge ? "Open" : "Hadith";

  return (
    <Card className="border-border/50 shadow-sm transition-shadow hover:shadow-md dark:hover:shadow-glow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-col gap-2 text-base sm:flex-row sm:items-center sm:justify-between sm:gap-2">
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            {openHref ? (
              <Link
                href={openHref}
                scroll={false}
                className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-2 rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Badge
                  variant={
                    isQuran ? "quran" : isIbadat ? "ibadat" : isKnowledge ? "knowledge" : "hadith"
                  }
                >
                  {isQuran ? "قرآن" : isIbadat ? "عبادت" : isKnowledge ? "Info" : "حدیث"}
                </Badge>
                <span className="min-w-0 break-words font-mono text-sm font-normal text-primary underline-offset-4 hover:underline sm:text-base">
                  {citation.ref}
                </span>
              </Link>
            ) : (
              <>
                <Badge
                  variant={
                    isQuran ? "quran" : isIbadat ? "ibadat" : isKnowledge ? "knowledge" : "hadith"
                  }
                >
                  {isQuran ? "قرآن" : isIbadat ? "عبادت" : isKnowledge ? "Info" : "حدیث"}
                </Badge>
                <span className="min-w-0 break-words font-mono text-sm font-normal sm:text-base">
                  {citation.ref}
                </span>
              </>
            )}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {openHref && (
              <Button variant="outline" size="sm" className="h-8 text-xs" asChild>
                <Link href={openHref} scroll={false}>
                  {openLabel}
                </Link>
              </Button>
            )}
            <Button variant="ghost" size="icon" className="shrink-0" onClick={handleCopy} type="button">
              {copied ? (
                <Check className="h-4 w-4 text-green-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {citation.arabic && (
          <div
            dir="rtl"
            lang="ar"
            className="font-arabic arabic-readable text-xl text-[var(--arabic)]"
          >
            {citation.arabic}
          </div>
        )}
        {displayTranslation && (
          <div
            dir={showEnglish ? "ltr" : "rtl"}
            lang={showEnglish ? "en" : "ur"}
            className={cn(
              "translation-readable text-muted-foreground text-sm sm:text-base",
              showEnglish && "italic"
            )}
          >
            {displayTranslation}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

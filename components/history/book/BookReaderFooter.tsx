"use client";

import { useTranslationLanguage } from "@/contexts/TranslationContext";
import { Separator } from "@/components/ui/separator";
import { archiveLinkLabel, sourceDisclaimerBody } from "@/lib/history/book-reader-i18n";
import type { BookManifest, BookNode } from "@/types/history-book";

export function BookReaderFooter({ manifest, node }: { manifest: BookManifest; node: BookNode }) {
  const { language } = useTranslationLanguage();
  return (
    <>
      <Separator className="my-8 max-w-[72ch]" />
      <p
        className="max-w-[72ch] text-xs leading-relaxed text-muted-foreground"
        dir={language === "urdu" ? "rtl" : "ltr"}
        lang={language === "urdu" ? "ur" : "en"}
      >
        {sourceDisclaimerBody(manifest, language)}
      </p>
      {node.archivePageUrl ? (
        <p className="mt-3 max-w-[72ch] text-xs" dir="ltr">
          <a
            href={node.archivePageUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="text-primary underline-offset-2 hover:underline"
          >
            {archiveLinkLabel(language)}
          </a>
        </p>
      ) : null}
    </>
  );
}

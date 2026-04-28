import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BookReaderBackLink } from "@/components/history/book/BookReaderBackLink";
import { BookReaderClient } from "@/components/history/book/BookReaderClient";
import { BookReaderFooter } from "@/components/history/book/BookReaderFooter";
import { BookReaderPageHeader } from "@/components/history/book/BookReaderPageHeader";
import { BookReaderSectionBody } from "@/components/history/book/BookReaderSectionBody";
import { getHistoryById } from "@/lib/history/load-entries";
import {
  getFirstReadableDescendantId,
  getReadableNodeOrder,
  getTocTree,
  toReaderPath,
} from "@/lib/history/book-manifest";
import { getBookNeighbors, getBookNode, loadBookManifest } from "@/lib/history/book-manifest.server";

type Props = { params: Promise<{ slug?: string[] }> };

export const revalidate = 3600;

export async function generateStaticParams() {
  const manifest = await loadBookManifest();
  const ids = getReadableNodeOrder(manifest);
  return ids.map((id) => ({ slug: [id] }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const raw = slug?.[0];
  if (!raw) {
    return { title: "Tareekh al-Khulafa" };
  }
  const id = decodeURIComponent(raw);
  const node = await getBookNode(id);
  const m = await loadBookManifest();
  if (!node) return { title: m.title };
  if (node.sourceEntryId) {
    const e = await getHistoryById(node.sourceEntryId);
    if (e) {
      return {
        title: `${node.title} — ${e.name} | ${m.title}`,
        description: e.summary_en?.slice(0, 160) ?? e.summary_urdu?.slice(0, 160),
      };
    }
  }
  return { title: `${node.title} | ${m.title}` };
}

export default async function HistoryReadPage({ params }: Props) {
  const { slug } = await params;
  const manifest = await loadBookManifest();

  const raw = slug?.[0];
  if (!raw) {
    const order = getReadableNodeOrder(manifest);
    const first = order[0];
    if (first) redirect(toReaderPath(first));
    notFound();
  }

  const id = decodeURIComponent(raw);
  const node = await getBookNode(id);
  if (!node) notFound();

  if (node.isReadable === false || node.segment === "group") {
    const d = getFirstReadableDescendantId(manifest, id);
    if (d) redirect(toReaderPath(d));
    notFound();
  }

  const entry = node.sourceEntryId ? await getHistoryById(node.sourceEntryId) : null;
  if (node.segment !== "front" && node.sourceEntryId && !entry) notFound();

  const { prev, next } = await getBookNeighbors(id);
  const toc = getTocTree(manifest);

  return (
    <BookReaderClient manifest={manifest} toc={toc} currentId={id} prevId={prev} nextId={next}>
      <BookReaderBackLink />
      <BookReaderPageHeader manifest={manifest} node={node} entry={entry} />

      <article
        className="book-paper max-w-[72ch] rounded-xl border border-border/40 bg-card/20 px-4 py-6 sm:px-7 sm:py-8"
        aria-labelledby="section-title"
      >
        <BookReaderSectionBody node={node} entry={entry} />
      </article>

      <BookReaderFooter manifest={manifest} node={node} />
    </BookReaderClient>
  );
}

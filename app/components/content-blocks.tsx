import type { RichTextSpan } from "@/lib/blocks";
import { renderRichText } from "./render-rich-text";

/** The block shape shared by posts, projects and published works. */
export type ContentBlock = {
  type: string;
  richText?: RichTextSpan[];
  imageUrl?: string | null;
  caption?: string;
};

type Group =
  | { kind: "single"; block: ContentBlock }
  | { kind: "ul"; items: ContentBlock[] }
  | { kind: "ol"; items: ContentBlock[] };

/** Consecutive list items become one <ul> or <ol>. */
function groupBlocks(blocks: ContentBlock[]): Group[] {
  const groups: Group[] = [];

  for (const block of blocks) {
    const listKind =
      block.type === "bulleted_list_item"
        ? "ul"
        : block.type === "numbered_list_item"
          ? "ol"
          : null;

    if (listKind) {
      const last = groups[groups.length - 1];
      if (last && last.kind === listKind) {
        last.items.push(block);
      } else {
        groups.push({ kind: listKind, items: [block] });
      }
    } else {
      groups.push({ kind: "single", block });
    }
  }

  return groups;
}

/**
 * The light card that holds a post, project or published work: headings,
 * paragraphs, lists, quotes and images.
 */
export default function ContentBlocks({
  blocks,
  fallbackAlt,
}: {
  blocks: ContentBlock[];
  fallbackAlt: string;
}) {
  const groups = groupBlocks(blocks);
  // The opening paragraph is set a little larger.
  const firstParagraphIndex = groups.findIndex(
    (g) =>
      g.kind === "single" &&
      g.block.type === "paragraph" &&
      (g.block.richText?.length ?? 0) > 0,
  );

  return (
    <div className="relative overflow-hidden rounded-[28px] bg-card px-6 py-12 shadow-[0_30px_80px_rgb(46_40_64/0.25)] sm:px-12 md:px-20 md:py-[72px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[url(/bg-paper-texture.avif)] bg-cover opacity-5 mix-blend-multiply"
      />

      <div className="content-blocks relative text-[18px] leading-[1.85] text-body">
        {groups.map((group, i) => {
          if (group.kind !== "single") {
            const ListTag = group.kind;
            return (
              <ListTag
                key={i}
                className={`mb-6 space-y-2 ${group.kind === "ol" ? "list-decimal pl-7" : ""}`}
              >
                {group.items.map((item, j) => (
                  <li key={j}>{renderRichText(item.richText ?? [])}</li>
                ))}
              </ListTag>
            );
          }

          const block = group.block;
          const richText = block.richText ?? [];

          if (block.type === "heading_1") {
            return (
              <h2
                key={i}
                className="mb-5 mt-14 font-serif text-4xl leading-tight text-dusk first:mt-0 md:text-[40px]"
              >
                {renderRichText(richText)}
              </h2>
            );
          }

          if (block.type === "heading_2") {
            return (
              <h3
                key={i}
                className="mb-4 mt-11 font-serif text-3xl leading-snug text-dusk first:mt-0"
              >
                {renderRichText(richText)}
              </h3>
            );
          }

          if (block.type === "heading_3") {
            return (
              <h4
                key={i}
                className="mb-3.5 mt-9 font-serif text-2xl text-dusk first:mt-0"
              >
                {renderRichText(richText)}
              </h4>
            );
          }

          if (block.type === "quote") {
            return (
              <blockquote
                key={i}
                className="relative my-12 rounded-[20px] bg-mist py-8 pl-16 pr-8 font-serif text-2xl italic leading-normal text-dusk md:pl-[72px] md:pr-10"
              >
                <span
                  aria-hidden="true"
                  className="absolute left-6 top-2 text-[80px] leading-none text-lavender"
                >
                  “
                </span>
                {renderRichText(richText)}
              </blockquote>
            );
          }

          if (block.type === "image" && block.imageUrl) {
            return (
              <figure key={i} className="my-12 md:-mx-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={block.imageUrl}
                  alt={block.caption || fallbackAlt}
                  className="w-full rounded-[20px] object-cover"
                />
                {block.caption ? (
                  <figcaption className="mt-3.5 text-center font-serif text-[15px] italic text-muted">
                    {block.caption}
                  </figcaption>
                ) : null}
              </figure>
            );
          }

          if (block.type !== "paragraph" || richText.length === 0) {
            return null;
          }

          return (
            <p
              key={i}
              className={
                i === firstParagraphIndex
                  ? "mb-6 text-[21px] leading-[1.75] text-dusk"
                  : "mb-6"
              }
            >
              {renderRichText(richText)}
            </p>
          );
        })}

        <svg
          aria-hidden="true"
          width="120"
          height="24"
          viewBox="0 0 120 24"
          fill="none"
          className="mx-auto mt-14 block"
        >
          <circle cx="20" cy="12" r="3" fill="#B9A8E0" />
          <circle cx="60" cy="12" r="4" fill="#E7E3A6" stroke="#66548F" />
          <circle cx="100" cy="12" r="3" fill="#B9A8E0" />
        </svg>
      </div>
    </div>
  );
}

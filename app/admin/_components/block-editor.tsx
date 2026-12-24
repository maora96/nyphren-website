"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { newBlockId, type BlockType, type StoredBlock } from "@/lib/blocks";
import { uploadImage } from "./upload";

/* ------------------------------------------------------------------ */
/* Block types                                                          */
/* ------------------------------------------------------------------ */

type BlockOption = {
  type: BlockType;
  label: string;
  icon: string;
  shortcut?: string;
};

const BLOCK_OPTIONS: BlockOption[] = [
  { type: "paragraph", label: "Text", icon: "¶" },
  { type: "heading_1", label: "Heading 1", icon: "H1", shortcut: "#" },
  { type: "heading_2", label: "Heading 2", icon: "H2", shortcut: "##" },
  { type: "heading_3", label: "Heading 3", icon: "H3", shortcut: "###" },
  { type: "bulleted_list_item", label: "Bulleted list", icon: "•", shortcut: "-" },
  { type: "numbered_list_item", label: "Numbered list", icon: "1.", shortcut: "1." },
  { type: "quote", label: "Quote", icon: "“", shortcut: ">" },
  { type: "image", label: "Image", icon: "▣" },
];

const PLACEHOLDERS: Record<BlockType, string> = {
  paragraph: "Type / for blocks, or click +",
  heading_1: "Heading 1",
  heading_2: "Heading 2",
  heading_3: "Heading 3",
  bulleted_list_item: "List",
  numbered_list_item: "List",
  quote: "Quote",
  image: "",
};

const TEXT_STYLES: Record<BlockType, string> = {
  paragraph: "text-[18px] leading-[1.85] text-body",
  heading_1: "mt-6 font-serif text-[34px] leading-tight text-dusk",
  heading_2: "mt-5 font-serif text-[28px] leading-tight text-dusk",
  heading_3: "mt-4 font-serif text-[22px] leading-snug text-dusk",
  bulleted_list_item: "text-[18px] leading-[1.85] text-body",
  numbered_list_item: "text-[18px] leading-[1.85] text-body",
  quote:
    "border-l-4 border-lavender pl-4 font-serif text-[20px] italic leading-relaxed text-body",
  image: "",
};

const isList = (type: BlockType) =>
  type === "bulleted_list_item" || type === "numbered_list_item";

/** Markdown-style line starts: "# ", "- ", "1. ", "> " … */
function matchShortcut(text: string): { type: BlockType; length: number } | null {
  const m = text.match(/^(#{1,3}|[-*•]|\d+[.)]|>) /);
  if (!m) return null;
  const mark = m[1];
  const type: BlockType =
    mark === "#"
      ? "heading_1"
      : mark === "##"
        ? "heading_2"
        : mark === "###"
          ? "heading_3"
          : mark === ">"
            ? "quote"
            : /\d/.test(mark)
              ? "numbered_list_item"
              : "bulleted_list_item";
  return { type, length: m[0].length };
}

function lineToBlock(line: string): StoredBlock {
  const shortcut = matchShortcut(line);
  return shortcut
    ? { id: newBlockId(), type: shortcut.type, text: line.slice(shortcut.length) }
    : { id: newBlockId(), type: "paragraph", text: line };
}

function emptyBlock(type: BlockType): StoredBlock {
  return type === "image"
    ? { id: newBlockId(), type, text: "", url: "", caption: "" }
    : { id: newBlockId(), type, text: "" };
}

/* ------------------------------------------------------------------ */
/* Editor                                                               */
/* ------------------------------------------------------------------ */

type Menu = {
  blockId: string;
  /** slash: typed "/", insert: clicked +, turn: clicked the handle */
  mode: "slash" | "insert" | "turn";
  index: number;
};

type Selection = { id: string; start: number; end: number };

export default function BlockEditor({
  blocks,
  onChange,
}: {
  blocks: StoredBlock[];
  onChange: (blocks: StoredBlock[]) => void;
}) {
  const refs = useRef(new Map<string, HTMLTextAreaElement>());
  const pendingSelection = useRef<Selection | null>(null);
  const pendingFiles = useRef(new Map<string, File>());
  const lastFocused = useRef<string | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);

  // After a change that moves the caret (Enter, Backspace, formatting…),
  // put it where it belongs once React has rendered the new text.
  useLayoutEffect(() => {
    const target = pendingSelection.current;
    if (!target) return;
    const el = refs.current.get(target.id);
    if (!el) return;
    el.focus();
    el.setSelectionRange(target.start, target.end);
    pendingSelection.current = null;
  });

  // Close menus on outside click.
  useEffect(() => {
    if (!menu) return;
    const close = (event: MouseEvent) => {
      if (!(event.target as Element).closest?.("[data-block-menu]")) setMenu(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const indexOf = (id: string) => blocks.findIndex((b) => b.id === id);

  function focusAt(id: string, start: number, end = start) {
    pendingSelection.current = { id, start, end };
  }

  /** Moves the caret now, for when nothing else changes. */
  function focusNow(id: string, position: number) {
    const el = refs.current.get(id);
    if (!el) return;
    el.focus();
    el.setSelectionRange(position, position);
  }

  function update(id: string, patch: Partial<StoredBlock>) {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  function insertAfter(id: string, newBlocks: StoredBlock[], patch?: Partial<StoredBlock>) {
    const i = indexOf(id);
    const next = blocks.slice();
    if (patch) next[i] = { ...next[i], ...patch };
    next.splice(i + 1, 0, ...newBlocks);
    onChange(next);
  }

  function remove(id: string) {
    const next = blocks.filter((b) => b.id !== id);
    onChange(next.length ? next : [emptyBlock("paragraph")]);
  }

  function move(id: string, direction: -1 | 1) {
    const i = indexOf(id);
    const j = i + direction;
    if (j < 0 || j >= blocks.length) return;
    const next = blocks.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  }

  /* -------------------------- menus ------------------------------- */

  function menuOptions(m: Menu): BlockOption[] {
    if (m.mode !== "slash") return BLOCK_OPTIONS;
    const block = blocks.find((b) => b.id === m.blockId);
    const query = (block?.text ?? "").slice(1).toLowerCase();
    return BLOCK_OPTIONS.filter((o) => o.label.toLowerCase().includes(query));
  }

  function choose(m: Menu, option: BlockOption) {
    setMenu(null);
    const block = blocks.find((b) => b.id === m.blockId);
    if (!block) return;

    if (m.mode === "insert") {
      const created = emptyBlock(option.type);
      insertAfter(block.id, [created]);
      if (option.type !== "image") focusAt(created.id, 0);
      return;
    }

    if (m.mode === "slash") {
      // Replace the "/query" text with an empty block of the chosen type.
      if (option.type === "image") {
        onChange(blocks.map((b) => (b.id === block.id ? { ...emptyBlock("image"), id: b.id } : b)));
      } else {
        update(block.id, { type: option.type, text: "" });
        focusAt(block.id, 0);
      }
      return;
    }

    // "turn into": keep the text.
    if (option.type === "image") {
      insertAfter(block.id, [emptyBlock("image")]);
    } else {
      update(block.id, { type: option.type });
      focusAt(block.id, block.text.length);
    }
  }

  /* ------------------------- typing -------------------------------- */

  function handleText(block: StoredBlock, el: HTMLTextAreaElement) {
    const value = el.value.replace(/\n/g, " ");

    if (block.type === "paragraph") {
      const shortcut = matchShortcut(value);
      if (shortcut && el.selectionStart === shortcut.length) {
        update(block.id, { type: shortcut.type, text: value.slice(shortcut.length) });
        focusAt(block.id, 0);
        return;
      }
    }

    update(block.id, { text: value });

    if (block.type === "paragraph" && /^\/\S*$/.test(value)) {
      setMenu({ blockId: block.id, mode: "slash", index: 0 });
    } else if (menu?.mode === "slash" && menu.blockId === block.id) {
      setMenu(null);
    }
  }

  function applyFormat(id: string, marker: string) {
    const el = refs.current.get(id);
    if (!el) return;
    const value = el.value;
    let start = el.selectionStart;
    let end = el.selectionEnd;
    // Don't wrap the spaces around a selection.
    while (start < end && /\s/.test(value[start])) start += 1;
    while (end > start && /\s/.test(value[end - 1])) end -= 1;
    const selected = value.slice(start, end);
    const n = marker.length;

    let text: string;
    let selection: [number, number];
    if (value.slice(start - n, start) === marker && value.slice(end, end + n) === marker) {
      text = value.slice(0, start - n) + selected + value.slice(end + n);
      selection = [start - n, end - n];
    } else {
      text = value.slice(0, start) + marker + selected + marker + value.slice(end);
      selection = [start + n, end + n];
    }
    update(id, { text });
    focusAt(id, selection[0], selection[1]);
  }

  function applyLink(id: string) {
    const el = refs.current.get(id);
    if (!el) return;
    const url = window.prompt("Link address", "https://")?.trim();
    if (!url || url === "https://") return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const label = value.slice(start, end) || url;
    const inserted = `[${label}](${url.replace(/\s/g, "%20")})`;
    update(id, { text: value.slice(0, start) + inserted + value.slice(end) });
    focusAt(id, start + inserted.length);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>, block: StoredBlock) {
    const el = event.currentTarget;
    const { selectionStart: start, selectionEnd: end, value } = el;
    const i = indexOf(block.id);

    // Navigating the slash menu.
    if (menu && menu.blockId === block.id && menu.mode === "slash") {
      const options = menuOptions(menu);
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setMenu({ ...menu, index: (menu.index + step + options.length) % Math.max(1, options.length) });
        return;
      }
      if (event.key === "Enter" && options.length) {
        event.preventDefault();
        choose(menu, options[Math.min(menu.index, options.length - 1)]);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        setMenu(null);
        return;
      }
    }

    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
      const key = event.key.toLowerCase();
      const marker =
        key === "b" ? "**" : key === "i" ? "*" : key === "u" ? "__" : key === "e" ? "`" : null;
      if (marker) {
        event.preventDefault();
        applyFormat(block.id, marker);
        return;
      }
      if (key === "k") {
        event.preventDefault();
        applyLink(block.id);
        return;
      }
      if (event.shiftKey && key === "x") {
        event.preventDefault();
        applyFormat(block.id, "~~");
        return;
      }
    }

    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      // Enter on an empty list item ends the list.
      if (isList(block.type) && value === "") {
        update(block.id, { type: "paragraph" });
        focusAt(block.id, 0);
        return;
      }
      const created: StoredBlock = {
        id: newBlockId(),
        type: isList(block.type) ? block.type : "paragraph",
        text: value.slice(end),
      };
      insertAfter(block.id, [created], { text: value.slice(0, start) });
      focusAt(created.id, 0);
      return;
    }

    if (event.key === "Backspace" && start === 0 && end === 0) {
      if (block.type !== "paragraph") {
        // First Backspace turns a heading, list item or quote back into text.
        event.preventDefault();
        update(block.id, { type: "paragraph" });
        focusAt(block.id, 0);
        return;
      }
      const previous = blocks[i - 1];
      if (!previous) return;
      event.preventDefault();
      if (previous.type === "image") {
        if (value === "") remove(block.id);
        return;
      }
      // Join this block onto the end of the previous one.
      const joinAt = previous.text.length;
      onChange(
        blocks
          .filter((b) => b.id !== block.id)
          .map((b) => (b.id === previous.id ? { ...b, text: b.text + value } : b)),
      );
      focusAt(previous.id, joinAt);
      return;
    }

    if (event.key === "Delete" && start === value.length && end === start) {
      const next = blocks[i + 1];
      if (next && next.type !== "image") {
        event.preventDefault();
        onChange(
          blocks
            .filter((b) => b.id !== next.id)
            .map((b) => (b.id === block.id ? { ...b, text: b.text + next.text } : b)),
        );
        focusAt(block.id, value.length);
      }
      return;
    }

    if (event.key === "ArrowUp" && start === 0 && end === 0) {
      const previous = [...blocks.slice(0, i)].reverse().find((b) => b.type !== "image");
      if (previous) {
        event.preventDefault();
        setMenu(null);
        focusNow(previous.id, previous.text.length);
      }
      return;
    }

    if (event.key === "ArrowDown" && start === value.length && end === start) {
      const next = blocks.slice(i + 1).find((b) => b.type !== "image");
      if (next) {
        event.preventDefault();
        setMenu(null);
        focusNow(next.id, 0);
      }
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement>, block: StoredBlock) {
    const images = Array.from(event.clipboardData.files).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (images.length) {
      event.preventDefault();
      const created = images.map((file) => {
        const b = emptyBlock("image");
        pendingFiles.current.set(b.id, file);
        return b;
      });
      insertAfter(block.id, created);
      return;
    }

    const text = event.clipboardData.getData("text/plain").replace(/\r/g, "");
    if (!text.includes("\n")) return;

    // Several lines: one block per line, with markdown line starts honoured.
    event.preventDefault();
    const el = event.currentTarget;
    const before = el.value.slice(0, el.selectionStart);
    const after = el.value.slice(el.selectionEnd);
    const lines = text.split("\n").filter((line) => line.trim());
    if (!lines.length) return;

    const [first, ...rest] = lines;
    const created = rest.map(lineToBlock);
    if (created.length) {
      const last = created[created.length - 1];
      const caret = last.text.length;
      last.text += after;
      insertAfter(block.id, created, { text: before + first });
      focusAt(last.id, caret);
    } else {
      update(block.id, { text: before + first + after });
      focusAt(block.id, (before + first).length);
    }
  }

  /* ------------------------- render -------------------------------- */

  // Numbered list items count up within each run of them.
  const listNumbers: number[] = [];
  for (const b of blocks) {
    const previous = listNumbers.length ? listNumbers[listNumbers.length - 1] : 0;
    listNumbers.push(b.type === "numbered_list_item" ? previous + 1 : 0);
  }

  return (
    <div>
      <Toolbar
        onFormat={(marker) => lastFocused.current && applyFormat(lastFocused.current, marker)}
        onLink={() => lastFocused.current && applyLink(lastFocused.current)}
      />

      <div className="space-y-1.5">
        {blocks.map((block, i) => {
          const menuHere = menu?.blockId === block.id ? menu : null;

          return (
            <div key={block.id} className="group relative flex items-start gap-1">
              <div className="flex w-12 shrink-0 justify-end gap-0.5 pt-1.5 opacity-100 transition md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                <button
                  type="button"
                  aria-label="Add a block below"
                  title="Add a block below"
                  onClick={() => setMenu({ blockId: block.id, mode: "insert", index: 0 })}
                  className="grid size-6 place-items-center rounded-md text-muted hover:bg-dusk/[0.06] hover:text-dusk"
                >
                  +
                </button>
                <button
                  type="button"
                  aria-label="Block options"
                  title="Turn into, move or delete"
                  onClick={() => setMenu({ blockId: block.id, mode: "turn", index: 0 })}
                  className="grid size-6 place-items-center rounded-md text-[11px] tracking-[-2px] text-muted hover:bg-dusk/[0.06] hover:text-dusk"
                >
                  ⋮⋮
                </button>
              </div>

              <div className="min-w-0 flex-1">
                {block.type === "image" ? (
                  <ImageBlock
                    block={block}
                    pendingFiles={pendingFiles.current}
                    onChange={(patch) => update(block.id, patch)}
                  />
                ) : (
                  <div className="flex items-start gap-2">
                    {block.type === "bulleted_list_item" ? (
                      <span aria-hidden="true" className="mt-[13px] size-[7px] shrink-0 rounded-full bg-lavender" />
                    ) : null}
                    {block.type === "numbered_list_item" ? (
                      <span aria-hidden="true" className="w-6 shrink-0 pt-[3px] text-right font-serif text-[18px] text-violet">
                        {listNumbers[i]}.
                      </span>
                    ) : null}
                    <AutoTextarea
                      value={block.text}
                      placeholder={PLACEHOLDERS[block.type]}
                      hidePlaceholderUntilFocus={block.type === "paragraph"}
                      className={TEXT_STYLES[block.type]}
                      label={`${BLOCK_OPTIONS.find((o) => o.type === block.type)?.label ?? "Text"} block ${i + 1}`}
                      register={(el) => {
                        if (el) refs.current.set(block.id, el);
                        else refs.current.delete(block.id);
                      }}
                      onFocus={() => (lastFocused.current = block.id)}
                      onInput={(el) => handleText(block, el)}
                      onKeyDown={(event) => handleKeyDown(event, block)}
                      onPaste={(event) => handlePaste(event, block)}
                    />
                  </div>
                )}

                {menuHere ? (
                  <BlockMenu
                    menu={menuHere}
                    options={menuOptions(menuHere).filter(
                      (o) => !(menuHere.mode === "turn" && block.type === "image"),
                    )}
                    onChoose={(option) => choose(menuHere, option)}
                    onMove={
                      menuHere.mode === "turn"
                        ? (direction) => {
                            setMenu(null);
                            move(block.id, direction);
                          }
                        : undefined
                    }
                    onDelete={
                      menuHere.mode === "turn"
                        ? () => {
                            setMenu(null);
                            remove(block.id);
                          }
                        : undefined
                    }
                  />
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {/* Click under the last block to keep writing. */}
      <button
        type="button"
        aria-label="Add a paragraph at the end"
        onClick={() => {
          const last = blocks[blocks.length - 1];
          if (last && last.type === "paragraph" && !last.text) {
            focusNow(last.id, 0);
            return;
          }
          const created = emptyBlock("paragraph");
          onChange([...blocks, created]);
          focusAt(created.id, 0);
        }}
        className="mt-2 block h-24 w-full cursor-text"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces                                                               */
/* ------------------------------------------------------------------ */

function Toolbar({
  onFormat,
  onLink,
}: {
  onFormat: (marker: string) => void;
  onLink: () => void;
}) {
  const buttons: Array<[string, string, string, () => void]> = [
    ["B", "Bold (Ctrl+B)", "font-bold", () => onFormat("**")],
    ["I", "Italic (Ctrl+I)", "italic font-serif", () => onFormat("*")],
    ["U", "Underline (Ctrl+U)", "underline", () => onFormat("__")],
    ["S", "Strikethrough (Ctrl+Shift+X)", "line-through", () => onFormat("~~")],
    ["</>", "Code (Ctrl+E)", "font-mono text-xs", () => onFormat("`")],
    ["Link", "Link (Ctrl+K)", "text-xs", onLink],
  ];
  return (
    <div className="sticky top-16 z-20 mb-6 flex flex-wrap items-center gap-1 rounded-2xl border border-dusk/10 bg-card/95 p-1.5 backdrop-blur">
      {buttons.map(([label, title, style, action]) => (
        <button
          key={title}
          type="button"
          title={title}
          aria-label={title}
          // Keep the text selection: don't take focus from the textarea.
          onMouseDown={(event) => event.preventDefault()}
          onClick={action}
          className={`grid h-8 min-w-8 place-items-center rounded-lg px-2 text-sm text-dusk hover:bg-dusk/[0.06] ${style}`}
        >
          {label}
        </button>
      ))}
      <details className="relative ml-auto text-xs text-muted">
        <summary className="cursor-pointer list-none rounded-lg px-2 py-1.5 hover:bg-dusk/[0.06]">
          Shortcuts
        </summary>
        <div className="absolute right-0 top-9 w-72 space-y-1.5 rounded-2xl bg-card p-4 text-[13px] leading-relaxed text-body shadow-[0_20px_60px_rgb(46_40_64/0.2)]">
          <p><b>/</b> on an empty line opens the block menu.</p>
          <p>Start a line with <code># </code>, <code>## </code>, <code>### </code>, <code>- </code>, <code>1. </code> or <code>&gt; </code> to make a heading, list or quote.</p>
          <p>In text: <code>**bold**</code>, <code>*italic*</code>, <code>__underline__</code>, <code>~~strike~~</code>, <code>[text](https://…)</code>.</p>
          <p>Paste an image straight into the text to upload it.</p>
        </div>
      </details>
    </div>
  );
}

function AutoTextarea({
  value,
  placeholder,
  hidePlaceholderUntilFocus,
  className,
  label,
  register,
  onFocus,
  onInput,
  onKeyDown,
  onPaste,
}: {
  value: string;
  placeholder: string;
  hidePlaceholderUntilFocus: boolean;
  className: string;
  label: string;
  register: (el: HTMLTextAreaElement | null) => void;
  onFocus: () => void;
  onInput: (el: HTMLTextAreaElement) => void;
  onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
  onPaste: (event: ClipboardEvent<HTMLTextAreaElement>) => void;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value, className]);

  return (
    <textarea
      ref={(el) => {
        ref.current = el;
        register(el);
      }}
      rows={1}
      value={value}
      aria-label={label}
      placeholder={placeholder}
      spellCheck
      onFocus={onFocus}
      onChange={(event) => onInput(event.currentTarget)}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      className={`block w-full resize-none overflow-hidden bg-transparent py-0.5 outline-none placeholder:text-muted/50 ${
        hidePlaceholderUntilFocus ? "placeholder:opacity-0 focus:placeholder:opacity-100" : ""
      } ${className}`}
    />
  );
}

function BlockMenu({
  menu,
  options,
  onChoose,
  onMove,
  onDelete,
}: {
  menu: Menu;
  options: BlockOption[];
  onChoose: (option: BlockOption) => void;
  onMove?: (direction: -1 | 1) => void;
  onDelete?: () => void;
}) {
  return (
    <div
      data-block-menu
      role="menu"
      className="absolute left-12 top-full z-30 mt-1 w-64 overflow-hidden rounded-2xl bg-card py-2 shadow-[0_20px_60px_rgb(46_40_64/0.25)] ring-1 ring-dusk/10"
    >
      {options.length ? (
        <p className="px-4 pb-1 pt-1 text-[11px] uppercase tracking-[0.15em] text-muted">
          {menu.mode === "turn" ? "Turn into" : "Blocks"}
        </p>
      ) : menu.mode === "slash" ? (
        <p className="px-4 py-2 text-sm text-muted">No block called that.</p>
      ) : null}
      {options.map((option, i) => (
        <button
          key={option.type}
          type="button"
          role="menuitem"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onChoose(option)}
          className={`flex w-full items-center gap-3 px-4 py-1.5 text-left text-sm hover:bg-mist ${
            menu.mode === "slash" && i === menu.index ? "bg-mist" : ""
          }`}
        >
          <span className="grid size-7 place-items-center rounded-lg bg-tag text-xs text-tag-ink">
            {option.icon}
          </span>
          <span className="flex-1">{option.label}</span>
          {option.shortcut ? (
            <span className="font-mono text-xs text-muted">{option.shortcut}</span>
          ) : null}
        </button>
      ))}
      {onMove && onDelete ? (
        <div className="mt-1 border-t border-dusk/10 pt-1">
          <button type="button" role="menuitem" onClick={() => onMove(-1)} className="block w-full px-4 py-1.5 text-left text-sm hover:bg-mist">
            Move up
          </button>
          <button type="button" role="menuitem" onClick={() => onMove(1)} className="block w-full px-4 py-1.5 text-left text-sm hover:bg-mist">
            Move down
          </button>
          <button type="button" role="menuitem" onClick={onDelete} className="block w-full px-4 py-1.5 text-left text-sm text-[#9B3B4A] hover:bg-mist">
            Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ImageBlock({
  block,
  pendingFiles,
  onChange,
}: {
  block: StoredBlock;
  pendingFiles: Map<string, File>;
  onChange: (patch: Partial<StoredBlock>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkDraft, setLinkDraft] = useState("");
  const started = useRef(false);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      onChange({ url: await uploadImage(file) });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  // An image pasted into the text arrives here to be uploaded.
  useEffect(() => {
    const file = pendingFiles.get(block.id);
    if (file && !started.current) {
      started.current = true;
      pendingFiles.delete(block.id);
      void upload(file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!block.url) {
    return (
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void upload(file);
        }}
        className="rounded-2xl border-2 border-dashed border-dusk/15 bg-mist/60 p-6 text-center text-sm text-muted"
      >
        {busy ? (
          <p>Uploading…</p>
        ) : (
          <>
            <label className="inline-block cursor-pointer rounded-full bg-dusk px-5 py-2 font-medium text-butter hover:bg-dusk-mid">
              Upload an image
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                }}
              />
            </label>
            <p className="mt-3">or drop one here, or paste a link:</p>
            <input
              value={linkDraft}
              onChange={(event) => setLinkDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (linkDraft.trim()) onChange({ url: linkDraft.trim() });
                }
              }}
              placeholder="https://… then Enter"
              className="mt-2 w-full max-w-sm rounded-xl border border-dusk/15 bg-white px-3 py-2 text-dusk outline-none focus:border-violet"
            />
          </>
        )}
        {error ? <p role="alert" className="mt-3 text-[#9B3B4A]">{error}</p> : null}
      </div>
    );
  }

  return (
    <figure>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={block.url} alt={block.caption || ""} className="block w-full rounded-2xl" />
      <input
        value={block.caption ?? ""}
        onChange={(event) => onChange({ caption: event.target.value })}
        placeholder="Caption (optional)"
        aria-label="Image caption"
        className="mt-2 w-full bg-transparent text-center text-sm text-muted outline-none placeholder:text-muted/50"
      />
      <div className="mt-1 flex justify-center gap-4 text-xs">
        <label className="cursor-pointer text-violet hover:underline">
          {busy ? "Uploading…" : "Replace"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void upload(file);
            }}
          />
        </label>
      </div>
      {error ? <p role="alert" className="mt-2 text-center text-sm text-[#9B3B4A]">{error}</p> : null}
    </figure>
  );
}

import { useLayoutEffect, useRef } from "react";

/** The text as it's stored: coloured words go back between *marks* */
const read = (el: HTMLElement) =>
  [...el.childNodes]
    .map((n) => (n instanceof HTMLElement && n.dataset.accent !== undefined && n.textContent ? `*${n.textContent}*` : n.textContent || ""))
    .join("")
    .replace(/[\n ]/g, " ");

function paint(el: HTMLElement, value: string, accent: string | null) {
  const parts = accent === null ? [value] : value.split(/(\*[^*]+\*)/);
  el.replaceChildren(
    ...parts.filter(Boolean).map((part) => {
      if (accent === null || !/^\*[^*]+\*$/.test(part)) return document.createTextNode(part);
      const mark = Object.assign(document.createElement("span"), { textContent: part.slice(1, -1) });
      mark.dataset.accent = "";
      mark.style.color = accent;
      return mark;
    })
  );
}

/** The selection inside an element, as places in its plain text */
export function selectionIn(el: HTMLElement): [number, number] | null {
  const s = getSelection();
  if (!s?.rangeCount || !el.contains(s.anchorNode) || !el.contains(s.focusNode)) return null;
  const r = s.getRangeAt(0);
  const before = r.cloneRange();
  before.selectNodeContents(el);
  before.setEnd(r.startContainer, r.startOffset);
  const start = before.toString().length;
  return [start, start + r.toString().length];
}
function selectIn(el: HTMLElement, [start, end]: [number, number]) {
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  let passed = 0;
  let begun = false;
  for (let n = texts.nextNode(); n; n = texts.nextNode()) {
    const length = n.textContent!.length;
    if (!begun && start <= passed + length) (range.setStart(n, start - passed), (begun = true));
    if (end <= passed + length) {
      range.setEnd(n, end - passed);
      break;
    }
    passed += length;
  }
  const s = getSelection()!;
  s.removeAllRanges();
  s.addRange(range);
}

/**
 * Words on a scene that you type straight into. The browser owns the letters while you type; this only repaints them
 * when the value changes from outside (undo, colouring a word, an agent), and keeps the cursor where it was.
 */
export function EditableText({ value, accent, name, label, hint, onChange, onKey, onFocus, onBlur }: {
  value: string; accent: string | null; name: string; label: string; hint: string;
  onChange: (value: string) => void; onKey?: (e: React.KeyboardEvent<HTMLElement>) => void; onFocus?: () => void; onBlur?: (e: React.FocusEvent) => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const colour = useRef(accent);
  useLayoutEffect(() => {
    const el = ref.current!;
    if (read(el) === value && colour.current === accent) return;
    const at = document.activeElement === el ? selectionIn(el) : null;
    paint(el, value, accent);
    colour.current = accent;
    if (at) selectIn(el, at);
  }, [value, accent]);
  return (
    <span
      ref={ref}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-label={label}
      data-field={name}
      data-hint={hint}
      spellCheck
      className="scene-text"
      onInput={() => {
        const el = ref.current!;
        if (!el.textContent) el.replaceChildren(); // the browser leaves a <br> behind
        onChange(read(el));
      }}
      onKeyDown={(e) => {
        onKey?.(e);
        if (e.defaultPrevented) return;
        if (e.key === "Enter" || e.key === "Escape") (e.preventDefault(), e.stopPropagation(), ref.current!.blur());
      }}
      onFocus={onFocus}
      onBlur={(e) => {
        paint(ref.current!, value, accent); // *marks* typed by hand turn into colour
        onBlur?.(e);
      }}
    />
  );
}

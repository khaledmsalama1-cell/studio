// Where words go on every canvas size. The build writes these numbers into the design and the app's editor draws
// with them, so the preview and the export can't drift apart. No Node APIs: the browser loads this file too.

/**
 * Every design is laid out with its short side at 1080, then scaled to its real size: a 1280×720 thumbnail
 * is composed like a 1920×1080 video. All other numbers are pixels on that 1080 canvas.
 * @param {{ width: number, height: number, isStatic?: boolean, captionTop?: number }} canvas
 */
export function sceneLayout({ width, height, isStatic = false, captionTop }) {
  const scale = Math.min(width, height) / 1080;
  const [w, h] = [width / scale, height / scale];
  // Tall videos keep clear of the buttons TikTok, Reels and Shorts put on top (free: y 288-1248, x 120-888)
  const tall = !isStatic && h >= 1600;
  const side = w > h ? 140 : 110;
  /** @type {[number, number, number, number]} */
  const pad = tall ? [300, 200, 680, 120] : isStatic ? [200, side, 160, side] : [120, 140, 220, 140];
  const cap = tall ? { top: 1000, left: 120, right: 300, size: 80 } : { top: h - 280, left: 200, right: 200, size: 64 };
  if (captionTop) cap.top = captionTop;
  return { scale, w, h, pad, cap, headline: tall ? 96 : 104 };
}

/** Which way words read. A Latin name or a web address inside Arabic doesn't turn the design around */
export function textDir(text = "") {
  const rtl = text.match(/[\p{Script=Arabic}\p{Script=Hebrew}]/gu)?.length || 0;
  return rtl * 4 > (text.match(/\p{L}/gu)?.length || 0) ? "rtl" : "ltr";
}
/** @param {{ kicker?: string, text?: string, sub?: string, items?: string[], author?: string, button?: string }} s */
export const sceneDir = (s) => textDir([s.kicker, s.text, s.sub, ...(s.items || []), s.author, s.button].join(" "));
/** Joined letters break when they're squeezed together, and their dots and marks need taller lines */
export const headlineType = (dir = "ltr") => (dir === "rtl" ? { letterSpacing: "0", lineHeight: 1.3 } : { letterSpacing: "-0.035em", lineHeight: 1.02 });
/**
 * The brand colour behind a scene, unless it picked one
 * @param {{ type: string, bg?: "primary" | "secondary" | "accent" | "bg" }} s
 */
export const sceneGround = (s) => s.bg || (["hook", "cta", "media"].includes(s.type) ? "primary" : "bg");

/**
 * A photo in a frame ("arch" or "card") instead of behind the words: it stands on the bottom edge with the words
 * above it, or beside them on a wide canvas. "pad" keeps the words clear of it.
 * @param {ReturnType<typeof sceneLayout>} layout
 * @param {"arch" | "card"} shape
 * @param {string} [dir]
 */
export function frameLayout({ w, h, pad: [top, right, , left] }, shape, dir) {
  const wide = w > h;
  const tall = h > w * 1.1;
  const height = Math.round(h * (wide ? 0.82 : tall ? 0.56 : 0.5));
  const width = Math.round(Math.min(height * 0.86, w - 380));
  const side = Math.max(left, right);
  const beside = side + width + 80;
  const pad = !wide ? [top, side, height + 40, side] : dir === "rtl" ? [top, side, 120, beside] : [top, beside, 120, side];
  return { width, height, top: h - height, left: !wide ? (w - width) / 2 : dir === "rtl" ? side : w - side - width, radius: shape === "arch" ? width / 2 : 48, pad, headline: wide || tall ? 96 : 72 };
}

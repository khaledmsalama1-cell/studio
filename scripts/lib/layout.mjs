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

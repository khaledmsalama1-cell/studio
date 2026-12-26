// Telling a website's own colours from the ones its framework ships with.

/** Colour names CSS allows that sites use for brand colours; the rest are written as hex or rgb */
const WORDS = { tan: "#d2b48c", navy: "#000080", teal: "#008080", gold: "#ffd700", beige: "#f5f5dc", ivory: "#fffff0", black: "#000000", white: "#ffffff", coral: "#ff7f50", salmon: "#fa8072", crimson: "#dc143c", orange: "#ffa500", maroon: "#800000", olive: "#808000" };

function hex(value) {
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) return "#" + [...v.slice(1)].map((c) => c + c).join("");
  const rgb = v.match(/^rgb\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)\s*\)$/);
  return rgb ? "#" + rgb.slice(1).map((n) => Math.min(255, +n).toString(16).padStart(2, "0")).join("") : WORDS[v] || null;
}

/**
 * Colours a stylesheet names after the brand, like --acme-navy: the closest thing to its real palette.
 * @returns {[string, string][]} name without the brand, and #rrggbb
 */
export function namedColours(css, brands) {
  const words = [...new Set(brands.filter((b) => b?.length > 2).map((b) => b.replace(/[^a-z0-9-]/gi, "")))];
  if (!words.length) return [];
  return [...css.matchAll(new RegExp(`--(?:${words.join("|")})-([\\w-]+)\\s*:\\s*([^;}]+)`, "gi"))].map((m) => [m[1], hex(m[2])]).filter(([, c]) => c);
}

/** Bootstrap with its colours untouched. A customised build says so in --bs-primary */
export const stockBootstrap = (css) => /--bs-primary\s*:\s*#0d6efd/i.test(css);

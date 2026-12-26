// Where posts go, and caption.md read as one post per platform. No Node APIs: the browser loads this file too.

/** `max` is the platform's character limit; `seconds` its longest vertical video (templates/copy/platforms.md) */
export const PLATFORMS = [
  { id: "instagram", name: "Instagram", match: /instagram/i, max: 2200, seconds: 180, url: "https://www.instagram.com/" },
  { id: "tiktok", name: "TikTok", match: /tik\s?tok/i, max: 4000, seconds: 600, url: "https://www.tiktok.com/tiktokstudio/upload" },
  { id: "youtube", name: "YouTube", match: /youtube|shorts/i, max: 5000, titleMax: 100, seconds: 180, url: "https://www.youtube.com/upload" },
  { id: "linkedin", name: "LinkedIn", match: /linkedin/i, max: 3000, seconds: 600, url: "https://www.linkedin.com/feed/?shareActive=true" },
  { id: "facebook", name: "Facebook", match: /facebook/i, max: 63206, seconds: 90, url: "https://www.facebook.com/" },
  { id: "x", name: "X", match: /^(x|twitter)\b/i, max: 280, url: "https://x.com/compose/post" },
  { id: "threads", name: "Threads", match: /threads/i, max: 500, url: "https://www.threads.net/" },
  { id: "pinterest", name: "Pinterest", match: /pinterest/i, max: 500, url: "https://www.pinterest.com/pin-creation-tool/" },
];
/** @param {string} s */
export const platformOf = (s) => PLATFORMS.find((p) => p.match.test(s.trim()));

/**
 * caption.md as one post per "## Platform" section
 * @param {string} md
 */
export function parsePosts(md) {
  const parts = String(md || "").replace(/\r\n/g, "\n").replace(/<!--[\s\S]*?-->/g, "").split(/^##[ \t]+(.+)$/m);
  const posts = [];
  for (let i = 1; i < parts.length; i += 2) {
    const heading = parts[i].trim();
    const p = platformOf(heading);
    let text = parts[i + 1].trim();
    let title = "";
    if (p?.titleMax) {
      // YouTube asks for a title and a description: "Title: …" or, without the label, the first line
      const labelled = text.match(/^\**title\**\s*:\**\s*(.+)$/im);
      title = (labelled ? labelled[1] : text.split("\n")[0]).trim();
      text = text.replace(labelled ? labelled[0] : text.split("\n")[0], "").replace(/^\**description\**\s*:\**\s*/im, "").trim();
    }
    posts.push({ platform: p?.id || null, name: p?.name || heading, heading, title, text, length: [...text].length, max: p?.max || null, titleMax: p?.titleMax || null, url: p?.url || null });
  }
  return posts;
}
